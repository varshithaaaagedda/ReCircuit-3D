<div align="center">

# ⚡ ReCircuit 3D

**AI-powered 3D X-ray triage for broken electronics. Inspect circuit boards in 3D, recover reusable components, flag toxic hazards, and locate nearby e-waste drop-offs.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-recircuit--silk.vercel.app-10B981?style=for-the-badge)](https://recircuit-silk.vercel.app/)
[![Hackathon](https://img.shields.io/badge/Arbiter_Hacks_V1-Rethinking_Waste-38BDF8?style=for-the-badge)](https://recircuit-silk.vercel.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

[Live App](https://recircuit-silk.vercel.app/) · [Features](#-features) · [Quick Start](#-quick-start) · [3D Inspection Modes](#-3d-inspection-modes) · [Waste Impact](#-waste-reduction-impact) · [Architecture](#-architecture)

</div>

---

## ✨ Why ReCircuit 3D?

Every year, millions of functional microcontrollers, voltage regulators, sensors, and connectors are discarded inside broken routers, power supplies, and consumer gadgets—while swollen lithium cells and high-voltage bulk capacitors pose fire and toxicity hazards during amateur teardown.

**ReCircuit 3D** transforms any photo of a damaged circuit board into an interactive **3D Digital Twin** powered by **Gemini Vision**, showing students, makers, and repair shops *what to salvage*, *what to handle safely*, and *where to recycle or repair nearby*.

---

## 🚀 Quick Start

There are two ways to experience **[ReCircuit 3D](https://recircuit-silk.vercel.app/)**:

| ⚡ 1-Click Judge Demo (No API Key Required) | 📸 Custom PCB Scan (Live Gemini Vision) |
| :--- | :--- |
| Test the full 3D triage workflow immediately using pre-calibrated reference boards. | Upload a photo of any damaged circuit board, router, or power supply. |
| 1. Open **[recircuit-silk.vercel.app](https://recircuit-silk.vercel.app/)**. | 1. Click **API Key** in the top bar and enter a Google AI Studio key *(stored locally in your browser `localStorage`)*. |
| 2. Select any preset board under **Sample Boards** (*Wi-Fi Router* · `142g`, *Laptop PSU* · `196g`, or *Microcontroller Module* · `58g`). | 2. Drag & drop a PCB photo (`.jpg`, `.png`, `.webp`) into the **Triage Input** dropzone. |
| 3. Orbit the 3D board, drag the **Exploded View** slider, toggle **X-Ray**, generate **QR Salvage Tags**, or query nearby drop-off centers. | 3. Inspect newly extruded **3D bounding pedestals**, safety alerts, DIY build ideas, and export a CSV salvage manifest. |

### Run Locally

```bash
# 1. Clone the repository
git clone https://github.com/varshithaaaagedda/ReCircuit-3D.git
cd ReCircuit-3D

# 2. Install dependencies
npm install

# 3. Configure environment variables (optional for pre-cached samples)
cp .env.example .env.local
# Add GEMINI_API_KEY=your_key_here inside .env.local

# 4. Start the development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🛠 Features

| Capability | Module / Route | Description |
| :--- | :--- | :--- |
| **3D PCB Digital Twin** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | Full-viewport React Three Fiber stage (`#070B14` obsidian palette) rendering a procedural hero motherboard before upload, and texture-mapped 3D pedestals extruded at Gemini's normalized `box_2d` `[ymin, xmin, ymax, xmax]` coordinates after analysis. |
| **Exploded CAD Slider** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | Interactive **Exploded View** height slider (`0.0x`–`2.2x`) that separates detected pedestals vertically along the Y axis with CAD leader tethers back to their board footprints. |
| **X-Ray Wireframe Mode** | [`src/components/Pcb3DViewer.tsx`](src/components/Pcb3DViewer.tsx) | **X-Ray** material toggle transforming the PCB substrate and photo surface into a translucent cyan wireframe diagnostic plane to inspect occluded components and bounding regions. |
| **Safety & Hazard Triage** | [`src/app/api/analyze/route.ts`](src/app/api/analyze/route.ts) | Uses `gemini-3.8-flash` Structured Outputs (`responseSchema`) to classify every part into **Reusable** (`#10B981`), **Hazardous** (`#EF4444`), or **Recyclable Metal / Copper** (`#F59E0B`), with priority safety warnings and step-by-step teardown checklists. |
| **Google Maps Grounding Locator** | [`src/app/api/places/route.ts`](src/app/api/places/route.ts) | Uses `gemini-3.8-flash` with Grounding with Google Maps (`googleMaps` tool + `retrievalConfig.latLng`) to locate nearby board repair shops and certified e-waste drop-offs via city input, GPS geolocation fallback, or curated demo fallback links. |
| **Salvage Bin & Printable QR Labels** | [`src/components/SalvageBinDrawer.tsx`](src/components/SalvageBinDrawer.tsx)<br>[`src/components/QrStickerModal.tsx`](src/components/QrStickerModal.tsx) | `localStorage`-persisted Salvage Bin inventory with one-click **Save to Bin**, board & bin **CSV manifest export**, and downloadable PNG **QR Salvage Tags** powered by `qrcode.react`. |

---

## 🔬 3D Inspection Modes

| Mode / Control | Behavior | Best Used For |
| :--- | :--- | :--- |
| **3D Twin** | Orbitable WebGL stage with click-to-focus camera animation and studio lighting (`emissiveMap` + ambient/hemisphere fill). | Spatial triage, depth inspection, and interactive part selection. |
| **Exploded View (`0.0x`–`2.2x`)** | Elevates component pedestals by hazard/metal/reusable tier along `+Y` with vertical footprint tethers. | Separating dense clusters and highlighting hazardous parts above the board. |
| **X-Ray Toggle** | Renders the PCB chassis and mapped texture as semi-transparent cyan diagnostic geometry with internal grid lines. | Viewing pedestal boundaries and underside alignment cleanly. |
| **2D X-Ray** | Normalized `[ymin, xmin, ymax, xmax]` interactive bounding-box overlay with diagnostic contrast filter (`src/components/Pcb2DXrayOverlay.tsx`). | Pixel-accurate verification synchronized with the 3D inspector cards. |

---

## ♻️ Waste Reduction Impact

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

## 🏗 Architecture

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

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](./LICENSE) file for details.
