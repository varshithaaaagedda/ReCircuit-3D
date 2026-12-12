import { NextRequest, NextResponse } from "next/server";
import { GoogleGenAI, Type, type Schema } from "@google/genai";
import { promises as fs } from "node:fs";
import path from "node:path";
import { getSampleBoardById } from "@/data/sampleBoards";
import { normalizeBox2d } from "@/lib/salvageTheme";
import type {
  SalvageAnalysis,
  SalvageCategory,
  SalvageComponent,
} from "@/types/salvage";

const SALVAGE_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    deviceSummary: {
      type: Type.STRING,
      description:
        "Concise hardware identification and condition summary of the circuit board or electronic assembly.",
    },
    estimatedDivertedGrams: {
      type: Type.NUMBER,
      description:
        "Estimated total mass in grams of salvageable parts and recyclable metals diverted from landfill.",
    },
    components: {
      type: Type.ARRAY,
      description:
        "Detected salvageable, hazardous, or recyclable metal components with accurate 2D bounding boxes.",
      items: {
        type: Type.OBJECT,
        properties: {
          name: {
            type: Type.STRING,
            description: "Specific technical name of the component.",
          },
          category: {
            type: Type.STRING,
            enum: ["reusable", "hazardous", "recyclable_metal"],
            description:
              "Triage classification: reusable (silicon/connectors/headers), hazardous (bulging/HV caps, batteries, toxic), or recyclable_metal (heatsinks, copper coils, shields, gold pins).",
          },
          box_2d: {
            type: Type.ARRAY,
            items: { type: Type.INTEGER },
            description:
              "Normalized 2D bounding box [ymin, xmin, ymax, xmax] scaled 0 to 1000 relative to the image.",
          },
          conditionNote: {
            type: Type.STRING,
            description:
              "Visual inspection note describing wear, corrosion, bulging, scorching, or intact pins.",
          },
          reusePotential: {
            type: Type.STRING,
            description:
              "Practical guidance on how this part can be tested, reused, or recycled.",
          },
          safetyWarning: {
            type: Type.STRING,
            description:
              "Specific teardown safety guidance (e.g., HV discharge, lithium puncture/heat warning, fume extraction).",
          },
        },
        required: [
          "name",
          "category",
          "box_2d",
          "conditionNote",
          "reusePotential",
          "safetyWarning",
        ],
      },
    },
    diyProjectIdeas: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "2 to 4 concrete maker/DIY electronics projects buildable using parts salvaged from this board.",
    },
    safeTeardownSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Ordered, safety-first step-by-step teardown and desoldering instructions.",
    },
  },
  required: [
    "deviceSummary",
    "estimatedDivertedGrams",
    "components",
    "diyProjectIdeas",
    "safeTeardownSteps",
  ],
};

const SYSTEM_PROMPT = `You are ReCircuit 3D, an expert electronics repair engineer, hazardous e-waste triage specialist, and hardware salvage architect.
Inspect the provided printed circuit board (PCB) or electronics assembly image carefully.
Identify 5 to 10 distinct, spatially well-separated components visible on the board and classify each into exactly one category:
- "reusable": intact ICs/microcontrollers, memory chips, connectors (USB, RJ45, SMA, barrel jacks, pin headers), crystal oscillators, voltage regulators, relays, sensors.
- "hazardous": high-voltage bulk capacitors (>50V), visibly bulging/leaking/vented electrolytic capacitors, lithium/coin-cell/Li-ion batteries, mercury switches, CRT/CCFL HV modules, toxic or leaded high-risk subassemblies.
- "recyclable_metal": aluminum heatsinks, stamped steel/nickel RF shielding cans, ferrite/copper transformers, copper toroidal inductors, gold-plated edge fingers.

For every component, return accurate normalized bounding box coordinates box_2d as [ymin, xmin, ymax, xmax] on a 0..1000 scale tightly enclosing that visible component.
Provide practical, safety-first teardown steps (prioritizing high-voltage capacitor discharge or battery removal first) and realistic DIY maker project ideas from the salvaged parts.`;

