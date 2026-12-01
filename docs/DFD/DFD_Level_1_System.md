# DFD Level 1 – Main System Diagram

## Diagram Metadata
- **Diagram Title:** CRX ScamShield AI – Main System Architecture (Level 1)
- **Diagram Level:** Level 1
- **Diagram ID:** `DFD-1.0`
- **Balances With:** `DFD-0.0` (`DFD_Level_0_Context.md`)

---

## Purpose of the Diagram
The Level 1 DFD decomposes the single `0.0 CRX ScamShield AI System` process from Level 0 into its **9 core implemented functional subsystems (`1.0`–`9.0`)** and **8 internal data stores (`D1`–`D8`)**, illustrating how data moves between browser storage, static datasets, internal processing pipelines, and external entities (`E1`, `E2`, `E3`).

---

## Legend
- **Rectangle `[...]`**: External Entity (`E1`, `E2`, `E3`)
- **Rounded Process `("...")`**: Major Subsystem Process (`1.0`–`9.0`)
- **Database/Cylinder `[("...")]`**: Data Store (`D1`–`D8`)
- **Directed Arrow `-->|"..."|`**: Named Data Flow

---

## Level 1 System Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a

    %% External Entities (Must match Level 0)
    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    E2["E2: Groq / xAI\nCloud LLM API"]:::entity
    E3["E3: National Cyber Helpline\n(1930 / cybercrime.gov.in)"]:::entity

    %% Major Processes
    P1("1.0\nUser Authentication &\nSession Management"):::process
    P2("2.0\nMulti-Modal Ingestion &\nOCR Processing"):::process
    P3("3.0\nHybrid AI & Heuristic\nScam Detection"):::process
    P4("4.0\nCompany & MCA CIN\nVerification"):::process
    P5("5.0\nAI Security\nChatbot Service"):::process
    P6("6.0\nLive Screen Monitor &\nAlerting"):::process
    P7("7.0\nThreat Map &\nTelemetry Visualization"):::process
    P8("8.0\nScan History & State\nPersistence"):::process
    P9("9.0\nDashboard, Forensic PDF &\nHelpline Triage"):::process

    %% Actual Data Stores
    D1[("D1: Registered Users Store\nlocalStorage")]:::store
    D2[("D2: Auth Session & Token Store\nlocalStorage / sessionStorage")]:::store
    D3[("D3: User Scan History & Chat Store\nlocalStorage")]:::store
    D4[("D4: Active Scan Session Store\nsessionStorage")]:::store
    D5[("D5: UI Preferences Store\nlocalStorage")]:::store
    D6[("D6: MCA Corporate Registry\n1,000 Companies JS Dataset")]:::store
    D7[("D7: Threat Telemetry Baseline\nStatic JS Constants")]:::store
    D8[("D8: Live Monitor Cycle State\nIn-Memory State & Scenarios")]:::store

    %% 1.0 Authentication Flows
    E1 -->|"Registration & Login Credentials"| P1
    P1 <-->|"User Credential Records"| D1
    P1 <-->|"Auth Token & Profile Session"| D2
    P1 -->|"Auth Token, Session Status & Route Access"| E1
    P1 -->|"Authenticated User Email Key"| P8

    %% 2.0 Ingestion & OCR Flows
    E1 -->|"Document File, Image, Camera Photo, Text, URL & Optional Details"| P2
    P2 -->|"OCR Extracted Text Preview & Progress Status"| E1
    P2 -->|"Normalized Text Payload & Metadata"| P3
    P2 -->|"Raw Text & Preview Data URL"| P8

    %% 3.0 Scam Detection Flows
    P3 -->|"Extracted Company Name & Cited CIN"| P4
    P4 -->|"Company Match, Fake CIN & Mismatch Flags"| P3
    P3 -->|"Document Forensic Analysis Payload"| E2
    E2 -->|"Structured JSON Forensic Risk Assessment"| P3
    P3 -->|"Completed Forensic Result & Verdict"| P8
    P3 -->|"Active Scan Diagnostic Data"| P9

    %% 4.0 Company Verification Flows
    E1 -->|"Company / CIN Search & Sector Filter Query"| P4
    D6 -->|"Corporate CIN, Domain & Alias Records"| P4
    P4 -->|"MCA Company Registry & CIN Verification Results"| E1
    P4 -->|"Selected Corporate Offer Template"| P2

    %% 5.0 Chatbot Flows
    E1 -->|"AI Security Chat Query & Active Scan Follow-up"| P5
    D4 -->|"Active Scan Context Metadata"| P5
    P5 -->|"AI Chat Completion Payload"| E2
    E2 -->|"Conversational AI Security Reply"| P5
    P5 -->|"New User/AI Chat Message Turn"| P8
    P5 -->|"AI Security Assistant Response"| E1

    %% 6.0 Live Monitor Flows
    E1 -->|"Live Screen Stream, Clipboard Screenshot & Simulator Controls"| P6
    P6 -->|"Captured Frame / Screenshot OCR Text"| P3
    P3 -->|"Real-Time Frame Threat Assessment"| P6
    P6 <-->|"Cycle History, Cache & Simulator Scenarios"| D8
    P6 -->|"Live Monitor Verdict, Audio Alert Tone & Browser Push Notification"| E1
    P6 -->|"Emergency Helpline Modal Trigger"| P9

    %% 7.0 Threat Map Flows
    E1 -->|"Threat Map Live Stream Controls"| P7
    D7 -->|"Initial State Tiles, KPIs, Alerts & Flagged IDs"| P7
    P7 -->|"Threat Map KPIs, Heatmap, Charts & Flagged Table"| E1

    %% 8.0 History & Preferences Persistence Flows
    E1 -->|"History Actions (Search, Filter, Delete, Clear) & UI Preferences"| P8
    P8 <-->|"Per-User Scan Records & Chat Logs"| D3
    P8 <-->|"Active Scan Context JSON"| D4
    P8 <-->|"Theme & Language Setting"| D5
    P8 -->|"Scan History Views, Gallery & Active Theme/Language"| E1
    P8 -->|"Historical Scans & Aggregated Metrics"| P9

    %% 9.0 Dashboard, Reporting & Helpline Triage Flows
    E1 -->|"Report Download / Copy / Helpline Action Request"| P9
    P9 -->|"Dashboard KPIs, Risk Chart, Forensic Report (UI / Copy / PDF)"| E1
    P9 -->|"Emergency Call Trigger (tel:1930) & Portal Redirect (cybercrime.gov.in)"| E3
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)**
- **E2: Groq / xAI Cloud LLM API**
- **E3: National Cyber Helpline (`1930` / `cybercrime.gov.in`)**

