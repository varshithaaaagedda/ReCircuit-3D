import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  buildSalvageBinCsv,
  buildSalvageCsv,
  CATEGORY_META,
  normalizeBox2d,
} from "../src/lib/salvageTheme.ts";
import {
  buildFallbackPlaces,
  classifyPlaceKind,
} from "../src/lib/placesHelpers.ts";
import { getSampleBoardById, SAMPLE_BOARDS } from "../src/data/sampleBoards.ts";

test("normalizeBox2d clamps out-of-range coordinates and fixes inverted bounds", () => {
  assert.deepEqual(normalizeBox2d([-50, 1200, 400, 100]), [0, 100, 400, 1000]);
  assert.deepEqual(normalizeBox2d([800, 700, 200, 300]), [200, 300, 800, 700]);
});

test("normalizeBox2d expands degenerate zero-area boxes and falls back on malformed input", () => {
  const expanded = normalizeBox2d([500, 500, 505, 505]);
  assert.ok(expanded[2] - expanded[0] >= 30);
  assert.ok(expanded[3] - expanded[1] >= 30);
  assert.deepEqual(normalizeBox2d("invalid"), [350, 350, 550, 550]);
  assert.deepEqual(normalizeBox2d([1, 2]), [350, 350, 550, 550]);
});

test("SAMPLE_BOARDS presets are deterministic, complete, and backed by local assets", () => {
  assert.equal(SAMPLE_BOARDS.length, 3);
  const expectedIds = ["wifi-router", "laptop-psu", "microcontroller-sensor"];

  for (const id of expectedIds) {
    const preset = getSampleBoardById(id);
    assert.ok(preset, `Missing preset ${id}`);
    assert.ok(preset.estimatedGrams > 0);

    const diskPath = path.join(
      process.cwd(),
      "public",
      preset.imagePath.replace(/^\/+/, "")
    );
    assert.equal(
      fs.existsSync(diskPath),
      true,
      `Missing sample asset on disk: ${diskPath}`
    );

    const { fallbackAnalysis } = preset;
    assert.ok(fallbackAnalysis.deviceSummary.length > 20);
    assert.ok(fallbackAnalysis.components.length >= 6);
    assert.ok(fallbackAnalysis.diyProjectIdeas.length >= 3);
    assert.ok(fallbackAnalysis.safeTeardownSteps.length >= 3);

    for (const comp of fallbackAnalysis.components) {
      assert.ok(comp.category in CATEGORY_META);
      const [ymin, xmin, ymax, xmax] = comp.box_2d;
      assert.ok(ymin >= 0 && xmin >= 0 && ymax <= 1000 && xmax <= 1000);
      assert.ok(ymin < ymax && xmin < xmax);
      assert.ok(comp.safetyWarning.length > 10);
    }
  }
});

test("buildSalvageCsv and buildSalvageBinCsv escape commas, quotes, and newlines safely", () => {
  const preset = getSampleBoardById("laptop-psu");
  assert.ok(preset);

  const csv = buildSalvageCsv(preset.fallbackAnalysis, 'Board "A", Rev 1');
  const lines = csv.split("\r\n");
  assert.equal(lines.length, 1 + preset.fallbackAnalysis.components.length);
  assert.match(lines[1], /^"Board ""A"", Rev 1",/);

  const binCsv = buildSalvageBinCsv([
    {
      binId: "BIN-1",
      name: 'Cap "400V", HV',
      category: "hazardous",
      sourceBoard: "Laptop PSU",
      conditionNote: "Line 1\nLine 2",
      reusePotential: "Dispose safely",
      safetyWarning: "Discharge first",
      box_2d: [255, 112, 568, 295],
      savedAt: "2026-12-12T00:00:00.000Z",
    },
  ]);
  assert.match(binCsv, /"Cap ""400V"", HV"/);
  assert.match(binCsv, /"Line 1\nLine 2"/);
});

test("classifyPlaceKind and buildFallbackPlaces produce deterministic Maps fallback", () => {
  assert.equal(
    classifyPlaceKind("Certified E-Waste Recycling Drop-Off Center"),
    "ewaste_dropoff"
  );
  assert.equal(
    classifyPlaceKind("Downtown Micro-Soldering Repair Cafe"),
    "repair_shop"
  );

  const res = buildFallbackPlaces("Austin, TX", "Offline demo mode");
  assert.equal(res.sourceMode, "cached-fallback");
  assert.equal(res.queryLocation, "Austin, TX");
  assert.equal(res.places.length, 4);
  assert.ok(res.places.every((p) => p.uri.startsWith("https://www.google.com/maps/")));
});
