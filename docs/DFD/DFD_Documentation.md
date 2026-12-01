# CRX ScamShield AI – Master Data Flow Diagram (DFD) Documentation

## 1. Complete Project Architecture Overview

**CRX ScamShield AI** (`sc`) is a **pure client-side Single Page Application (SPA)** engineered with **React 19.2**, **Vite 8.1**, **React Router 7.18**, **Tailwind CSS 4.3**, and **Framer Motion**. The platform protects job seekers and citizens against recruitment scams, fake corporate offer letters, Telegram "like & earn" task traps, and digital-arrest cyber extortion.

### Architectural Execution Model
- **Client-First Runtime:** Every interactive page, cryptographic authentication operation, OCR extraction (`Tesseract.js` WASM), heuristic pattern check, corporate MCA CIN cross-reference, WebRTC screen guardian loop, Web Audio alert synthesizer, and forensic A4 PDF generator (`jsPDF`) executes **directly inside the user's browser**.
- **Client-Side Persistence (`D1`–`D5`):** Application state persists locally using browser `localStorage` and `sessionStorage` managed centrally in `src/context/AppContext.jsx` and `src/utils/auth.js`.
- **External AI Inference (`E2`):** When `VITE_AI_API_KEY` is configured in `.env`, the browser sends direct HTTPS `POST` requests to OpenAI-compatible chat completion endpoints at **Groq Cloud** (`https://api.groq.com/openai/v1/chat/completions`, default model `qwen/qwen3.8-27b`) or **xAI Grok** (`https://api.x.ai/v1/chat/completions`, default model `grok-2-latest`). If offline or unconfigured, `analyzeScamAsync` falls back transparently to the deterministic local engine.
- **Emergency Citizen Escalation (`E3`):** High-threat detections and global helpline triggers route users to India's National Cyber Crime Helpline (`tel:1930`) and official portal (`https://cybercrime.gov.in`).

### Architectural & Implementation Verification Findings (No Unimplemented Features Assumed)
1. **Unimplemented Backend Server (`server/`):** The repository contains `server/package.json` (listing Express, Mongoose, JWT, bcryptjs, Multer, dotenv, cors), but **no `server.js` or backend source code exists**, zero Express API routes are implemented, and zero MongoDB collections are connected. Therefore, no backend process or server database is modeled in these DFDs.
2. **PDF & DOCX Ingestion Scope (`src/pages/Scan.jsx`):** While the file picker accepts `.png`, `.jpg`, `.jpeg`, `.webp`, `.pdf`, `.docx`, and `.txt`, actual `Tesseract.js` OCR runs on images and `FileReader.readAsText` runs on `.txt`/`.docx`; `.pdf` uploads populate a standardized metadata summary placeholder rather than binary PDF text extraction.
3. **Simulated Threat Map Telemetry (`src/pages/ThreatMap.jsx`):** Threat Map metrics initialize from static baseline constants in `src/services/threatDataService.js` (`D7`) and animate updates locally via a `3.8s` `setInterval` simulation rather than an external live threat feed API.
4. **Unused/Minimal Context Stubs:** `TRUSTED_PLATFORMS` (`src/utils/scamAnalyzer.js`), `shouldOpenFilePicker` (`src/context/AppContext.jsx`), and the static `"1"` bell icon badge (`src/components/Navbar.jsx`, which opens the Scan History drawer) do not form independent data-processing pipelines. Also note `ScanHistory.jsx` references `clearHistory` where `AppContext.jsx` exports `clearAllHistory`.

---

## 2. List of All Identified Project Modules

### A. Implemented Modules (Covered by DFDs)
| Module ID | Module Name | Primary Source Files | Level 1 Process |
| :--- | :--- | :--- | :---: |
| **M1** | **Authentication & Session Security** | `src/utils/auth.js`, `src/pages/Login.jsx`, `src/pages/Signup.jsx`, `src/App.jsx` (`ProtectedRoute` / `PublicRoute`) | `1.0` |
| **M2** | **Multi-Modal Document Ingestion & OCR** | `src/pages/Scan.jsx`, `tesseract.js` | `2.0` |
| **M3** | **Hybrid Heuristic & AI Scam Detection** | `src/utils/scamAnalyzer.js`, `src/services/aiScannerService.js` | `3.0` |
| **M4** | **Company & MCA 21-Digit CIN Verification** | `src/utils/companyVerifier.js`, `src/data/companiesData.js` (1,000 companies), `src/components/CompanyRegistryModal.jsx` | `4.0` |
| **M5** | **AI Security Chatbot (`AiAssistant`)** | `src/components/AiAssistant.jsx`, `src/services/aiChatService.js`, `src/components/FormattedMessage.jsx` | `5.0` |
| **M6** | **Live Screen Monitor & Telegram Simulator** | `src/pages/LiveMonitor.jsx`, `src/components/liveMonitor/*`, `src/utils/audioAlert.js` | `6.0` |
| **M7** | **National Threat Map Telemetry** | `src/pages/ThreatMap.jsx`, `src/services/threatDataService.js`, `src/components/threatMap/*` | `7.0` |
| **M8** | **Scan History, State & UI Preferences** | `src/context/AppContext.jsx`, `src/pages/ScanHistory.jsx`, `src/components/Navbar.jsx`, `src/utils/translations.js` | `8.0` |
| **M9** | **Dashboard Analytics, Forensic PDF & 1930 Triage** | `src/pages/Dashboard.jsx`, `src/components/RiskChart.jsx`, `src/pages/AnalysisResult.jsx`, `src/components/CyberHelplineModal.jsx`, `src/components/Footer.jsx` | `9.0` |

