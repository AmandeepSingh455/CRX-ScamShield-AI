# DFD Level 0 – Context Diagram

## Diagram Metadata
- **Diagram Title:** CRX ScamShield AI – Context Diagram (Level 0)
- **Diagram Level:** Level 0 (Context Level)
- **Diagram ID:** `DFD-0.0`
- **Source Scope Verified:** `src/App.jsx`, `src/context/AppContext.jsx`, `src/pages/*`, `src/services/*`, `src/utils/*`, `src/components/*`

---

## Purpose of the Diagram
The Context Diagram represents the entire **CRX ScamShield AI** application as a single high-level process (`0.0`) and defines its strict operational boundary. It identifies every external entity that interacts with the browser-based client application and documents all incoming and outgoing data flows verified in the implemented source code.

> **Architectural Ground Truth Note:** Although the repository includes an unimplemented `server/package.json` stub, no backend server (`server.js`), REST API, or MongoDB database exists in the codebase. All document ingestion, Tesseract.js OCR, authentication, local forensic analysis, scan history persistence (`localStorage` / `sessionStorage`), and `jsPDF` report generation execute inside the client browser, with direct outbound HTTPS calls only to the configured Groq or xAI Cloud LLM API and navigation/call triggers to the external National Cyber Helpline (`1930` / `cybercrime.gov.in`).

---

## Legend
- **Rectangle `[...]`**: External Entity
- **Rounded Process `("...")`**: System Process (`0.0`)
- **Directed Arrow `-->|"..."|`**: Named Data Flow

---

## Context Diagram (Mermaid)

```mermaid
flowchart LR
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2.5px,color:#0f172a

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    P0("0.0\nCRX ScamShield AI\nSystem"):::process
    E2["E2: Groq / xAI\nCloud LLM API"]:::entity
    E3["E3: National Cyber Helpline\n(1930 / cybercrime.gov.in)"]:::entity

    %% E1 -> System (Inputs)
    E1 -->|"Registration & Login Credentials"| P0
    E1 -->|"Document File, Image, Camera Photo, Text, URL & Optional Details"| P0
    E1 -->|"Live Screen Stream, Clipboard Screenshot & Simulator Controls"| P0
    E1 -->|"AI Security Chat Query & Active Scan Follow-up"| P0
    E1 -->|"Company / CIN Search & Sector Filter Query"| P0
    E1 -->|"History Actions (Search, Filter, Delete, Clear) & UI Preferences"| P0
    E1 -->|"Threat Map Live Stream Controls & Report / Helpline Request"| P0

    %% System -> E1 (Outputs)
    P0 -->|"Auth Token, Session Status & Route Access"| E1
    P0 -->|"OCR Extracted Text, Risk Score, Verdict & Forensic Report (UI / Copy / PDF)"| E1
    P0 -->|"Live Monitor Verdict, Audio Alert Tone & Browser Push Notification"| E1
    P0 -->|"AI Security Assistant Response"| E1
    P0 -->|"MCA Company Registry & CIN Verification Results"| E1
    P0 -->|"Dashboard KPIs, Risk Chart, Threat Map & Scan History Views"| E1

    %% System <-> E2 (Groq / xAI LLM API)
    P0 -->|"Document Forensic Analysis Payload (POST + Bearer Key)"| E2
    P0 -->|"AI Chat Completion Payload (System Prompt + Context + History)"| E2
    E2 -->|"Structured JSON Forensic Risk Assessment"| P0
    E2 -->|"Conversational AI Security Reply"| P0

    %% System -> E3 (Emergency Cyber Helpline)
    P0 -->|"Emergency Call Trigger (tel:1930) & Portal Redirect (cybercrime.gov.in)"| E3
```

---

## External Entities
| Entity ID | Name | Description & Code Basis |
| :--- | :--- | :--- |
| **E1** | **User (Job Seeker / Citizen)** | Interacts with the React SPA across public (`/login`, `/signup`) and protected routes (`/dashboard`, `/scan`, `/analysis-result`, `/live-monitor`, `/threat-map`, `/scan-history`). Supplies inputs via forms, drag-and-drop uploads, webcam (`getUserMedia`), screen share (`getDisplayMedia`), clipboard (`Ctrl+V`), and interactive controls. |
| **E2** | **Groq / xAI Cloud LLM API** | External OpenAI-compatible inference endpoints (`https://api.groq.com/openai/v1/chat/completions` or `https://api.x.ai/v1/chat/completions`) invoked via `fetch` in `aiScannerService.js` and `aiChatService.js` when `VITE_AI_API_KEY` is configured. |
| **E3** | **National Cyber Helpline (1930 / cybercrime.gov.in)** | External Government of India cyber fraud reporting channel triggered via `tel:1930` links/dialers and external navigation to `https://cybercrime.gov.in` from `CyberHelplineModal.jsx`, `Dashboard.jsx`, `AnalysisResult.jsx`, `Footer.jsx`, `Navbar.jsx`, `Login.jsx`, and `Signup.jsx`. |