---

## Processes
| Process ID | Name | Source Files | Responsibility |
| :--- | :--- | :--- | :--- |
| **1.0** | **User Authentication & Session Management** | `auth.js`, `Login.jsx`, `Signup.jsx`, `App.jsx`, `AppContext.jsx` | Salted SHA-256 signup/login, Base64URL JWT-like token issuance/verification, protected routing, BFcache & cross-tab sync, logout. |
| **2.0** | **Multi-Modal Ingestion & OCR Processing** | `Scan.jsx`, `tesseract.js` | Accepts file upload, camera photo (`getUserMedia`), pasted text, or URL; executes in-browser Tesseract WASM OCR on images; appends optional metadata. |
| **3.0** | **Hybrid AI & Heuristic Scam Detection** | `scamAnalyzer.js`, `aiScannerService.js` | Extracts entities, evaluates critical/regex/secondary fraud patterns, enforces zero-trust rules, queries cloud LLM, fuses local + AI verdicts. |
| **4.0** | **Company & MCA CIN Verification** | `companyVerifier.js`, `CompanyRegistryModal.jsx` | Validates 21-char MCA CINs, identifies invalid CIN strings, searches 1,000 companies, detects impersonation mismatches, generates safe templates. |
| **5.0** | **AI Security Chatbot Service** | `AiAssistant.jsx`, `aiChatService.js`, `FormattedMessage.jsx` | Injects active scan context into system prompt, sends conversation history to Groq/xAI API, renders formatted replies, logs chat to scan history. |
| **6.0** | **Live Screen Monitor & Alerting** | `LiveMonitor.jsx`, `ScreenViewport.jsx`, `LiveAnalysisPanel.jsx`, `TelegramSimulator.jsx`, `audioAlert.js` | Captures screen (`getDisplayMedia`) or clipboard screenshots, runs periodic OCR every 3s, simulates Telegram traps, plays Web Audio alerts & browser notifications. |
| **7.0** | **Threat Map & Telemetry Visualization** | `ThreatMap.jsx`, `threatDataService.js`, `src/components/threatMap/*` | Loads baseline national threat data and renders interactive state tile map, news alerts, hourly spline, trending scripts, and flagged UPI/phone table with live simulation. |
| **8.0** | **Scan History & State Persistence** | `AppContext.jsx`, `ScanHistory.jsx`, `Navbar.jsx` | Persists per-user scan arrays, active scan state, chat logs, image previews, theme, and language (`en`/`hi`/`pa`); supports search, filter, delete, clear. |
| **9.0** | **Dashboard, Forensic PDF & Helpline Triage** | `Dashboard.jsx`, `RiskChart.jsx`, `AnalysisResult.jsx`, `CyberHelplineModal.jsx`, `Footer.jsx` | Computes Dashboard KPIs & risk trend chart, renders detailed forensic diagnostics, exports clipboard summaries and `jsPDF` reports, and escalates to 1930/`cybercrime.gov.in`. |