### B. Unimplemented / Partially Implemented Scaffolds (Excluded from Process Invention)
- **Backend REST API & File Upload Server (`server/`):** Contains only `package.json`; no `server.js` or routes exist.
- **MongoDB / Mongoose Database Collections:** Not implemented; browser `localStorage` and `sessionStorage` serve as the active data stores (`D1`–`D5`).
- **Live Server-Backed Notification Feed & Push Backend:** Navbar notification bell routes directly to the Right Scan History Drawer with a static `"1"` indicator.
- **Binary PDF / DOCX Document Parsers:** Not integrated (`pdfjs-dist` / `mammoth` absent); images undergo real OCR while `.pdf` yields metadata placeholder text.

---

## 3. Total Number of DFD Diagrams Created

| DFD Level | Count | Scope Covered |
| :--- | :---: | :--- |
| **Level 0 (Context)** | **1** | Complete system boundary (`0.0`), 3 external entities (`E1`, `E2`, `E3`) |
| **Level 1 (System)** | **1** | 9 major subsystems (`1.0`–`9.0`) and 8 internal data stores (`D1`–`D8`) |
| **Level 2 (Detailed Modules)** | **9** | Full Level 2 decomposition of all 9 Level 1 processes (`1.0` through `9.0`) |
| **Level 3 (Complex Engines)** | **3** | Deep breakdowns of `3.1–3.4` Scoring Pipeline, `3.5–3.6` Hybrid AI Fusion, and `6.1–6.6` Live WebRTC OCR Loop |
| **Total DFD Diagrams Created** | **14** | Stored across 10 modular diagram files + this master documentation |

---

## 4. Level-Wise Diagram Index

