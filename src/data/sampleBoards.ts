import type { SampleBoardPreset } from "@/types/salvage";

export const SAMPLE_BOARDS: SampleBoardPreset[] = [
  {
    id: "wifi-router",
    title: "Damaged Wi-Fi Router Board",
    subtitle: "Dual-band 802.11ac mainboard with vented caps & RF shield",
    imagePath: "/samples/wifi-router-pcb.jpg",
    badge: "RF + Networking",
    estimatedGrams: 142,
    fallbackAnalysis: {
      deviceSummary:
        "Dual-band wireless router PCB featuring a central QFN Wi-Fi SoC, SPI NOR flash, stamped RF shielding can, 4-port RJ45 switch jack, dual gold-plated RP-SMA antenna ports, and three aluminum electrolytic power-rail capacitors (center capacitor visibly vented/bulged).",
      estimatedDivertedGrams: 142,
      sourceMode: "cached-fallback",
      components: [
        {
          name: "Vented Electrolytic Capacitor Bank (x3)",
          category: "hazardous",
          box_2d: [335, 790, 702, 880],
          conditionNote:
            "Middle capacitor exhibits classic top-vent scoring corrosion and dried electrolyte residue from thermal stress.",
          reusePotential:
            "Do not reuse; isolate failed electrolyte cells and check adjacent buck converter inductors for reuse.",
          safetyWarning:
            "Corrosive electrolyte residue may irritate skin and eyes. Wear nitrile gloves, desolder outdoors or under fume extraction, and dispose via hazardous e-waste stream.",
        },
        {
          name: "QFN Wi-Fi SoC Processor",
          category: "reusable",
          box_2d: [405, 488, 545, 582],
          conditionNote:
            "Intact QFN package with clean perimeter pads and no visible thermal scorching.",
          reusePotential:
            "High value for embedded Linux / OpenWrt reverse-engineering, UART root-shell experimentation, or hot-air donor silicon.",
          safetyWarning:
            "Lead-free RoHS solder requires 245-260°C hot-air reflow; shield nearby plastic connectors with Kapton tape.",
        },
        {
          name: "8-Pin / 16-Pin SPI Flash Memory IC",
          category: "reusable",
          box_2d: [605, 495, 705, 588],
          conditionNote:
            "Clean SOIC package directly beneath SoC; ideal for SOIC clip dumping or hot-air salvage.",
          reusePotential:
            "Directly reusable as 8MB-32MB SPI flash storage for RP2040, ESP32, or custom BIOS programmer projects.",
          safetyWarning:
            "Verify VCC voltage (typically 3.3V, occasionally 1.8V) before connecting to an external CH341A or Bus Pirate.",
        },
        {
          name: "Stamped Steel / Nickel RF Shield Can",
          category: "recyclable_metal",
          box_2d: [225, 152, 480, 388],
          conditionNote:
            "Surface scratches present; EMI shield encloses sensitive front-end RF amplifiers.",
          reusePotential:
            "Recoverable ferrous/nickel alloy scrap or repurpose as an EMI shield enclosure for DIY SDR receivers.",
          safetyWarning:
            "Sharp stamped sheet-metal edges when prying off frame; use flush cutters or hot-air rather than twisting the PCB.",
        },
        {
          name: "RP-SMA Gold Antenna Connector (Left)",
          category: "reusable",
          box_2d: [78, 498, 245, 565],
          conditionNote:
            "Undamaged brass threads with intact gold plating and clean board-edge solder anchors.",
          reusePotential:
            "Directly reusable 2.4/5 GHz RF bulkhead connector for LoRa, Meshtastic nodes, or custom SDR enclosures.",
          safetyWarning:
            "Large ground-plane thermal mass requires a chisel soldering tip (370°C) with flux and braid to avoid lifting traces.",
        },
        {
          name: "RP-SMA Gold Antenna Connector (Right)",
          category: "reusable",
          box_2d: [78, 715, 245, 782],
          conditionNote:
            "Clean gold-plated SMA bulkhead with intact center pin and minimal oxidation.",
          reusePotential:
            "Pair with salvaged coax pigtail for high-gain directional antenna builds or 433/915 MHz telemetry rigs.",
          safetyWarning:
            "Use leaded/bismuth low-melt solder alloy if preserving the PTFE dielectric insulator from melting.",
        },
        {
          name: "4-Port RJ45 Ethernet Switch Module",
          category: "reusable",
          box_2d: [765, 162, 905, 535],
          conditionNote:
            "Metal EMI housing and spring contacts intact; integrated magnetics likely inside.",
          reusePotential:
            "Salvageable multi-port Ethernet jack block for custom homelab patch panels or Raspberry Pi cluster backplanes.",
          safetyWarning:
            "Multi-pin through-hole array; use a vacuum desoldering gun or hot-air preheater to prevent pad delamination.",
        },
        {
          name: "12V DC Barrel Power Jack",
          category: "reusable",
          box_2d: [762, 788, 912, 868],
          conditionNote:
            "Intact polymer barrel housing with heavy through-hole ground tabs.",
          reusePotential:
            "Plug-and-play 5.5x2.1mm DC input jack for bench power breakout boxes or LED driver enclosures.",
          safetyWarning:
            "Confirm center-pin polarity with a multimeter before wiring into sensitive 5V/3.3V logic circuits.",
        },
      ],
      diyProjectIdeas: [
        "Meshtastic / LoRa Base Station Enclosure using both gold RP-SMA connectors and the stamped RF shield",
        "Portable SPI Flash & EEPROM Hardware Debugger powered via the salvaged 12V DC barrel jack",
        "4-Port Benchtop Ethernet Loopback & PoE Breakout Jig from the RJ45 jack array",
      ],
      safeTeardownSteps: [
        "1. Disconnect all power and inspect the right-side electrolytic capacitor bank for wet electrolyte leaks; wear nitrile gloves.",
        "2. Desolder and isolate the 3 cylindrical electrolytic capacitors first, sealing the vented middle unit in a labeled hazard bag.",
        "3. Apply low-melt bismuth solder to the RJ45 block and RP-SMA ground anchors, then extract with a vacuum desoldering pump.",
        "4. Use a hot-air rework station (350°C, medium airflow) to lift the SPI Flash IC and QFN SoC onto an ESD-safe mat.",
        "5. Pry or reflow the upper-left RF shield can to sort clean steel/copper scrap separately from FR4 fiberglass.",
      ],
    },
  },
  {
    id: "laptop-psu",
    title: "Laptop Power Supply PCB",
    subtitle: "AC-DC flyback converter with 400V bulk cap & ferrite transformer",
    imagePath: "/samples/laptop-psu-pcb.jpg",
    badge: "High Voltage",
    estimatedGrams: 196,
    fallbackAnalysis: {
      deviceSummary:
        "Switched-mode AC-DC laptop power adapter PCB containing a primary 400V bulk electrolytic capacitor, IEC AC inlet with glass fuse, common-mode copper choke, extruded aluminum MOSFET heatsink, yellow-taped ferrite switching transformer, and copper output filter inductor.",
      estimatedDivertedGrams: 196,
      sourceMode: "cached-fallback",
      components: [
        {
          name: "400V Primary Bulk Electrolytic Capacitor",
          category: "hazardous",
          box_2d: [255, 112, 568, 295],
          conditionNote:
            "Large primary-side high-voltage reservoir capacitor secured with white RTV silicone adhesive.",
          reusePotential:
            "Test ESR and leakage current before considering reuse in offline power projects; otherwise route to hazardous cap disposal.",
          safetyWarning:
            "CRITICAL SHOCK HAZARD: Can retain lethal >320V DC charge even days after unplugging. Measure with a DC voltmeter and discharge slowly across a 2kΩ 5W power resistor—never short with a screwdriver.",
        },
        {
          name: "Blue Y-Safety Isolation Capacitors (x2)",
          category: "hazardous",
          box_2d: [420, 272, 512, 420],
          conditionNote:
            "Class-Y ceramic safety capacitors bridging the primary/secondary isolation barrier.",
          reusePotential:
            "Do not repurpose unknown stress-aged Y-caps for mains-referenced designs.",
          safetyWarning:
            "Safety-critical mains isolation components; compromised ceramic dielectric can couple mains AC voltage onto low-voltage outputs.",
        },
        {
          name: "Aluminum Finned Heatsink + Power MOSFETs",
          category: "recyclable_metal",
          box_2d: [185, 445, 382, 788],
          conditionNote:
            "Extruded multi-fin aluminum bar bolted to TO-220 switching MOSFET/Schottky rectifier packages.",
          reusePotential:
            "Excellent thermal heatsink for DIY class-AB audio amplifiers, buck converters, or high-power LED cob arrays; MOSFETs testable out of circuit.",
          safetyWarning:
            "Verify mica/silicone thermal pads and clean white thermal paste residue before handling or recycling aluminum.",
        },
        {
          name: "Yellow Ferrite Flyback Transformer (T1)",
          category: "recyclable_metal",
          box_2d: [445, 465, 715, 708],
          conditionNote:
            "Intact E-core ferrite bobbin with Kapton/Mylar HV insulation tape and heavy enameled copper windings.",
          reusePotential:
            "Recoverable high-purity copper windings and ferrite core for custom boost converters or induction heaters.",
          safetyWarning:
            "Ferrite cores are brittle and crack easily if pried forcefully; warm adhesive with hot air before unwinding copper.",
        },
        {
          name: "Common-Mode Copper Line Choke",
          category: "recyclable_metal",
          box_2d: [552, 295, 682, 400],
          conditionNote:
            "Dual-winding enameled copper toroidal/bobbin choke in the primary EMI stage.",
          reusePotential:
            "Reuse directly as an EMI mains filter on DIY benchtop supplies or harvest clean copper wire.",
          safetyWarning:
            "Ensure board primary side is fully discharged before desoldering near the AC inlet.",
        },
        {
          name: "Copper Output Filter Inductor (L1)",
          category: "recyclable_metal",
          box_2d: [562, 768, 722, 845],
          conditionNote:
            "Heavy-gauge copper-wound toroid on secondary 19V DC output rail.",
          reusePotential:
            "Ideal high-current inductor for DIY LM2596/XL4015 DC-DC buck regulators or solar MPPT prototypes.",
          safetyWarning:
            "Check enamel insulation for nicks before rewiring at high current.",
        },
        {
          name: "IEC AC Inlet Socket & Glass Fuse (F1)",
          category: "reusable",
          box_2d: [582, 62, 798, 248],
          conditionNote:
            "Intact panel-mount AC inlet with fuse holder clips and MOV surge varistor nearby.",
          reusePotential:
            "Directly reusable fused AC mains entry module for enclosure-mounted bench tools or 3D printer PSUs.",
          safetyWarning:
            "Always verify fuse continuity and Earth ground pin integrity with a multimeter before any mains re-use.",
        },
        {
          name: "DC Output Harness Header",
          category: "reusable",
          box_2d: [325, 855, 495, 920],
          conditionNote:
            "4-pin high-current JST-style board header with color-coded heavy-gauge output leads.",
          reusePotential:
            "Harvest wire whip + header for 19V laptop barrel bench leads or battery charger harnesses.",
          safetyWarning:
            "Inspect cable strain-relief jacket for cracks near the PCB exit.",
        },
      ],
      diyProjectIdeas: [
        "19V / 5A Benchtop Variable Lab Power Supply reusing the aluminum heatsink, toroid inductor (L1), and fused IEC inlet",
        "Pure Copper & Ferrite Core Recovery Kit from T1 flyback transformer and common-mode choke",
        "Compact EMI Mains Filter Box using the salvaged IEC socket and primary line choke",
      ],
      safeTeardownSteps: [
        "1. MANDATORY FIRST STEP: Measure voltage across the 400V bulk capacitor leads with a DC multimeter. Discharge through a 2kΩ 5W ceramic resistor until < 5V.",
        "2. Clip or desolder the glass fuse (F1) and IEC inlet after confirming zero stored primary charge.",
        "3. Unscrew the TO-220 MOSFETs from the extruded aluminum heatsink and wipe off aged thermal compound.",
        "4. Desolder the secondary-side copper toroid (L1), DC wire harness, and primary common-mode choke.",
        "5. Isolate the discharged 400V bulk capacitor and blue Y-safety capacitors into dedicated hazardous component bins.",
      ],
    },
  },
  {
    id: "microcontroller-sensor",
    title: "Old Microcontroller & Sensor Module",
    subtitle: "ARM/AVR breakout PCB with corroded coin cell & 16MHz crystal",
    imagePath: "/samples/microcontroller-sensor-pcb.jpg",
    badge: "Embedded IoT",
    estimatedGrams: 58,
    fallbackAnalysis: {
      deviceSummary:
        "Embedded microcontroller and MEMS sensor breakout board housing a central QFP-48/64 microcontroller (U1), 16.000 MHz HC-49S crystal oscillator (Y1), MEMS inertial/environment sensor IC, Mini-USB port (J1), corroded CR2032 lithium coin-cell holder (BAT1), SMD power inductor, and 22-pin gold-plated header.",
      estimatedDivertedGrams: 58,
      sourceMode: "cached-fallback",
      components: [
        {
          name: "Corroded Lithium Coin Cell & Holder (BAT1)",
          category: "hazardous",
          box_2d: [178, 582, 482, 868],
          conditionNote:
            "Visible oxidation and crystalline crust along the positive/negative spring contacts of the lithium cell holder.",
          reusePotential:
            "Discard the depleted coin cell properly; the plastic/nickel holder can be cleaned with isopropyl alcohol or vinegar only after cell removal.",
          safetyWarning:
            "LITHIUM BATTERY HAZARD: Never heat a coin cell with hot air or a soldering iron—risk of rupture/venting. Pop out the cell mechanically with plastic spudgers and tape terminals before recycling.",
        },
        {
          name: "QFP Microcontroller IC (U1)",
          category: "reusable",
          box_2d: [418, 372, 642, 528],
          conditionNote:
            "Intact gull-wing leads with zero bridged pins or moisture damage around U1.",
          reusePotential:
            "Fully salvageable 32-bit/8-bit MCU for breadboard QFP breakout adapters or firmware education kits.",
          safetyWarning:
            "Moisture-sensitive plastic package; pre-bake or heat gently at 320°C with plenty of tacky flux to avoid popcorning.",
        },
        {
          name: "16.000 MHz Quartz Crystal Oscillator (Y1)",
          category: "reusable",
          box_2d: [438, 555, 628, 622],
          conditionNote:
            "Clean metal-can HC-49SMD crystal with intact solder fillets.",
          reusePotential:
            "Standard 16MHz clock reference reusable on bare ATmega328P, STM32, or USB-UART microcontroller builds.",
          safetyWarning:
            "Avoid mechanical shock when desoldering—dropping a quartz crystal can fracture the internal wafer.",
        },
        {
          name: "MEMS Sensor QFN IC",
          category: "reusable",
          box_2d: [215, 242, 342, 325],
          conditionNote:
            "Top-left sensor IC surrounded by intact 0603 decoupling caps and clean silkscreen.",
          reusePotential:
            "Salvageable I2C/SPI accelerometer or environmental sensor for robotics telemetry.",
          safetyWarning:
            "Do not flush open-port MEMS sensors with ultrasonic solvent baths, which can foul internal microstructures.",
        },
        {
          name: "Mini-USB Connector Port (J1)",
          category: "reusable",
          box_2d: [425, 95, 575, 230],
          conditionNote:
            "Solid shielded shell with 4 heavy through-hole anchor tabs.",
          reusePotential:
            "Useful 5V power/data jack for legacy test fixtures or custom USB serial dongles.",
          safetyWarning:
            "Use solder wick on the 4 shell anchor tabs before heating the 5 fine-pitch signal pins.",
        },
        {
          name: "Copper-Wound SMD Power Inductor",
          category: "recyclable_metal",
          box_2d: [582, 668, 720, 742],
          conditionNote:
            "Open-frame ferrite drum wound with bright enameled copper wire.",
          reusePotential:
            "Reusable buck/boost switching inductor or high-grade copper recovery.",
          safetyWarning:
            "Ferrite drum flanges chip easily under tweezers; lift evenly from both solder pads.",
        },
        {
          name: "SOT-223 Linear Voltage Regulator",
          category: "reusable",
          box_2d: [552, 760, 718, 862],
          conditionNote:
            "Clean 3-pin + tab regulator near VCC rail with generous copper pour.",
          reusePotential:
            "Directly reusable 3.3V or 5V LDO regulator for breadboard power rails.",
          safetyWarning:
            "Large ground/output tab acts as a heatsink—preheat board slightly before lifting.",
        },
        {
          name: "22-Pin Gold-Plated Header Strip",
          category: "recyclable_metal",
          box_2d: [772, 195, 845, 805],
          conditionNote:
            "Straight 2.54mm pitch gold-flash pins along bottom edge.",
          reusePotential:
            "Gold-recovery e-waste fraction or clean breadboard jumper pin donor.",
          safetyWarning:
            "Avoid melting the nylon spacer block; extract pins individually if recovering gold contacts.",
        },
      ],
      diyProjectIdeas: [
        "Standalone 16MHz Breadboard Dev Kit pairing U1 microcontroller, Y1 crystal, and the SOT-223 regulator",
        "Mini-USB 5V Regulated Breadboard Power Stick using J1, the SMD inductor, and LDO regulator",
        "I2C Telemetry Breakout Node built by transplanting the salvaged MEMS sensor onto a fresh QFN adapter",
      ],
      safeTeardownSteps: [
        "1. CRITICAL FIRST STEP: Use a plastic spudger (not metal tweezers, which can short + to -) to eject the corroded coin cell from BAT1 and tape both faces.",
        "2. Neutralize any white/green battery corrosion around BAT1 with a cotton swab dipped in distilled white vinegar, then rinse with 99% IPA.",
        "3. Apply flux and desolder the Mini-USB port (J1) and gold pin header strip using solder braid.",
        "4. Use hot air (320°C) to lift the QFP microcontroller (U1), 16MHz crystal (Y1), MEMS sensor, and SMD inductor.",
        "5. Test the SOT-223 regulator on a current-limited bench supply before returning it to parts inventory.",
      ],
    },
  },
];

export function getSampleBoardById(id: string): SampleBoardPreset | undefined {
  return SAMPLE_BOARDS.find((b) => b.id === id);
}
