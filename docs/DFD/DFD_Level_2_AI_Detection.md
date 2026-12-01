# DFD Level 2 – Hybrid AI & Heuristic Scam Detection

## Diagram Metadata
- **Diagram Title:** Hybrid AI & Heuristic Scam Detection Engine (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `3.0`)
- **Diagram ID:** `DFD-2.3`
- **Balances With:** Process `3.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/utils/scamAnalyzer.js`, `src/services/aiScannerService.js`

---

## Purpose of the Diagram
Decomposes Process `3.0 (Hybrid AI & Heuristic Scam Detection)` into its deterministic 7-stage local forensic pipeline (`analyzeScam`), corporate verification coordination, concurrent cloud LLM evaluation (`analyzeWithAi`), and zero-trust worst-case synthesis (`analyzeScamAsync`). *(See `DFD_Level_3_Detailed_Processes.md` for deeper Level 3 breakdowns of the internal scoring stages `3.1–3.4` and hybrid fusion `3.5–3.6`.)*

---

## Level 2 Scam Detection Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E2["E2: Groq / xAI\nCloud LLM API"]:::entity
    P2_EXT("Process 2.0\nMulti-Modal Ingestion & OCR"):::externalproc
    P6_EXT("Process 6.0\nLive Screen Monitor"):::externalproc
    P4_EXT("Process 4.0\nCompany & MCA CIN Verification"):::externalproc
    P8_EXT("Process 8.0\nScan History & State Persistence"):::externalproc
    P9_EXT("Process 9.0\nDashboard, Reporting & Triage"):::externalproc

    P3_1("3.1\nNormalize Text &\nExtract Forensic Entities"):::process
    P3_2("3.2\nEvaluate Critical Phrases,\nMultilingual Regex & Secondary Rules"):::process
    P3_3("3.3\nApply MCA Verification &\nMitigating Trust Credits"):::process
    P3_4("3.4\nEnforce Zero-Trust Verdict,\nActions & HTML Highlights"):::process
    P3_5("3.5\nExecute Cloud LLM Forensic\nAnalysis (analyzeWithAi)"):::process
    P3_6("3.6\nSynthesize Local + AI Results\n& Deduplicate Flags"):::process

    %% Incoming Inputs
    P2_EXT -->|"Normalized Text Payload & Metadata"| P3_1
    P6_EXT -->|"Captured Frame / Screenshot OCR Text"| P3_1
    P2_EXT -->|"Document Text & Filename (Max 4000 chars)"| P3_5
    P6_EXT -->|"Uploaded Screenshot OCR Text (analyzeScamAsync)"| P3_5

    %% Local Analysis Flow
    P3_1 -->|"cleanText, normalizedText & Extracted Entities (Emails, UPI, URLs, Phones)"| P3_2
    P3_1 -->|"cleanText for Corporate Lookup"| P4_EXT
    P4_EXT -->|"Company Match, Fake CIN & Mismatch Flags"| P3_3
    P3_2 -->|"Accumulated Score, Critical Flags, Webmail & UPI Signals"| P3_3
    P3_3 -->|"Adjusted Score, Impersonation & Verified Trust Signals"| P3_4
    P3_4 -->|"Local Forensic Analysis Object (riskScore, verdict, flags, highlights)"| P3_6
    P3_4 -->|"Direct Sync Result (Live Frame / Fallback)"| P6_EXT

    %% Cloud AI Flow
    P3_5 -->|"Document Forensic Analysis Payload (System Prompt + Text + Key)"| E2
    E2 -->|"Structured JSON Forensic Risk Assessment"| P3_5
    P3_5 -->|"Normalized AI Assessment (or null on Offline/Timeout)"| P3_6

    %% Outgoing Results
    P3_6 -->|"Completed Forensic Result & Verdict"| P8_EXT
    P3_6 -->|"Active Scan Diagnostic Data"| P9_EXT
    P3_6 -->|"Real-Time Screenshot Threat Assessment"| P6_EXT
```

---

## External Entities
- **E2: Groq / xAI Cloud LLM API** — Receives structured forensic prompt + up to 4,000 characters of document text (`temperature: 0.1`, `json_object`, 14s timeout) and returns normalized JSON verdict/anomalies.

---

## Subprocesses (`3.1` – `3.6`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **3.1** | **Normalize Text & Extract Forensic Entities** | `analyzeScam` Stage 1 (`scamAnalyzer.js`): Handles empty guard; extracts unique `EMAIL_REGEX`, `UPI_REGEX`, `URL_REGEX`, and `PHONE_REGEX` hits. |
| **3.2** | **Evaluate Critical Phrases, Multilingual Regex & Secondary Rules** | `analyzeScam` Stages 2, 2B, 3, 4: Checks `CRITICAL_SCAM_PATTERNS` (`recruitment_payment_demand`, `digital_arrest_extortion`, `task_investment_fraud`) filtered by `isDisclaimerContext()`, runs 7 `DYNAMIC_PAYMENT_REGEX_PATTERNS` (EN/HI/PA), checks `SECONDARY_SCAM_PATTERNS`, and scores `FREE_MAIL_DOMAINS` & personal UPI VPAs. |
| **3.3** | **Apply MCA Verification & Mitigating Trust Credits** | `analyzeScam` Stages 5–6: Processes output from `4.0` (`fakeCinMatch` +50, `cinMismatch` +45, `corporate_impersonation` +45/+30); applies `-30` (verified domain email) and `-20` (valid MCA CIN) bonuses ONLY if no critical scam/impersonation flags fired. |
| **3.4** | **Enforce Zero-Trust Verdict, Actions & HTML Highlights** | `analyzeScam` Stage 7: Enforces `0–100` clamp, `>= 85` critical floor, `>= 25` zero-trust floor (`Needs Verification` if credentials missing), builds `recommendedActions`, and builds token-safe `<span class="...">` highlighted HTML. |
| **3.5** | **Execute Cloud LLM Forensic Analysis (`analyzeWithAi`)** | `aiScannerService.js`: Reads `getApiConfig()`, aborts cleanly after `14000ms` via `AbortController`, strips markdown code fences, normalizes verdict strings (`Scam`, `Suspicious`, `Needs Verification`, `Genuine`), returns `null` if key missing/unconfigured/failed. |
| **3.6** | **Synthesize Local + AI Results & Deduplicate Flags** | `analyzeScamAsync` (`scamAnalyzer.js`): Runs worst-case safety synthesis across local & AI verdicts (`isEitherScam`, `isEitherSuspicious`, strict dual-Genuine requirement), merges AI anomalies into `flags`, returns final diagnostic object. |

---

## Data Stores
*(Stateless processing pipeline; uses read-only pattern arrays exported in `scamAnalyzer.js` and invokes `4.0` to query `D6`.)*

---

## Explanation of Data Flows
1. Text payloads enter `3.1` from `Scan.jsx` (`2.0`) or `LiveMonitor.jsx` (`6.0`).
2. `3.1–3.4` run synchronously in milliseconds as a zero-dependency local forensic engine (and serve live 3s WebRTC frames directly).
3. For full document scans and uploaded screenshots (`analyzeScamAsync`), `3.5` concurrently queries `E2` (Groq/xAI) and `3.6` fuses both results using a conservative zero-trust policy before sending outputs to `8.0` and `9.0`.

---

## How the Module Works
By coupling a fast deterministic multi-stage regex + MCA verifier (`3.1–3.4`) with contextual LLM forensics (`3.5`), `CRX ScamShield AI` maintains full detection capability offline or under API rate limits while catching nuanced multilingual social engineering when cloud AI is active.