---

## Process
| Process ID | Name | Description |
| :--- | :--- | :--- |
| **0.0** | **CRX ScamShield AI System** | Client-side React 19 + Vite application encompassing user authentication, multi-modal document/text/link/camera ingestion, `Tesseract.js` OCR, multi-stage zero-trust scam & regex analysis, MCA CIN/domain verification, hybrid Groq/xAI LLM integration, WebRTC live screen monitoring, simulated threat map telemetry, scan history management, multilingual UI (`en`/`hi`/`pa`), and `jsPDF` forensic reporting. |

---

## Data Stores
*(Data stores are internal to process `0.0` at Level 0 and are explicitly decomposed in Level 1 and Level 2.)*

---

## Explanation of Data Flows
1. **Registration & Login Credentials (`E1 -> 0.0`):** Name, email, password, and "Remember Me" flag submitted on `Signup.jsx` and `Login.jsx`.
2. **Auth Token, Session Status & Route Access (`0.0 -> E1`):** Salted SHA-256 verification outcome, JWT-structured client token persistence, error/success messages, and React Router navigation to protected routes.
3. **Document File, Image, Camera Photo, Text, URL & Optional Details (`E1 -> 0.0`):** Multi-modal scan inputs on `Scan.jsx` (`.png`, `.jpg`, `.jpeg`, `.webp`, `.pdf`, `.docx`, `.txt`, live webcam frames, pasted text, URLs, optional company/salary/platform metadata).
4. **OCR Extracted Text, Risk Score, Verdict & Forensic Report (`0.0 -> E1`):** Extracted text preview, Threat Risk Score (`0–100%`), Confidence Score, verdict (`Scam`, `Suspicious`, `Needs Verification`, `Genuine`), highlighted red flags, MCA verification card, clipboard summary, and generated `jsPDF` file.
5. **Live Screen Stream, Clipboard Screenshot & Simulator Controls (`E1 -> 0.0`):** Browser window share via `getDisplayMedia`, pasted/uploaded screenshots, alert toggles, and Telegram Scenario Simulator step controls on `LiveMonitor.jsx`.
6. **Live Monitor Verdict, Audio Alert Tone & Browser Push Notification (`0.0 -> E1`):** Cycle threat assessments, synthesized Web Audio API warning/ping sounds (`audioAlert.js`), and desktop `Notification` alerts.
7. **AI Security Chat Query & Active Scan Follow-up (`E1 -> 0.0`) / AI Security Assistant Response (`0.0 -> E1`):** User queries and quick prompts in `AiAssistant.jsx`, paired with Markdown-formatted assistant guidance.
8. **Company / CIN Search & Sector Filter Query (`E1 -> 0.0`) / MCA Company Registry & CIN Verification Results (`0.0 -> E1`):** Interactive lookup across 1,000 curated Indian corporate entities in `CompanyRegistryModal.jsx` and offer template pre-filling.
9. **History Actions & UI Preferences (`E1 -> 0.0`) / Dashboard KPIs, Risk Chart, Threat Map & Scan History Views (`0.0 -> E1`):** Scan filtering, deletion, clearing, Dark/Light theme and `EN`/`HI`/`PA` language toggles, plus rendered KPIs, SVGs, and state heatmaps.
10. **Document Forensic Analysis Payload (`0.0 -> E2`) / Structured JSON Forensic Risk Assessment (`E2 -> 0.0`):** Up to 4,000 characters of document text sent with `AI_ANALYSIS_PROMPT` (`temperature: 0.1`, `14s` timeout) returning JSON verdict/risk/anomalies.
11. **AI Chat Completion Payload (`0.0 -> E2`) / Conversational AI Security Reply (`E2 -> 0.0`):** Conversation history plus optional `[Active Document Context]` sent to Groq/xAI returning natural-language security guidance.
12. **Emergency Call Trigger & Portal Redirect (`0.0 -> E3`):** User-initiated `tel:1930` call action or external tab open to `https://cybercrime.gov.in`.

---

## How the System Works (Overview)
`CRX ScamShield AI` operates as a client-first cybersecurity web application. After authenticating locally via salted SHA-256 credential checks, users analyze suspicious job offers, screenshots, camera photos, messages, or URLs. Visual assets pass through an in-browser `Tesseract.js` OCR worker before entering a multi-stage forensic engine combining regex pattern matching, MCA corporate CIN/domain checks against 1,000 Indian companies, and optional Groq/xAI LLM evaluation. Users can also monitor live Telegram/WhatsApp windows via WebRTC screen capture, consult an active-scan-aware AI chatbot, inspect simulated national threat telemetry, download PDF forensic reports, and escalate fraud within the "Golden Hour" to India's `1930` helpline.