---

## Data Stores
| Store ID | Name | Actual Implementation |
| :--- | :--- | :--- |
| **D1** | **Registered Users Store** | `localStorage["scamshield_registered_users"]` JSON array |
| **D2** | **Auth Session & Token Store** | `localStorage` / `sessionStorage` keys `"scamshield_auth_token"` & `"scamshield_user"` |
| **D3** | **User Scan History & Chat Store** | `localStorage["scamshield_history_<email>"]` JSON array |
| **D4** | **Active Scan Session Store** | `sessionStorage["scamshield_active_scan"]` JSON object |
| **D5** | **UI Preferences Store** | `localStorage["scamshield_theme"]` & `localStorage["scamshield_lang"]` |
| **D6** | **MCA Corporate Registry** | `src/data/companiesData.js` (`COMPANIES_DATABASE`, 1,000 entries) |
| **D7** | **Threat Telemetry Baseline** | `src/services/threatDataService.js` (`INITIAL_*` read-only constants) |
| **D8** | **Live Monitor Cycle State** | In-memory React states (`scanHistory`, `activeAnalysis`), refs (`lastFrameTextRef`), & `TELEGRAM_SCENARIOS` |

---

## Balancing Verification (Level 0 ↔ Level 1)
All external entity data flows in `DFD-0.0` map cleanly to boundary flows in `DFD-1.0`:
- **E1 Inputs** route into `1.0` (Credentials), `2.0` (Documents/Images/Camera/Text/URL), `4.0` (Company Search), `5.0` (Chat Queries), `6.0` (Screen Stream/Screenshots/Simulator), `7.0` (Threat Map Controls), `8.0` (History/UI Preferences), and `9.0` (Report/Helpline Requests).
- **E1 Outputs** originate from `1.0` (Auth/Route status), `2.0` (OCR preview/progress), `4.0` (Registry results), `5.0` (AI Chat replies), `6.0` (Live verdicts/Audio/Push alerts), `7.0` (Threat Map views), `8.0` (Scan History/Drawers/Theme/Lang), and `9.0` (Dashboard KPIs/Charts/Analysis Result/PDF).
- **E2 (`Groq / xAI Cloud LLM API`)** communicates exclusively with `3.0` (Document Forensic Analysis) and `5.0` (Chat Completion).
- **E3 (`National Cyber Helpline`)** receives emergency escalation exclusively from `9.0` (shared modal/links invoked across pages).

---

## How the Modules Work Together
Authentication (`1.0`) unlocks protected routes and supplies the user's email scope to state persistence (`8.0`). When a user scans an offer via `2.0` or monitors a window via `6.0`, extracted text passes into the hybrid analyzer (`3.0`), which calls the MCA verifier (`4.0`) and optionally `E2` before writing the verified scan to `8.0` (`D3`/`D4`). Both the AI Chatbot (`5.0`) and Reporting/Dashboard (`9.0`) read `D3`/`D4` to provide contextual advice, KPI charts, `jsPDF` exports, and `1930` escalation (`E3`). Meanwhile, `7.0` operates semi-independently from `D7` to visualize national cyber fraud patterns.