const VALID_CATEGORIES = new Set<SalvageCategory>([
  "reusable",
  "hazardous",
  "recyclable_metal",
]);

function sanitizeAnalysis(raw: Partial<SalvageAnalysis>): SalvageAnalysis {
  const rawComponents = Array.isArray(raw.components) ? raw.components : [];
  const components: SalvageComponent[] = rawComponents
    .slice(0, 14)
    .map((c, idx) => {
      const cat = VALID_CATEGORIES.has(c.category as SalvageCategory)
        ? (c.category as SalvageCategory)
        : "reusable";
      return {
        id: `comp-${idx + 1}`,
        name: String(c.name || `Component #${idx + 1}`).trim(),
        category: cat,
        box_2d: normalizeBox2d(c.box_2d),
        conditionNote: String(
          c.conditionNote || "Visual inspection completed."
        ).trim(),
        reusePotential: String(
          c.reusePotential || "Inspect with multimeter before reuse."
        ).trim(),
        safetyWarning: String(
          c.safetyWarning ||
            "Use ESD protection and lead-free solder fume extraction."
        ).trim(),
      };
    });

  const grams = Number(raw.estimatedDivertedGrams);

  return {
    deviceSummary: String(
      raw.deviceSummary ||
        "Printed circuit board assembly triaged for component reuse and metal recovery."
    ).trim(),
    estimatedDivertedGrams:
      Number.isFinite(grams) && grams > 0 ? Math.round(grams) : 85,
    components,
    diyProjectIdeas: Array.isArray(raw.diyProjectIdeas)
      ? raw.diyProjectIdeas.map((s) => String(s).trim()).filter(Boolean)
      : [],
    safeTeardownSteps: Array.isArray(raw.safeTeardownSteps)
      ? raw.safeTeardownSteps.map((s) => String(s).trim()).filter(Boolean)
      : [],
    sourceMode: "gemini-live",
    analyzedAt: new Date().toISOString(),
  };
}

async function runGeminiAnalysis(
  apiKey: string,
  base64Data: string,
  mimeType: string
): Promise<SalvageAnalysis> {
  const ai = new GoogleGenAI({ apiKey });

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: [
      {
        role: "user",
        parts: [
          { text: SYSTEM_PROMPT },
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
        ],
      },
    ],
    config: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: SALVAGE_RESPONSE_SCHEMA,
    },
  });

  const text = response.text;
  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  const parsed = JSON.parse(text) as Partial<SalvageAnalysis>;
  return sanitizeAnalysis(parsed);
}

export async function GET() {
  return NextResponse.json({
    serverKeyConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    model: "gemini-3.8-flash",
  });
}

