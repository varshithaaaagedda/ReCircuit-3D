<div align="center">

# ⚡ ReCircuit 3D

**AI-powered 3D X-ray triage for broken electronics. Inspect circuit boards in 3D, recover reusable components, flag toxic hazards, and locate nearby e-waste drop-offs.**

[![Live Demo](https://img.shields.io/badge/Live_Demo-recircuit--silk.vercel.app-10B981?style=for-the-badge)](https://recircuit-silk.vercel.app/)
[![Demo Video](https://img.shields.io/badge/Demo_Video-GitHub_Release_MP4-38BDF8?style=for-the-badge&logo=github)](https://github.com/varshithaaaagedda/ReCircuit-3D/releases/tag/v1.0.0)
[![Hackathon](https://img.shields.io/badge/Arbiter_Hacks_V1-Rethinking_Waste-0EA5E9?style=for-the-badge)](https://recircuit-silk.vercel.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

[Live App](https://recircuit-silk.vercel.app/) · [Demo Video](#-demo-video) · [Rubric & Problem Mapping](#-problem-statement--rubric-mapping) · [Quick Start](#-quick-start) · [How It Works](#-how-it-works--logic) · [Waste Impact](#-waste-reduction-impact) · [Architecture](#-architecture)

</div>

---

## 🎯 Problem Statement & Rubric Mapping

**Chosen Vertical:** Circular Electronics, Hardware Repair & E-Waste Salvage Triage (*Arbiter Hacks V1 — Theme Track: Rethinking Waste*)

Every year, over **62 million metric tons** of e-waste are generated worldwide while under a quarter is formally recycled. Functional microcontrollers, SPI flash memory, RF connectors, and copper inductors are routinely shredded alongside lethal 400V bulk capacitors and leaking lithium cells because makers, students, and repair cafés lack fast visual component triage.

| Hackathon Rubric Dimension | ReCircuit 3D Implementation |
| :--- | :--- |
| **Theme Alignment (*Rethinking Waste*)** | Turns discarded PCBs into interactive 3D salvage twins with **Grams Diverted**, **Reusable Parts Saved**, and **Toxic Hazards Isolated** session metrics. |
| **AI Reasoning & Structured Guardrails** | Uses `gemini-3.8-flash` OpenAPI `responseSchema` (`src/app/api/analyze/route.ts`) + bounding-box clamping (`normalizeBox2d`) + 401/429 rate-limit guardrails. |
| **Deterministic Judge Reliability** | All 3 built-in sample boards (`public/samples/*.jpg`) + `/api/places` ship with calibrated offline fallback telemetry verified by `npm test` (`tests/salvage.test.mjs`). |
| **Interactive 3D UX & Accessibility** | Full-viewport Three.js stage (`ssr: false`), **Exploded View** slider, **X-Ray** wireframe toggle, **2D X-Ray Overlay**, keyboard-accessible drawers, and a **75s Guided Auto-Demo Tour** with Web Speech narration. |
| **Actionable Circular Routing** | Combines per-part **Save to Salvage Bin**, downloadable **PNG QR bag stickers**, **CSV salvage manifests**, and **Google Maps Grounding** drop-off/repair lookup. |

---

## 🎬 Demo Video

- **GitHub Release Video (MP4 Asset):** [`recircuit-3d-demo.mp4` (Release `v1.0.0`)](https://github.com/varshithaaaagedda/ReCircuit-3D/releases/download/v1.0.0/recircuit-3d-demo.mp4) *(upload via GitHub Releases to keep repository size under `10 MB`)*
- **Live Interactive App:** [https://recircuit-silk.vercel.app/](https://recircuit-silk.vercel.app/)
- **External Walkthrough / Explainer:** [YouTube / Loom Walkthrough Placeholder (`v1.0.0`)](https://github.com/varshithaaaagedda/ReCircuit-3D/releases/tag/v1.0.0)
- **Built-In Hands-Free Tour:** Click **`Play Demo Tour`** in the top bar of the live app to run an automated **75-second, 6-scene choreographed tour** (Hero 3D Twin → Router Pedestals → Exploded Y & X-Ray → Hazard Teardown → QR Tag → Maps Locator) with optional browser Web Speech API voiceover.

---

## 🚀 Quick Start

| ⚡ 1-Click Judge Demo (No API Key Required) | 📸 Custom PCB Scan (Live Gemini Vision) |
| :--- | :--- |
| Evaluate the entire 3D triage workflow immediately using pre-calibrated boards: | Upload a photo of any damaged circuit board, router, or power supply: |
| 1. Open **[recircuit-silk.vercel.app](https://recircuit-silk.vercel.app/)**. | 1. Click **API Key** in the top bar and paste a Google AI Studio key *(stored only in browser `localStorage`)*. |
| 2. Select any board under **Sample Boards** (*Wi-Fi Router* · `142g`, *Laptop PSU* · `196g`, or *Microcontroller Module* · `58g`). | 2. Drag & drop a PCB photo (`.jpg`, `.png`, `.webp`) into **Triage Input**. |
| 3. Orbit the 3D board, drag **Exploded View**, toggle **X-Ray**, print **QR** tags, or search **Find Repair / Drop-Off**. | 3. Inspect newly extruded **3D pedestals**, safety alerts, DIY build ideas, and export a CSV manifest. |

### Run & Test Locally

```bash
# 1. Clone the repository (main branch only, < 10 MB)
git clone https://github.com/varshithaaaagedda/ReCircuit-3D.git
cd ReCircuit-3D

# 2. Install dependencies
npm install

# 3. Optional: enable live Gemini Vision & Maps grounding on the server
cp .env.example .env.local
# Add GEMINI_API_KEY=your_key_here inside .env.local

# 4. Run deterministic unit tests, typecheck, lint, and production build
npm test
npx tsc --noEmit
npm run lint
npm run build

# 5. Start locally
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🧠 How It Works & Logic

1. **Multimodal Vision & Coordinate Extraction (`/api/analyze`)**: Sends top-down board imagery to `gemini-3.8-flash` with `responseMimeType: "application/json"` and a strict `responseSchema` returning `deviceSummary`, `estimatedDivertedGrams`, `components[]` (`name`, `category`, `box_2d`, `conditionNote`, `reusePotential`, `safetyWarning`), `diyProjectIdeas[]`, and `safeTeardownSteps[]`.
2. **Coordinate Clamping & 3D Spatial Projection (`Pcb3DViewer.tsx`)**: Normalizes `box_2d` `[ymin, xmin, ymax, xmax]` in `0..1000` space via `normalizeBox2d`, maps the PCB image onto a Three.js substrate (`emissiveMap` + studio lighting), and extrudes color-coded 3D pedestals (**Emerald `#10B981`** Reusable, **Crimson `#EF4444`** Hazardous, **Amber `#F59E0B`** Metal/Copper).
3. **3D Inspection Modes**:
   - **Hero Procedural Twin:** Interactive Three.js motherboard with gold edge connectors, QFP microcontroller, capacitors, heatsink, and animated trace pulses.
   - **Exploded View (`0.0x`–`2.2x`):** Separates detected pedestals along `+Y` with vertical CAD leader tethers.
   - **X-Ray Toggle & 2D X-Ray Overlay:** Switches the board material to translucent cyan wireframe (`Pcb3DViewer.tsx`) or synchronized 2D normalized bounding boxes (`Pcb2DXrayOverlay.tsx`).
4. **Circular Inventory & Local Routing (`/api/places`, `SalvageBinDrawer.tsx`, `QrStickerModal.tsx`)**: Saves parts into `localStorage`, generates downloadable PNG QR labels (`qrcode.react`) and RFC-4180 CSV manifests, and queries nearby repair shops / certified e-waste centers via `gemini-3.8-flash` Grounding with Google Maps (with GPS geolocation and offline fallback).

### Assumptions & Scope

- **Mass Estimates:** Gram diversion estimates (`142g`, `196g`, `58g` for samples; model-estimated for custom uploads) represent approximate assembly mass for triage tracking rather than calibrated laboratory scale measurements.
- **2D-to-3D Projection:** Pedestals extrude top-down `box_2d` regions from single-view photos; true Z-height of physical components is approximated by hazard/metal/reusable tier.
- **Offline Resilience:** Sample boards and Maps fallback links intentionally operate with zero external API keys so judges never hit quota dead ends.

---

## ⚠️ Educational & Hardware Safety Disclaimer

> **Educational & Triage Purposes Only:** ReCircuit 3D provides AI-assisted component identification, salvage suggestions, and safety checklists for **educational, maker, and preliminary e-waste triage purposes only**. It is **not** a substitute for certified electrical testing, proper Personal Protective Equipment (PPE), insulated tools, multimeter voltage verification (especially on >50V / 400V power-supply capacitors and lithium batteries), fume extraction, or licensed municipal hazardous-waste disposal regulations. Always verify zero stored voltage before touching or desoldering any circuit board.

---

## 📚 Data Sources & AI Disclosures

- **E-Waste Statistics:** Global e-waste volume (~62 million metric tons/year, <25% formal recycling rate) referenced from the *UN / UNITAR Global E-Waste Monitor 2024*.
- **AI Vision & Maps Models:** Powered by Google `@google/genai` SDK (`gemini-3.8-flash`) using Structured Outputs (`responseSchema`) and Grounding with Google Maps (`googleMaps` tool).
- **Pre-Calibrated Sample Assets:** High-resolution studio top-down sample PCB boards stored under [`public/samples/`](public/samples/) (`wifi-router-pcb.jpg`, `laptop-psu-pcb.jpg`, `microcontroller-sensor-pcb.jpg`).

---

## ♿ Accessibility & Keyboard Notes

- **Semantic Structure & Alt Text:** All sample thumbnails, X-Ray overlays, and component cards include descriptive `alt` text and ARIA labels (`aria-label` on modal close, drawer collapse, and 2D bounding-box controls).
- **Keyboard Navigation:** Interactive component cards use `role="button"` and `tabIndex={0}` with `Enter` / `Space` activation (avoiding nested `<button>` elements), and the dropzone supports keyboard upload activation.
- **Responsive Viewports (`< 1024px`):** Sidebars auto-collapse on mobile and tablet screens behind high-contrast toggle pills so the 3D stage stays unobstructed.
- **Voiceover Captions:** The **Play Demo Tour** pairs live visual lower-third captions with optional `window.speechSynthesis` narration and an instant mute toggle.

---

## ♻️ Waste Reduction Impact

| Metric Tracked (`localStorage`) | Purpose |
| :--- | :--- |
| `totalGramsDiverted` | Cumulative grams of electronics triaged away from landfill shredding. |
| `reusablePartsSaved` | Functional ICs, memory chips, connectors, and regulators flagged for reuse. |
| `hazardsIsolated` | High-voltage capacitors, vented cells, and corroded batteries flagged prior to teardown. |
| `metalPartsRecovered` | Aluminum heatsinks, RF shields, copper inductors, and gold-plated headers sorted for metal recovery. |

---

## 🏗 Architecture

```text
├── public/samples/                # 3 calibrated top-down PCB images (~2.5 MB total)
├── src/
│   ├── app/
│   │   ├── api/analyze/route.ts   # POST/GET: gemini-3.8-flash structured vision + fallback
│   │   ├── api/places/route.ts    # POST: gemini-3.8-flash Google Maps grounding + fallback
│   │   ├── globals.css            # Obsidian dark theme (#070B14) & HUD scrollbars
│   │   ├── layout.tsx             # Root metadata & dark shell
│   │   └── page.tsx               # Server entry rendering ReCircuitApp
│   ├── components/
│   │   ├── ApiKeyModal.tsx        # Browser-local Gemini API key modal
│   │   ├── DemoTourOverlay.tsx    # 75s 6-scene Guided Auto-Demo Tour + Web Speech
│   │   ├── Pcb2DXrayOverlay.tsx   # Synchronized 2D X-Ray bounding box overlay
│   │   ├── Pcb3DViewer.tsx        # R3F 3D stage, Exploded View slider & X-Ray toggle
│   │   ├── PlacesLocatorPanel.tsx # City & GPS repair/drop-off locator UI
│   │   ├── QrStickerModal.tsx     # Downloadable PNG QR sticker modal (qrcode.react)
│   │   ├── ReCircuitApp.tsx       # 56px VisionOS HUD, collapsible drawers & toast guardrails
│   │   └── SalvageBinDrawer.tsx   # Persistent localStorage Salvage Bin & CSV export
│   ├── data/sampleBoards.ts       # 3 calibrated sample presets & fallback telemetry
│   ├── lib/
│   │   ├── placesHelpers.ts       # Deterministic Maps classification & fallback builder
│   │   └── salvageTheme.ts        # Category tokens, box_2d clamping & CSV builders
│   └── types/salvage.ts           # Shared TypeScript interfaces
└── tests/salvage.test.mjs         # Deterministic unit tests (node --test)
```

---

## 📄 License

Licensed under the **MIT License** — see [LICENSE](./LICENSE).
