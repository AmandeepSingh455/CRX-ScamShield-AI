# DFD Level 2 – Other Implemented Modules (Live Monitor, Threat Map, Dashboard & Helpline Triage)

This document contains the Level 2 Data Flow Diagrams for the remaining three implemented major system processes from Level 1:
- **DFD-2.7:** Process `6.0` – Live Screen Monitor & Telegram Scenario Simulator
- **DFD-2.8:** Process `7.0` – Threat Map & Telemetry Visualization
- **DFD-2.9:** Process `9.0` – Dashboard Analytics, Forensic Reporting & 1930 Helpline Triage

---

## Diagram 2.7: Live Screen Monitor & Alerting (`Process 6.0`)

### Diagram Metadata
- **Diagram Title:** Live Screen Monitor & Telegram Scenario Simulator (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `6.0`)
- **Diagram ID:** `DFD-2.7`
- **Balances With:** Process `6.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/pages/LiveMonitor.jsx`, `src/components/liveMonitor/ScreenViewport.jsx`, `src/components/liveMonitor/LiveAnalysisPanel.jsx`, `src/components/liveMonitor/TelegramSimulator.jsx`, `src/utils/audioAlert.js`, `tesseract.js`

### Purpose of the Diagram
Decomposes Process `6.0` into real-time WebRTC window/screen capture (`getDisplayMedia`), static screenshot upload or clipboard (`Ctrl+V`) OCR, 3.0-second canvas frame capture with text deduplication caching, interactive Telegram scam scenario simulation, and synthesized Web Audio + Browser Push Notification alerting. *(See `DFD_Level_3_Detailed_Processes.md` for the Level 3 breakdown of the real-time frame capture and alert loop.)*

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    D8[("D8: Live Monitor Cycle State\nIn-Memory State, Cache & TELEGRAM_SCENARIOS")]:::store
    P3_EXT("Process 3.0\nHybrid AI & Heuristic Scam Detection"):::externalproc
    P9_EXT("Process 9.0\nDashboard & Helpline Triage"):::externalproc

    P6_1("6.1\nCapture Screen Stream via\nWebRTC getDisplayMedia"):::process
    P6_2("6.2\nGrab Video Frame (3.0s) &\nRun Cached Tesseract OCR"):::process
    P6_3("6.3\nIngest Uploaded / Pasted\nScreenshot (Ctrl+V) + OCR"):::process
    P6_4("6.4\nExecute Telegram Scenario\nSimulator Steps"):::process
    P6_5("6.5\nRender Live Threat Panel &\nCycle Telemetry Log"):::process
    P6_6("6.6\nDispatch Web Audio Tone &\nBrowser Push Notification"):::process

    %% Live Screen Share Path
    E1 -->|"Start/Stop Screen Share & Window Selection"| P6_1
    P6_1 -->|"Active MediaStream Tracks"| P6_2
    P6_2 <-->|"Last Frame Text & Cached Analysis Refs"| D8
    P6_2 -->|"Frame OCR Text (Sync analyzeScam)"| P3_EXT

    %% Upload / Paste Screenshot Path
    E1 -->|"Screenshot File Upload or Ctrl+V Clipboard Image"| P6_3
    P6_3 -->|"Screenshot Preview Data URL"| P6_5
    P6_3 -->|"Screenshot OCR Text (analyzeScamAsync)"| P3_EXT

    %% Telegram Simulator Path
    E1 -->|"Replay Demo, Scenario Choice, Auto-Play / Next Step"| P6_4
    D8 -->|"TELEGRAM_SCENARIOS Scripted Messages"| P6_4
    P6_4 -->|"Combined Visible Scenario Text (analyzeScam)"| P3_EXT
    P6_4 -->|"Simulated Chat Step Analysis Payload"| P6_5

    %% Shared Analysis Return & Telemetry
    P3_EXT -->|"Real-Time Frame / Screenshot Threat Assessment"| P6_5
    P6_5 <-->|"ActiveAnalysis & ScanHistory (Max 15 Cycles)"| D8
    P6_5 -->|"Live Monitor Verdict, Risk Bar & Red Flags"| E1
    P6_5 -->|"Threshold Trigger (riskScore >= 70 or < 30)"| P6_6
    P6_5 -->|"Dial 1930 Helpline Click"| P9_EXT

    %% Alerts Path
    E1 -->|"Toggle Alerts Permission Request"| P6_6
    P6_6 -->|"Synthesized Audio Alert (880/587Hz) & Push Notification"| E1
