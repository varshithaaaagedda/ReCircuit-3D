<div align="center">

<!-- Optional: Drop a crisp 16:9 screenshot of your 3D PCB view at docs/hero-preview.png and uncomment the line below -->
<!-- <img src="docs/hero-preview.png" alt="ReCircuit 3D Interactive Hardware Triage" width="100%" /> -->

# ⚡ ReCircuit 3D
### AI-Powered 3D X-Ray & E-Waste Salvage Triage for Broken Electronics

Turn any smartphone photo of a damaged circuit board into an interactive **3D Digital Twin**—identify reusable silicon, isolate toxic hazards before teardown, generate printable QR lab tags, and locate certified local e-waste drop-offs.

[![Live App](https://img.shields.io/badge/Live_Deployment-recircuit--silk.vercel.app-10B981?style=for-the-badge&logo=vercel&logoColor=white)](https://recircuit-silk.vercel.app/)
[![GitHub Repo](https://img.shields.io/badge/Source-varshithaaaagedda%2FReCircuit--3D-0F172A?style=for-the-badge&logo=github&logoColor=white)](https://github.com/varshithaaaagedda/ReCircuit-3D)
[![Track](https://img.shields.io/badge/Arbiter_Hacks_V1-Rethinking_Waste-38BDF8?style=for-the-badge)](https://recircuit-silk.vercel.app/)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=for-the-badge)](LICENSE)

[**Launch Live App ↗**](https://recircuit-silk.vercel.app/) · [**How It Works**](#-how-it-works) · [**Quick Start**](#-quick-start) · [**3D Inspection Suite**](#-3d-inspection-suite) · [**System Architecture**](#-system-architecture) · [**Waste Impact**](#-waste-reduction-impact)

</div>

---

## 🎯 The Problem & Why ReCircuit 3D Exists

Every year, tens of millions of metric tons of consumer electronics are discarded globally—yet **functional microcontrollers, voltage regulators, sensors, and gold-plated connectors** are routinely landfilled inside broken routers, adapters, and appliances. At the same time, untrained disassembly exposes students and repairers to **swollen lithium cells, vented high-voltage capacitors, and corrosive electrolyte residue**.

**ReCircuit 3D** bridges the gap between *"is this junk?"* and *"what can I safely save?"* by projecting AI component detections onto an interactive 3D circuit board stage:

| Triage Layer | Visual Cue | What It Flags | Actionable Output |
| :--- | :---: | :--- | :--- |
| **Reusable Components** | 🟢 **Emerald Pedestal** | Wi-Fi/MCU SoCs, SPI Flash, DC-DC converters, connectors, sensors | Salvage value, reuse potential, DIY project matches, QR lab tag |
| **High-Risk Hazards** | 🔴 **Crimson Pedestal** | Vented/bulging capacitors, 400V bulk caps, swollen Li-ion cells | PPE warnings, discharge/ventilation steps, certified disposal routing |
| **Recoverable Metals** | 🟡 **Amber Pedestal** | Stamped RF shielding cans, copper inductors, heatsinks | Metal recovery weight and local recycling drop-off options |

---

## 🔍 How It Works

1. **Upload or Select a Reference PCB:** Choose one of the 3 pre-calibrated sample boards on cold load or upload a top-down photo (`.jpg`, `.png`, `.webp`) of any damaged circuit board.
2. **Structured Multimodal Triage (`/api/analyze`):** Calls `gemini-3.8-flash` via `@google/genai` with a strict OpenAPI `responseSchema` returning `deviceSummary`, `estimatedDivertedGrams`, `components[]`, `diyProjectIdeas[]`, and `safeTeardownSteps[]`.
3. **Coordinate Clamping & 3D Projection:** `normalizeBox2d` clamps every `[ymin, xmin, ymax, xmax]` region to `0..1000` and extrudes color-coded 3D bounding pedestals directly over the mapped board texture in React Three Fiber.
4. **Salvage & Circular Routing:** Save reusable parts to the persistent **Salvage Bin**, print downloadable **QR Salvage Tags** (`qrcode.react`), export `.csv` manifests, or query nearby repair shops and certified e-waste centers via `/api/places`.

---

## 🚀 Quick Start

Experience **[ReCircuit 3D](https://recircuit-silk.vercel.app/)** immediately in your browser—no hardware or local setup required:

| ⚡ 1-Click Judge Demo *(No API Key Needed)* | 📸 Live Custom PCB Scan *(Gemini Vision)* |
| :--- | :--- |
| Pre-calibrated telemetry lets you test every 3D feature on cold load. | Scan any real damaged board, charger, or development module. |
| 1. Open **[recircuit-silk.vercel.app](https://recircuit-silk.vercel.app/)**. | 1. Click **API Key** in the top header and enter a Google AI Studio key *(saved only in browser `localStorage`)*. |
| 2. Choose one of the 3 **Sample Boards** in the left rail. | 2. Drag & drop a top-down PCB photo (`.jpg`, `.png`, `.webp`). |
| 3. Orbit in 3D, slide **Exploded View**, toggle **X-Ray**, generate **QR Tags**, or search local drop-offs. | 3. Inspect newly extruded 3D bounding pedestals, teardown steps, and export a CSV salvage manifest. |

### Pre-Calibrated Reference Boards Included

| Sample Preset | Hardware Profile | Detected Zones | Estimated Diverted Mass |
| :--- | :--- | :---: | :---: |
| **Damaged Wi-Fi Router Board** | Dual-band 802.11ac mainboard with vented electrolytic bank & RF shield | `8 zones` | `142g` |
| **Laptop Power Supply PCB** | AC-DC flyback converter with 400V primary capacitor & ferrite transformer | `8 zones` | `196g` |
| **Microcontroller & Sensor Module** | ARM/AVR breakout PCB with voltage regulator & corroded coin-cell holder | `8 zones` | `58g` |

### Run & Test Locally

```bash
git clone https://github.com/varshithaaaagedda/ReCircuit-3D.git
cd ReCircuit-3D
npm install
cp .env.example .env.local   # Optional: set GEMINI_API_KEY= for live server-side Vision/Maps
npm test                     # Deterministic unit tests (node --test tests/salvage.test.mjs)
npm run build && npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🎛️ 3D Inspection Suite

* **Interactive 3D Digital Twin (`Three.js` / `React Three Fiber`)** — Projects the PCB image onto a 3D substrate and extrudes clickable pedestals from normalized 2D coordinates (`[ymin, xmin, ymax, xmax]`). Focusing any pedestal smoothly animates the orbital camera to inspect that part.
* **Exploded CAD View Slider** — Elevates detected component pedestals vertically along the Y-axis (`0% → 100%`) with CAD leader tethers to separate dense surface-mount layouts during inspection.
* **X-Ray Wireframe Mode & 2D Overlay Toggle** — Switches the substrate into a translucent wireframe shader to highlight trace geometry, or toggles to a precision 2D X-Ray overlay for flat verification.
* **75-Second Guided Auto-Demo Tour** — Click **Play Demo Tour** in the top bar for a choreographed 6-scene walkthrough with lower-third captions and optional browser Web Speech narration.
* **Safety-First Teardown & DIY Builder** — Pairs hazard callouts (corrosive residue, high-voltage discharge) with step-by-step extraction checklists and practical DIY project ideas built from the board's salvaged parts.
* **Salvage Bin, CSV Manifest & Printable QR Stickers** — Saves harvested parts to a persistent session inventory (`localStorage`), exports `.csv` manifests, and generates scannable QR labels (`qrcode.react`) for university labs and repair benches.
* **Repair Shop & E-Waste Drop-Off Locator** — Queries `/api/places` with Google Maps grounding (plus resilient offline fallback) to surface nearby electronics repair shops and certified e-waste collection centers.

---

## 🏗️ System Architecture

```mermaid
flowchart LR
    A["PCB Photo / 1-Click Sample"] --> B["Next.js App Router UI"]
    B -->|"Image + Optional Header Key"| C["/api/analyze"]
    B -->|"City / Geolocation"| D["/api/places"]
    C -->|"@google/genai Structured Outputs"| E["Normalized JSON Schema: box_2d · category · mass · safety"]
    D -->|"Google Maps Grounding + Fallback"| F["Verified Repair & E-Waste Centers"]
    E --> G["React Three Fiber 3D Stage: Extruded Pedestals · Exploded CAD · X-Ray"]
    E --> H["Salvage Bin · CSV Export · QR Labels"]
```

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

## ♻️ Waste Reduction Impact

| Metric Tracked (`localStorage`) | Purpose |
| :--- | :--- |
| `totalGramsDiverted` | Cumulative grams of electronics triaged away from landfill shredding. |
| `reusablePartsSaved` | Functional ICs, memory chips, connectors, and regulators flagged for reuse. |
| `hazardsIsolated` | High-voltage capacitors, vented cells, and corroded batteries flagged prior to teardown. |
| `metalPartsRecovered` | Aluminum heatsinks, RF shields, copper inductors, and gold-plated headers sorted for metal recovery. |

---

## ⚠️ Educational & Hardware Safety Disclaimer

> **Educational & Triage Purposes Only:** ReCircuit 3D provides AI-assisted component identification, salvage suggestions, and safety checklists for **educational, maker, and preliminary e-waste triage purposes only**. It is **not** a substitute for certified electrical testing, proper Personal Protective Equipment (PPE), insulated tools, multimeter voltage verification (especially on >50V / 400V power-supply capacitors and lithium batteries), fume extraction, or licensed municipal hazardous-waste disposal regulations. Always verify zero stored voltage before touching or desoldering any circuit board.

---

## 📚 Data Sources, AI Disclosures & Accessibility

* **E-Waste Statistics:** Global e-waste volume (~62 million metric tons/year, <25% formal recycling rate) referenced from the *UN / UNITAR Global E-Waste Monitor 2024*.
* **AI Models:** Powered by Google `@google/genai` (`gemini-3.8-flash`) Structured Outputs and Grounding with Google Maps (`googleMaps` tool).
* **Accessibility:** Sample thumbnails and overlays include descriptive `alt` text and ARIA labels; interactive cards use `role="button"` + `tabIndex={0}` with `Enter`/`Space` activation; sidebars auto-collapse on `< 1024px` viewports; and the Guided Demo Tour pairs visual captions with optional `window.speechSynthesis` narration.

---

## 📄 License

Licensed under the **MIT License** — see [LICENSE](./LICENSE).