| Diagram ID | Level | Diagram Title | Target Module / Process | File Path |
| :---: | :---: | :--- | :--- | :--- |
| `DFD-0.0` | Level 0 | CRX ScamShield AI – Context Diagram | System `0.0` | [DFD_Level_0_Context.md](./DFD_Level_0_Context.md) |
| `DFD-1.0` | Level 1 | CRX ScamShield AI – Main System Architecture | Processes `1.0` – `9.0`, Stores `D1` – `D8` | [DFD_Level_1_System.md](./DFD_Level_1_System.md) |
| `DFD-2.1` | Level 2 | User Authentication & Session Management | Process `1.0` (`1.1` – `1.5`) | [DFD_Level_2_Authentication.md](./DFD_Level_2_Authentication.md) |
| `DFD-2.2` | Level 2 | Multi-Modal Document Ingestion & OCR Processing | Process `2.0` (`2.1` – `2.6`) | [DFD_Level_2_Scanning.md](./DFD_Level_2_Scanning.md) |
| `DFD-2.3` | Level 2 | Hybrid AI & Heuristic Scam Detection Engine | Process `3.0` (`3.1` – `3.6`) | [DFD_Level_2_AI_Detection.md](./DFD_Level_2_AI_Detection.md) |
| `DFD-2.4` | Level 2 | Company & MCA CIN Verification | Process `4.0` (`4.1` – `4.5`) | [DFD_Level_2_Company_Verification.md](./DFD_Level_2_Company_Verification.md) |
| `DFD-2.5` | Level 2 | AI Security Chatbot & Groq/xAI Communication | Process `5.0` (`5.1` – `5.5`) | [DFD_Level_2_Chatbot.md](./DFD_Level_2_Chatbot.md) |
| `DFD-2.6` | Level 2 | Client-Side Data Storage, History & Preferences Persistence | Process `8.0` (`8.1` – `8.6`) | [DFD_Level_2_Database.md](./DFD_Level_2_Database.md) |
| `DFD-2.7` | Level 2 | Live Screen Monitor & Telegram Scenario Simulator | Process `6.0` (`6.1` – `6.6`) | [DFD_Level_2_Other_Implemented_Modules.md](./DFD_Level_2_Other_Implemented_Modules.md#diagram-27-live-screen-monitor--alerting-process-60) |
| `DFD-2.8` | Level 2 | Threat Map & Telemetry Visualization | Process `7.0` (`7.1` – `7.5`) | [DFD_Level_2_Other_Implemented_Modules.md](./DFD_Level_2_Other_Implemented_Modules.md#diagram-28-threat-map--telemetry-visualization-process-70) |
| `DFD-2.9` | Level 2 | Dashboard Analytics, Forensic PDF & 1930 Helpline Triage | Process `9.0` (`9.1` – `9.5`) | [DFD_Level_2_Other_Implemented_Modules.md](./DFD_Level_2_Other_Implemented_Modules.md#diagram-29-dashboard-analytics-forensic-reporting--1930-helpline-triage-process-90) |
| `DFD-3.1` | Level 3 | Multi-Stage Zero-Trust Local Forensic Scoring Pipeline | Subprocesses `3.1` – `3.4` (`3.1.1` – `3.4.2`) | [DFD_Level_3_Detailed_Processes.md](./DFD_Level_3_Detailed_Processes.md#diagram-31-multi-stage-zero-trust-local-forensic-scoring-pipeline-dfd-31) |
| `DFD-3.2` | Level 3 | Hybrid AI Cloud Inference & Local Verdict Synthesis | Subprocesses `3.5` – `3.6` (`3.5.1` – `3.6.2`) | [DFD_Level_3_Detailed_Processes.md](./DFD_Level_3_Detailed_Processes.md#diagram-32-hybrid-ai-cloud-inference--local-verdict-synthesis-dfd-32) |
| `DFD-3.3` | Level 3 | Real-Time WebRTC Screen Capture, Incremental OCR & Alert Loop | Subprocesses `6.1` – `6.6` (`6.1.1` – `6.6.1`) | [DFD_Level_3_Detailed_Processes.md](./DFD_Level_3_Detailed_Processes.md#diagram-33-real-time-webrtc-screen-capture-incremental-ocr--alert-loop-dfd-33) |

---

## 5. Explanation of Every Diagram

1. **`DFD-0.0` (Context Diagram):** Isolates the entire React SPA inside process `0.0`, mapping every external interaction across `E1` (User), `E2` (Groq/xAI Cloud LLM API), and `E3` (National Cyber Helpline `1930` / `cybercrime.gov.in`).
2. **`DFD-1.0` (System Diagram):** Breaks `0.0` into 9 cohesive subsystems (`1.0`–`9.0`) and 8 actual data stores (`D1`–`D8`), guaranteeing complete flow conservation (balancing) with Level 0.
3. **`DFD-2.1` (Authentication):** Traces client-side signup validation, salted Web Crypto SHA-256 hashing (`D1`), legacy plaintext password upgrades, Base64URL JWT-like token generation/expiration checking (`D2`), `ProtectedRoute`/`PublicRoute` gating, cross-tab `storage`/`pageshow` BFcache protection, and logout cleanup.
4. **`DFD-2.2` (Scanning & OCR):** Tracks all four input modes (`upload`, `camera`, `text`, `link`), `getUserMedia` photo snapshots, `Tesseract.js` WASM worker text extraction, optional recruiter context assembly, and scan dispatch.
5. **`DFD-2.3` (Scam Detection):** Illustrates how normalized text routes through local entity/pattern analysis, coordinates MCA verification (`4.0`), calls Groq/xAI (`E2`), and applies zero-trust fusion (`analyzeScamAsync`).
6. **`DFD-2.4` (Company Verification):** Details 21-char `MCA_CIN_REGEX` validation, forged CIN pattern catching, 1,000-company name/alias lookup (`D6`), CIN-to-company mismatch detection, and interactive modal browsing/template launching.
7. **`DFD-2.5` (Chatbot):** Traces `AiAssistant` query submission, automatic `[Active Document Context]` injection from `D4`, dynamic provider switching (`gsk_` vs `xai-`), Markdown/Unicode rendering (`FormattedMessage`), and scan-scoped chat logging (`D3`).
8. **`DFD-2.6` (Client Database & State):** Maps per-user scan history storage (`scamshield_history_<email>`), quota-exceeded large-preview stripping, active scan `sessionStorage` sync (`D4`), `URL.revokeObjectURL` leak prevention, and Dark/Light + `EN`/`HI`/`PA` preference storage (`D5`).
9. **`DFD-2.7` (Live Monitor):** Covers `getDisplayMedia` window capture, 3-second OCR loop caching (`D8`), `Ctrl+V` screenshot paste, Telegram Scenario Simulator playback, Web Audio alert synthesis, and Notification API dispatch.
10. **`DFD-2.8` (Threat Map):** Covers baseline dataset initialization (`D7`), `3.8s` client-side telemetry simulation, India state tile color interpolation, cubic-bezier hourly spline path generation, and flagged identifier tables.
11. **`DFD-2.9` (Dashboard, Reporting & Triage):** Covers Dashboard KPI calculation (`Total`, `Scam`, `Suspicious`, `Genuine`), `RiskChart` SVG plotting, `AnalysisResult` diagnostic rendering, clipboard summary copy, A4 `jsPDF` forensic generation, and mobile/desktop `1930` / `cybercrime.gov.in` escalation.
12. **`DFD-3.1` (Zero-Trust Forensic Scoring Pipeline):** Opens the 903-line `scamAnalyzer.js` engine into its exact 7 stages, sliding-window anti-scam disclaimer filter, 7 multilingual EN/HI/PA regex rules, impersonation vs. trust-bonus gating, and collision-safe HTML highlight rendering.
13. **`DFD-3.2` (Hybrid AI Fusion):** Maps `aiScannerService.js` + `analyzeScamAsync` concurrency, `14s` `AbortController` handling, fence cleanup, and conservative worst-case escalation (`Scam >= 85`, dual-Genuine `< 20`).
14. **`DFD-3.3` (WebRTC OCR Alert Loop):** Maps track `onended` cleanup, `1280px` offscreen canvas downscaling, lazy reusable Tesseract worker lifecycle, `lastFrameTextRef` cache hit deduplication, and Web Audio `880Hz/587Hz` dual-tone alerting.

---

## 6. Relationships Between Modules & Data Store Matrix

| Data Store | Writing Processes | Reading Processes | Storage Mechanism |
| :--- | :--- | :--- | :--- |
| **D1: Registered Users** | `1.1`, `1.2` (legacy upgrade) | `1.1`, `1.2` | `localStorage["scamshield_registered_users"]` |
| **D2: Auth Session & Token** | `1.2`, `1.3` (revoke), `1.5` (clear) | `1.3`, `1.4` | `localStorage` / `sessionStorage` (`scamshield_auth_token`, `scamshield_user`) |
| **D3: User Scan History & Chat** | `8.1` (`2.0`+`3.0`), `8.3`, `8.5` (`5.0`) | `8.2`, `8.3`, `8.5`, `9.1` | `localStorage["scamshield_history_<email>"]` |
| **D4: Active Scan Session** | `8.1`, `8.2`, `8.3`, `8.4`, `8.5` | `5.2` (Chatbot), `9.2` (AnalysisResult) | `sessionStorage["scamshield_active_scan"]` |
| **D5: UI Preferences** | `8.6` | `8.6` | `localStorage["scamshield_theme"]`, `localStorage["scamshield_lang"]` |
| **D6: MCA Corporate Registry** | Read-only static bundle | `4.3`, `4.4`, `4.5` | `src/data/companiesData.js` (1,000 objects) |
| **D7: Threat Telemetry Baseline** | Read-only static bundle | `7.1` | `src/services/threatDataService.js` |
| **D8: Live Monitor Cycle State** | `6.2`, `6.4`, `6.5` | `6.2`, `6.4`, `6.5` | In-memory React state/refs & `TELEGRAM_SCENARIOS` |

### Cross-Module Dependency Flow
1. **Auth → Storage (`1.0 -> 8.0`):** Authenticated user's email partitions `D3` so separate analysts on the same browser maintain isolated histories.
2. **Company Registry → Ingestion (`4.0 -> 2.0`):** Selecting a verified enterprise template in `CompanyRegistryModal` (`4.5`) pre-fills `Scan.jsx` (`2.1`) with an authentic offer sample containing a genuine CIN and corporate domain.
3. **Ingestion / Live Monitor → Detection → Verification (`2.0 / 6.0 -> 3.0 <-> 4.0`):** Both `Scan` and `LiveMonitor` funnel extracted text into `scamAnalyzer`, which invokes `verifyDocumentCompanyAndCIN` (`4.0`) synchronously during local Stage 5 checks.
4. **Detection → Storage → Chatbot & Reporting (`3.0 -> 8.0 -> 5.0 / 9.0`):** Completed scan results populate `D3` and `D4`, making active scan risk scores and flagged indicators immediately visible to `AiAssistant` (`5.2`), `Dashboard` (`9.1`), `AnalysisResult` (`9.2`), and `jsPDF` (`9.4`).
5. **High-Risk Verdict → Emergency Helpline (`3.0 / 6.0 / 9.0 -> E3`):** Any scan or live monitoring frame reaching threat thresholds highlights the `1930` Cyber Helpline modal/link, completing end-to-end citizen defense.