```

### External Entities & Data Stores
- **External Entity:** `E1: User`
- **Data Store:** `D8: Live Monitor Cycle State` (In-memory `activeAnalysis`, `scanHistory`, `lastFrameTextRef`, `lastAnalysisCacheRef`, and `TELEGRAM_SCENARIOS` constants).

### Explanation of Data Flows & How It Works
`6.1` binds a user-shared window to `ScreenViewport`, while `6.2` captures a downscaled frame every 3 seconds, runs reusable Tesseract WASM OCR, and skips redundant scoring via `D8` caching if text has not changed. `6.3` supports static image uploads or `Ctrl+V` clipboard pastes (using full `analyzeScamAsync`), and `6.4` steps through scripted Telegram traps without requiring permissions. All assessment outputs flow into `6.5` for telemetry display and `6.6` for Web Audio API warning tones (`audioAlert.js`) and desktop `Notification` alerts.

---

## Diagram 2.8: Threat Map & Telemetry Visualization (`Process 7.0`)

### Diagram Metadata
- **Diagram Title:** Threat Map & Telemetry Visualization (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `7.0`)
- **Diagram ID:** `DFD-2.8`
- **Balances With:** Process `7.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/pages/ThreatMap.jsx`, `src/services/threatDataService.js`, `src/components/threatMap/StateTileMap.jsx`, `src/components/threatMap/ScamNewsAlerts.jsx`, `src/components/threatMap/HourlyLineChart.jsx`, `src/components/threatMap/TrendingScripts.jsx`, `src/components/threatMap/FlaggedIdentifiersTable.jsx`

### Purpose of the Diagram
Decomposes Process `7.0` into its initialization from static baseline constants (`D7`), client-side `3.8s` live telemetry stream simulation, and visual rendering of India's state cartogram, hourly cubic-bezier spline chart, trending scam scripts, news alerts, and masked UPI/phone identifier table.

> **Implementation Fidelity Note:** `ThreatMap.jsx` does **not** fetch live data from an external backend or government API; it loads `INITIAL_*` constants from `threatDataService.js` (`D7`) and updates KPIs, state tiles, top cities, hourly points, and flagged report counts locally via a `3800ms` React `setInterval`.

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    D7[("D7: Threat Telemetry Baseline\nthreatDataService.js INITIAL_* Constants")]:::store

    P7_1("7.1\nInitialize Baseline Telemetry\nState & Live Stream Toggle"):::process
    P7_2("7.2\nRun 3.8s Live Simulation &\nManual Refresh Cycle"):::process
    P7_3("7.3\nCompute Tile Colors &\nRender India State Cartogram"):::process
    P7_4("7.4\nGenerate Hourly Cubic Spline &\nTrending Script Bars"):::process
    P7_5("7.5\nRender News Advisories &\nFlagged UPI / Phone Table"):::process

    E1 -->|"Pause/Resume Streaming & Manual Refresh Actions"| P7_1
    D7 -->|"INITIAL_KPIS, STATE_TILES, TOP_CITIES, ALERTS, HOURLY, SCRIPTS, IDENTIFIERS"| P7_1

    P7_1 -->|"Mutable React Telemetry State & isLiveActive Flag"| P7_2
    P7_2 -->|"Updated KPIs, State Counts & Top Cities List"| P7_3
    P7_2 -->|"Updated 24h Hourly Counts & Trending Scripts"| P7_4
    P7_2 -->|"Updated Flagged Identifiers & Police Alerts Feed"| P7_5

    E1 -->|"Hover / Focus on State Tile or Chart Data Point"| P7_3
    E1 -->|"Hover / Inspect Hourly Data Point"| P7_4

    P7_3 -->|"KPI Cards, Color-Interpolated India Tile Map & Top 8 Cities"| E1
    P7_4 -->|"Interactive SVG Spline Area Chart & Script Trend Percentages"| E1
    P7_5 -->|"Verified Scam News Cards & Masked UPI/Phone/Telegram Table"| E1
```

### External Entities & Data Stores
- **External Entity:** `E1: User`
- **Data Store:** `D7: Threat Telemetry Baseline` (`src/services/threatDataService.js`).

### Explanation of Data Flows & How It Works
On mount, `7.1` loads baseline KPIs (`1847` scams today, `23` active scripts, `6412` flagged UPI IDs, `912` reports), 30 Indian state/UT tile coordinates, 8 top cities, 5 news advisories, 12 bi-hourly chart intervals, 6 trending scripts, and 6 masked identifiers from `D7`. Unless paused by `E1`, `7.2` ticks every `3.8s` to simulate incoming reports. `7.3` computes Mint-to-Amber-to-Crimson gradients (`getTileColorStyle`), `7.4` generates SVG cubic-bezier spline curves (`generateSplinePath`), and `7.5` renders the alerts feed and masked identifiers table.

---

