<div align="center">

# ReCircuit 3D

**AI-powered 3D X-ray triage for broken electronics. Inspect circuit boards in 3D, recover reusable components, flag toxic hazards, and locate nearby e-waste drop-offs.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://github.com/varshithaaaagedda/ReCircuit-3D)
[![Demo Video](https://img.shields.io/badge/Demo_Video-YouTube-EF4444?style=for-the-badge&logo=youtube&logoColor=white)](https://github.com/varshithaaaagedda/ReCircuit-3D)
[![License: MIT](https://img.shields.io/badge/License-MIT-10B981?style=for-the-badge)](./LICENSE)
[![Arbiter Hacks V1](https://img.shields.io/badge/Arbiter_Hacks_V1-Rethinking_Waste-F59E0B?style=for-the-badge)](#waste-impact)

<p>
  <a href="#features">Features</a> ·
  <a href="#quick-start">Quick Start</a> ·
  <a href="#sample-boards">Sample Boards</a> ·
  <a href="#3d-inspection-modes">3D Inspection Modes</a> ·
  <a href="#waste-impact">Waste Impact</a> ·
  <a href="#architecture">Architecture</a>
</p>

</div>

---

## Quick Start

| 1-Click Judge Demo (No API Key Needed) | Custom PCB Scan (Live Gemini Vision) |
| :--- | :--- |
| All **3 pre-calibrated sample boards** run out of the box with zero API key required:<br>• `wifi-router-pcb.jpg` (**142g**) — Dual-band router with vented caps & RF shield<br>• `laptop-psu-pcb.jpg` (**196g**) — AC-DC PSU with 400V bulk cap & copper transformer<br>• `microcontroller-sensor-pcb.jpg` (**58g**) — Embedded MCU with corroded coin cell & MEMS sensor<br><br>Click any sample card to launch interactive **3D bounding pedestals**, **Exploded View**, **X-Ray mode**, **QR bag tags**, and **cached Google Maps drop-off fallback**. | Upload any custom PCB photo (`PNG`, `JPG`, or `WebP`) for live `gemini-3.8-flash` structured bounding-box triage:<br><br>1. **In-Browser Modal (Recommended for Judges):** Click **API Key** in the top bar and paste a Google AI Studio key. It is saved only in browser `localStorage` and sent per-request via `x-gemini-api-key`—avoiding shared server rate limits.<br>2. **Server Environment:** Add `GEMINI_API_KEY=` to `.env.local` for local or hosted deployments. |

### Local Setup

```bash
git clone https://github.com/varshithaaaagedda/ReCircuit-3D.git
cd ReCircuit-3D
npm install
cp .env.example .env.local
```

Start the development server or build for production:

```bash
# Development
npm run dev

# Production check & launch
npm run build
npm run start
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Features

| Capability | Module / Route | Description |
| :--- | :--- | :--- |
| **3D PCB Digital Twin** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | Full-viewport React Three Fiber stage (`#070B14` obsidian palette) rendering a procedural hero motherboard before upload, and texture-mapped 3D pedestals extruded at Gemini's normalized `box_2d` `[ymin, xmin, ymax, xmax]` coordinates after analysis. |
| **Exploded CAD Slider** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | Interactive **Exploded View** height slider (`0.0x`–`2.2x`) that separates detected pedestals vertically along the Y axis with CAD leader tethers back to their board footprints. |
| **X-Ray Wireframe Mode** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | **X-Ray** material toggle transforming the PCB substrate and photo surface into a translucent cyan wireframe diagnostic plane to inspect occluded components and bounding regions. |
| **Safety & Hazard Triage** | [`src/app/api/analyze/route.ts`](src/app/api/analyze/route.ts) | Uses `gemini-3.8-flash` Structured Outputs (`responseSchema`) to classify every part into **Reusable** (`#10B981`), **Hazardous** (`#EF4444`), or **Recyclable Metal / Copper** (`#F59E0B`), with priority safety warnings and step-by-step teardown checklists. |
| **Google Maps Grounding Locator** | [`src/app/api/places/route.ts`](src/app/api/places/route.ts) | Uses `gemini-3.8-flash` with Grounding with Google Maps (`googleMaps` tool + `retrievalConfig.latLng`) to locate nearby board repair shops and certified e-waste drop-offs via city input, GPS geolocation fallback, or curated demo fallback links. |
| **Salvage Bin & Printable QR Labels** | [`src/components/SalvageBinDrawer.tsx`](src/components/SalvageBinDrawer.tsx)<br>[`src/components/QrStickerModal.tsx`](src/components/QrStickerModal.tsx) | `localStorage`-persisted Salvage Bin inventory with one-click **Save to Bin**, board & bin **CSV manifest export**, and downloadable PNG **QR Salvage Tags** powered by `qrcode.react`. |

---

## Sample Boards

Built-in presets in `public/samples/` let anyone evaluate the full 3D triage loop in one click:

| Preset | Asset | Est. Mass | Key Salvage & Hazard Highlights |
| :--- | :--- | :---: | :--- |
| **Damaged Wi-Fi Router Board** | [`public/samples/wifi-router-pcb.jpg`](public/samples/wifi-router-pcb.jpg) | `142g` | **Hazard:** Vented electrolytic capacitor bank · **Reusable:** QFN Wi-Fi SoC, SPI flash IC, dual gold RP-SMA ports, 4-port RJ45 array, DC jack · **Metal:** Stamped RF shield can |
| **Laptop Power Supply PCB** | [`public/samples/laptop-psu-pcb.jpg`](public/samples/laptop-psu-pcb.jpg) | `196g` | **Hazard:** 400V primary bulk capacitor (>320V DC shock risk), Class-Y isolation caps · **Reusable:** Fused IEC AC inlet, DC harness · **Metal:** Extruded aluminum heatsink, ferrite transformer, copper chokes |
| **Old Microcontroller & Sensor Module** | [`public/samples/microcontroller-sensor-pcb.jpg`](public/samples/microcontroller-sensor-pcb.jpg) | `58g` | **Hazard:** Corroded lithium coin cell & holder (`BAT1`) · **Reusable:** QFP MCU (`U1`), 16MHz crystal (`Y1`), MEMS sensor, Mini-USB (`J1`), SOT-223 LDO · **Metal:** SMD copper inductor, 22-pin gold header |

---

## 3D Inspection Modes

| Mode / Control | Behavior | Best Used For |
| :--- | :--- | :--- |
| **3D Twin** | Orbitable WebGL stage with click-to-focus camera animation and studio lighting (`emissiveMap` + ambient/hemisphere fill). | Spatial triage, depth inspection, and interactive part selection. |
| **Exploded View (`0.0x`–`2.2x`)** | Elevates component pedestals by hazard/metal/reusable tier along `+Y` with vertical footprint tethers. | Separating dense clusters and highlighting hazardous parts above the board. |
| **X-Ray Toggle** | Renders the PCB chassis and mapped texture as semi-transparent cyan diagnostic geometry with internal grid lines. | Viewing pedestal boundaries and underside alignment cleanly. |
| **2D X-Ray** | Normalized `[ymin, xmin, ymax, xmax]` interactive bounding-box overlay with diagnostic contrast filter (`src/components/Pcb2DXrayOverlay.tsx`). | Pixel-accurate verification synchronized with the 3D inspector cards. |

---

## Waste Impact

Every year, over **62 million metric tons** of e-waste are generated globally while under a quarter enters formal recycling. Shredding intact circuit boards destroys functional microcontrollers, memory ICs, connectors, and copper inductors—while exposing amateur repairers and informal recyclers to lethal stored voltages and toxic battery chemistry.

**ReCircuit 3D** reduces landfill dumping and unsafe teardowns by:
- **Preventing Amateur Hazards First:** Automatically surfaces high-voltage bulk capacitor discharge protocols (e.g., 400V PSU reservoirs) and lithium cell removal warnings *before* desoldering begins.
- **Turning E-Waste into Documented Inventory:** Generates concrete DIY upcycling builds, scannable QR anti-static bag tags, and exportable CSV salvage manifests.
- **Tracking Measurable Session Metrics:** Persists real-time diversion telemetry in `localStorage`:
  - **Grams Diverted from Landfill** (`totalGramsDiverted`)
  - **Reusable Parts Saved** (`reusablePartsSaved`)
  - **Toxic Hazards Isolated** (`hazardsIsolated`)
  - **Recoverable Metals & Boards Triaged** (`metalPartsRecovered`, `boardsTriaged`)

---

## Architecture

```text
src/
├── app/
│   ├── api/
│   │   ├── analyze/route.ts       # POST/GET: gemini-3.8-flash structured schema + sample fallback
│   │   └── places/route.ts        # POST: gemini-3.8-flash Grounding with Google Maps + fallback
│   ├── globals.css                # Dark obsidian theme (#070B14) & HUD scrollbars
│   ├── layout.tsx                 # App Router metadata & dark shell
│   └── page.tsx                   # Server entry rendering ReCircuitApp
├── components/
│   ├── ApiKeyModal.tsx            # Browser-local Gemini API key override modal
│   ├── Pcb2DXrayOverlay.tsx       # Synchronized 2D X-Ray bounding box overlay
│   ├── Pcb3DViewer.tsx            # R3F WebGL stage, Exploded Y slider & X-Ray board mode
│   ├── PlacesLocatorPanel.tsx     # City & GPS repair/drop-off locator UI
│   ├── QrStickerModal.tsx         # Printable/downloadable PNG QR sticker modal (qrcode.react)
│   ├── ReCircuitApp.tsx           # VisionOS-style 56px HUD, collapsible drawers & toast guardrails
│   └── SalvageBinDrawer.tsx       # Persistent localStorage Salvage Bin & CSV export
├── data/
│   └── sampleBoards.ts            # 3 calibrated sample boards & offline telemetry
├── lib/
│   └── salvageTheme.ts            # Category color tokens, box_2d clamping & CSV builders
└── types/
    └── salvage.ts                 # Shared TypeScript interfaces
```

**Core Stack:** Next.js 16 (App Router, TypeScript) · Tailwind CSS v4 · Three.js (`@react-three/fiber`, `@react-three/drei`) · Framer Motion · `@google/genai` (`gemini-3.8-flash`) · `qrcode.react`

---

## License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