export async function POST(request: NextRequest) {
  try {
    const headerApiKey = request.headers.get("x-gemini-api-key")?.trim() || "";
    const contentType = request.headers.get("content-type") || "";

    let sampleId = "";
    let forceLive = false;
    let bodyApiKey = "";
    let imageBase64 = "";
    let mimeType = "image/jpeg";

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      sampleId = String(formData.get("sampleId") || "").trim();
      forceLive = String(formData.get("forceLive") || "") === "true";
      bodyApiKey = String(formData.get("apiKey") || "").trim();

      const file = formData.get("image");
      if (file instanceof File && file.size > 0) {
        const buffer = Buffer.from(await file.arrayBuffer());
        imageBase64 = buffer.toString("base64");
        mimeType = file.type || "image/jpeg";
      }
    } else {
      const body = (await request.json()) as {
        sampleId?: string;
        forceLive?: boolean;
        apiKey?: string;
        imageBase64?: string;
        mimeType?: string;
      };
      sampleId = String(body.sampleId || "").trim();
      forceLive = Boolean(body.forceLive);
      bodyApiKey = String(body.apiKey || "").trim();
      imageBase64 = String(body.imageBase64 || "").trim();
      mimeType = String(body.mimeType || "image/jpeg").trim();

      // Strip data URL prefix if client sent one
      const dataUrlMatch = imageBase64.match(/^data:([^;]+);base64,(.+)$/);
      if (dataUrlMatch) {
        mimeType = dataUrlMatch[1];
        imageBase64 = dataUrlMatch[2];
      }
    }

    const effectiveApiKey =
      headerApiKey || bodyApiKey || process.env.GEMINI_API_KEY?.trim() || "";

    // Handle 1-click Sample Preset
    if (sampleId && !imageBase64) {
      const preset = getSampleBoardById(sampleId);
      if (!preset) {
        return NextResponse.json(
          { error: "UNKNOWN_SAMPLE", message: "Sample preset not found." },
          { status: 404 }
        );
      }

      // If user explicitly requests live Gemini analysis on the sample (and has a key)
      if (forceLive) {
        if (!effectiveApiKey) {
          return NextResponse.json(
            {
              ...preset.fallbackAnalysis,
              sourceMode: "cached-fallback",
              analyzedAt: new Date().toISOString(),
              fallbackReason:
                "No Gemini API key configured; served pre-cached salvage telemetry.",
            },
            { status: 200 }
          );
        }

        try {
          const sampleAbsPath = path.join(
            process.cwd(),
            "public",
            preset.imagePath.replace(/^\/+/, "")
          );
          const imgBuffer = await fs.readFile(sampleAbsPath);
          const liveAnalysis = await runGeminiAnalysis(
            effectiveApiKey,
            imgBuffer.toString("base64"),
            "image/jpeg"
          );
          return NextResponse.json(liveAnalysis, { status: 200 });
        } catch (err) {
          const reason =
            err instanceof Error ? err.message : "Live Gemini call failed";
          return NextResponse.json(
            {
              ...preset.fallbackAnalysis,
              sourceMode: "cached-fallback",
              analyzedAt: new Date().toISOString(),
              fallbackReason: `Live Gemini unavailable (${reason}); loaded calibrated fallback.`,
            },
            { status: 200 }
          );
        }
      }

      // Instant 1-click fallback preset
      return NextResponse.json(
        {
          ...preset.fallbackAnalysis,
          sourceMode: "cached-fallback",
          analyzedAt: new Date().toISOString(),
        },
        { status: 200 }
      );
    }

    // Handle uploaded image analysis
    if (!imageBase64) {
      return NextResponse.json(
        {
          error: "NO_IMAGE",
          message: "Please upload a PCB image or select a sample board.",
        },
        { status: 400 }
      );
    }

    if (!effectiveApiKey) {
      return NextResponse.json(
        {
          error: "MISSING_API_KEY",
          message:
            "No Gemini API key found. Add your Gemini API key in the top bar 'API Key' button (or set GEMINI_API_KEY) to analyze custom photos.",
        },
        { status: 401 }
      );
    }

    const analysis = await runGeminiAnalysis(
      effectiveApiKey,
      imageBase64,
      mimeType
    );

    return NextResponse.json(analysis, { status: 200 });
  } catch (err) {
    console.error("ReCircuit 3D /api/analyze error:", err);
    const rawMessage =
      err instanceof Error ? err.message : "Failed to analyze circuit board.";
    const isRateLimit =
      /429|quota|rate.?limit|resource.?exhausted/i.test(rawMessage);
    const isInvalidKey = /api.?key|unauthorized|permission|401|403/i.test(
      rawMessage
    );

    if (isRateLimit) {
      return NextResponse.json(
        {
          error: "RATE_LIMITED",
          message:
            "Gemini API rate limit reached. Wait a moment, try one of the 3 instant Sample Boards, or add your own key via the top-bar API Key modal.",
        },
        { status: 429 }
      );
    }

    if (isInvalidKey) {
      return NextResponse.json(
        {
          error: "INVALID_API_KEY",
          message:
            "The provided Gemini API key was rejected. Check your key in the API Key modal or try a 1-click Sample Board.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { error: "ANALYSIS_FAILED", message: rawMessage },
      { status: 500 }
    );
  }
}