## Diagram 2.9: Dashboard Analytics, Forensic Reporting & 1930 Helpline Triage (`Process 9.0`)

### Diagram Metadata
- **Diagram Title:** Dashboard Analytics, Forensic Reporting & 1930 Helpline Triage (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `9.0`)
- **Diagram ID:** `DFD-2.9`
- **Balances With:** Process `9.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/pages/Dashboard.jsx`, `src/components/RiskChart.jsx`, `src/pages/AnalysisResult.jsx`, `src/components/CyberHelplineModal.jsx`, `src/components/Footer.jsx`, `src/components/Navbar.jsx`, `jspdf`

### Purpose of the Diagram
Decomposes Process `9.0` into Dashboard KPI & SVG risk-trend calculation, multi-fallback forensic result display (`AnalysisResult.jsx`), clipboard summary export, client-side `jsPDF` forensic dossier creation, and emergency `1930` / `cybercrime.gov.in` victim triage.

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    E3["E3: National Cyber Helpline\n(1930 / cybercrime.gov.in)"]:::entity
    D4[("D4: Active Scan Session Store\nsessionStorage")]:::store
    P3_EXT("Process 3.0\nHybrid Scam Detection"):::externalproc
    P6_EXT("Process 6.0\nLive Screen Monitor"):::externalproc
    P8_EXT("Process 8.0\nScan History & State Persistence"):::externalproc

    P9_1("9.1\nAggregate Dashboard KPIs &\nRender RiskChart SVG"):::process
    P9_2("9.2\nResolve Active Scan & Render\nForensic AnalysisResult UI"):::process
    P9_3("9.3\nCopy Formatted Summary\nto System Clipboard"):::process
    P9_4("9.4\nGenerate Court-Ready A4\nForensic PDF via jsPDF"):::process
    P9_5("9.5\nTriage Emergency 1930 Dialer,\nHelpline Modal & Portal Link"):::process

    %% Dashboard Flows
    P8_EXT -->|"Historical Scans & Aggregated Metrics"| P9_1
    P9_1 -->|"KPI Cards (Total/Scam/Suspicious/Genuine), Recent Logs & Trend Chart"| E1

    %% Forensic Result Resolution
    P3_EXT -->|"Active Scan Diagnostic Data"| P9_2
    P8_EXT -->|"Router State Scan / History Fallback"| P9_2
    D4 -->|"Fallback sessionStorage Active Scan JSON"| P9_2
    P9_2 -->|"Threat Gauge, Flags, MCA Card, Highlighted Text & Entities"| E1

    %% Exports
    E1 -->|"Copy Summary Request"| P9_3
    P9_2 -->|"Current Scan Summary Fields"| P9_3
    P9_3 -->|"Formatted Plaintext Report Copied to Clipboard"| E1

    E1 -->|"Download PDF Report Request"| P9_4
    P9_2 -->|"Verdict, Flags, MCA CIN & Scanned Text Snippet"| P9_4
    P9_4 -->|"Downloaded ScamShield_Report_<filename>.pdf"| E1

    %% Emergency 1930 Helpline Triage
    E1 -->|"1930 Banner / Button / Footer Click"| P9_5
    P6_EXT -->|"Emergency Helpline Modal Trigger"| P9_5
    P9_2 -->|"High-Threat (riskScore >= 40) 1930 Advisory Trigger"| P9_5
    P9_5 -->|"Mobile tel:1930 / Desktop Modal Guidance & Copy 1930"| E1
    P9_5 -->|"Emergency Call Trigger (tel:1930) & Portal Redirect (cybercrime.gov.in)"| E3
```

### External Entities & Data Stores
- **External Entities:** `E1: User`, `E3: National Cyber Helpline (1930 / cybercrime.gov.in)`
- **Data Store:** `D4: Active Scan Session Store` (read as fallback in `AnalysisResult.jsx` when `location.state.scan` or `activeScan` is empty).

### Explanation of Data Flows & How It Works
`9.1` computes live metrics from `history` (`Total Scans`, `Scams Detected`, `Suspicious`, `Genuine`) and plots the last 6 scans in `RiskChart.jsx`. `9.2` resolves the inspected scan cleanly across router state, `AppContext`, `sessionStorage` (`D4`), or latest history and displays the circular SVG risk gauge, confidence bar, highlighted text, MCA verification card, and extracted entities. Users can export via `9.3` (clipboard) or `9.4` (`jsPDF` A4 forensic PDF including 1930 advisories when `riskScore >= 40`). `9.5` automatically triggers `tel:1930` on coarse-pointer mobile devices (`openHelpline` in `AppContext.jsx`) or opens `CyberHelplineModal` on desktop, linking to `https://cybercrime.gov.in` (`E3`).
