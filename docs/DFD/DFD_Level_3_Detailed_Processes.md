# DFD Level 3 – Detailed Process Breakdowns

Level 3 DFDs are created strictly for the three highest-complexity internal processing engines in **CRX ScamShield AI**. Simpler UI rendering and CRUD persistence modules remain at Level 2 to avoid unnecessary over-decomposition.

- **DFD-3.1:** Multi-Stage Zero-Trust Local Forensic Scoring Pipeline (`analyzeScam` inside `3.1–3.4`)
- **DFD-3.2:** Hybrid AI Cloud Inference & Local Verdict Synthesis (`analyzeWithAi` + `analyzeScamAsync` inside `3.5–3.6`)
- **DFD-3.3:** Real-Time WebRTC Screen Capture, Incremental OCR & Alert Loop (`LiveMonitor.jsx` inside `6.1–6.6`)

---

## Diagram 3.1: Multi-Stage Zero-Trust Local Forensic Scoring Pipeline (`DFD-3.1`)

### Diagram Metadata
- **Diagram Title:** Multi-Stage Zero-Trust Local Forensic Scoring Pipeline (Level 3)
- **Diagram Level:** Level 3 (Decomposition of Level 2 Processes `3.1–3.4`)
- **Diagram ID:** `DFD-3.1`
- **Balances With:** Processes `3.1–3.4` in `DFD_Level_2_AI_Detection.md`
- **Source Files Verified:** `src/utils/scamAnalyzer.js` (`analyzeScam`, `isDisclaimerContext`, `CRITICAL_SCAM_PATTERNS`, `DYNAMIC_PAYMENT_REGEX_PATTERNS`, `SECONDARY_SCAM_PATTERNS`)

### Purpose of the Diagram
Shows the internal 7-stage deterministic pipeline executing inside `analyzeScam(text, filename)`, including sliding-window anti-scam disclaimer filtering (`isDisclaimerContext`), multilingual English/Hindi/Punjabi regex checks, corporate impersonation score escalation, zero-trust revocation of mitigating trust credits when critical scams fire, minimum score floors (`>= 85` critical, `>= 25` unverified), and collision-safe token replacement for HTML highlighting.

```mermaid
flowchart TB
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    IN_TEXT("From 2.0 / 6.0\nRaw Text & Filename"):::externalproc
    P4_EXT("Process 4.0\nMCA Company & CIN Verifier"):::externalproc
    OUT_SYNC("To 3.6 / 6.5\nCompleted Local Forensic Object"):::externalproc

    P3_1_1("3.1.1\nEmpty Check & Stage 1 Regex Entity Extraction\n(Emails, UPI, URLs, Phones)"):::process
    P3_2_1("3.2.1\nStage 2: Critical Pattern Scan +\nSliding-Window isDisclaimerContext Guard"):::process
    P3_2_2("3.2.2\nStage 2B: 7 Multilingual Payment Regexes\n(EN / HI / PA) w/ Deduplication"):::process
    P3_2_3("3.2.3\nStage 3 & 4: Secondary Tactics,\nFree Webmail & UPI VPA Scoring"):::process
    P3_3_1("3.3.1\nStage 5: Forged CIN (+50), Mismatch (+45)\n& Corporate Impersonation (+45 / +30)"):::process
    P3_3_2("3.3.2\nStage 6: Conditional Mitigation Credits\n(-30 Official Domain, -20 Active MCA)"):::process
    P3_4_1("3.4.1\nStage 7: Zero-Trust Score Clamping,\nFloors (>=85 Critical / >=25 Unverified) & Verdict"):::process
    P3_4_2("3.4.2\nToken-Safe Highlighted HTML &\nActionable Advice Synthesis"):::process

    IN_TEXT -->|"cleanText & filename"| P3_1_1
    P3_1_1 -->|"normalizedText & Extracted Entities"| P3_2_1
    P3_1_1 -->|"cleanText"| P4_EXT
    P3_1_1 -->|"extractedEmails & extractedUpiIds"| P3_2_3

    P3_2_1 -->|"hasCriticalScam, Initial Flags & Matched Phrases"| P3_2_2
    P3_2_2 -->|"Updated Flags (+85/+90/+95) & highlightMap"| P3_2_3
    P3_2_3 -->|"hasFreeEmail, Payment/Channel Flags & Running Score"| P3_3_1

    P4_EXT -->|"detectedCINs, fakeCinMatch, matchedCompanies, cinMismatch, verifiedCompany"| P3_3_1
    P3_3_1 -->|"Impersonation Flag, Adjusted Score & Updated Flags"| P3_3_2
    P3_3_2 -->|"Final Adjusted Score, verifiedCredentials Flag & Flags"| P3_4_1

    P3_4_1 -->|"finalRiskScore, verdict, status, primaryReason & highlightMap"| P3_4_2
    P3_4_2 -->|"Local Forensic Result (riskScore, confidenceScore, flags, highlightedText, recommendedActions)"| OUT_SYNC
```

### Explanation of Subprocesses & Data Flows
1. **`3.1.1` Entity Extraction:** Extracts unique emails, Indian UPI handles (`@okaxis`, `@ybl`, `@paytm`, etc.), URLs, and `+91` phone numbers.
2. **`3.2.1` Anti-Scam Disclaimer Guard:** Before flagging `recruitment_payment_demand`, `isDisclaimerContext` inspects `[index - 120, index + len + 100]` for phrases like *"does not charge registration fee"* so genuine TCS/Infosys anti-fraud notices are not penalized.
3. **`3.2.2`–`3.2.3` Pattern & Entity Scoring:** Evaluates 7 multilingual regex patterns (Hindi/Hinglish/Punjabi/English), secondary indicators (no interview, urgency, unrealistic wages, WhatsApp/Telegram), free webmail domains (`@gmail.com`), and UPI IDs (`+40`).
4. **`3.3.1`–`3.3.2` Corporate Impersonation vs. Mitigation:** Combines `4.0` verification output with webmail/payment triggers. Mitigating deductions (`-30` domain match, `-20` MCA CIN match) execute **only** if `hasCriticalScam === false`, `!isImpersonation`, and zero `CRITICAL` flags exist.
5. **`3.4.1`–`3.4.2` Zero-Trust Classification & HTML Highlighting:** Forces `riskScore >= 85` (`Scam`) on critical triggers and `>= 25` (`Needs Verification`) when verified corporate credentials are missing, then replaces longest-first matched substrings with `__SCAM_TOKEN_i__` placeholders before injecting CSS `<span>` tags to prevent nested HTML corruption.

---

## Diagram 3.2: Hybrid AI Cloud Inference & Local Verdict Synthesis (`DFD-3.2`)

### Diagram Metadata
- **Diagram Title:** Hybrid AI Cloud Inference & Local Verdict Synthesis (Level 3)
- **Diagram Level:** Level 3 (Decomposition of Level 2 Processes `3.5–3.6`)
- **Diagram ID:** `DFD-3.2`
- **Balances With:** Processes `3.5–3.6` in `DFD_Level_2_AI_Detection.md`
- **Source Files Verified:** `src/services/aiScannerService.js` (`analyzeWithAi`), `src/services/aiChatService.js` (`getApiConfig`), `src/utils/scamAnalyzer.js` (`analyzeScamAsync`)

### Purpose of the Diagram
Details how `analyzeScamAsync` fuses deterministic local forensics with cloud-hosted LLM inference (`analyzeWithAi`), including API key configuration guardrails, `14,000ms` abort timeout handling, Markdown JSON fence stripping, and conservative worst-case escalation rules.

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E2["E2: Groq / xAI\nCloud LLM API"]:::entity
    IN_PAYLOAD("From 2.0 / 6.3\nNormalized Text & Filename"):::externalproc
    IN_LOCAL("From 3.4\nLocal Forensic Result Object"):::externalproc
    OUT_FINAL("To 6.3 / 8.0 / 9.0\nFinal Fused Diagnostic Result"):::externalproc

    P3_5_1("3.5.1\nCheck getApiConfig() & Length >= 15;\nArm 14s AbortController Timer"):::process
    P3_5_2("3.5.2\nSend Forensic JSON-Mode Request\n(temperature 0.1, max 800 tokens)"):::process
    P3_5_3("3.5.3\nStrip Markdown Fences, Parse JSON &\nNormalize Verdict Category"):::process
    P3_6_1("3.6.1\nWorst-Case Escalation Gate\n(isEitherScam / isEitherSuspicious / Dual-Genuine)"):::process
    P3_6_2("3.6.2\nMerge & Deduplicate AI Anomalies,\nExplanations & Recommended Actions"):::process

    IN_PAYLOAD -->|"text.slice(0, 4000) & filename"| P3_5_1
    P3_5_1 -->|"Validated Config (Endpoint, Model, Key) & Signal"| P3_5_2
    P3_5_1 -->|"null (Unconfigured / < 15 chars Short-Circuit)"| P3_6_1

    P3_5_2 -->|"Document Forensic Analysis Payload (JSON-Mode POST)"| E2
    E2 -->|"LLM Choice Content (or Non-OK / Timeout Abort)"| P3_5_2
    P3_5_2 -->|"Raw LLM JSON String"| P3_5_3
    P3_5_2 -->|"null (Network / Timeout Fallback)"| P3_6_1

    P3_5_3 -->|"Normalized AI Result (riskScore, confidenceScore, verdict, detectedAnomalies)"| P3_6_1
    IN_LOCAL -->|"localAnalysis (verdict, riskScore, flags)"| P3_6_1

    P3_6_1 -->|"finalVerdict, finalRisk & Confidence Max"| P3_6_2
    P3_5_3 -->|"aiResult Anomalies, Explanations & Actions"| P3_6_2
    IN_LOCAL -->|"localAnalysis Flags & Fallback Text"| P3_6_2
    P3_6_2 -->|"Merged Scan Result (aiAssisted: true/false)"| OUT_FINAL
```

### Explanation of Subprocesses & Data Flows
1. **`3.5.1`–`3.5.2` Safe External Inference:** Aborts HTTP requests cleanly if Groq/xAI takes more than `14s` or returns non-OK status, returning `null` rather than failing the user's scan.
2. **`3.5.3` Output Sanitization:** Removes accidental ````json` wrappers, parses structured JSON, clamps `riskScore` (`0–100`) and `confidenceScore` (`50–99`), and maps free-form LLM labels (`FRAUD`, `LEGITIMATE`, `INCONCLUSIVE`) into the 4 canonical verdicts.
3. **`3.6.1`–`3.6.2` Zero-Trust Synthesis:** If *either* local heuristics or the cloud LLM classifies the input as `Scam` (`risk >= 70`), the final verdict escalates to `Scam` with floor `85`. `Genuine` is granted **only** if both local and AI engines agree and combined risk `< 20`.

---

## Diagram 3.3: Real-Time WebRTC Screen Capture, Incremental OCR & Alert Loop (`DFD-3.3`)

### Diagram Metadata
- **Diagram Title:** Real-Time WebRTC Screen Capture, Incremental OCR & Alert Loop (Level 3)
- **Diagram Level:** Level 3 (Decomposition of Level 2 Processes `6.1`, `6.2`, `6.5`, `6.6`)
- **Diagram ID:** `DFD-3.3`
- **Balances With:** Processes `6.1–6.6` in `DFD_Level_2_Other_Implemented_Modules.md`
- **Source Files Verified:** `src/pages/LiveMonitor.jsx`, `src/components/liveMonitor/ScreenViewport.jsx`, `src/utils/audioAlert.js`

### Purpose of the Diagram
Details the real-time browser media pipeline operating every `3.0 seconds` during screen monitoring: `getDisplayMedia` stream binding, `onended` browser stop-hook cleanup, `1280px` downscaled `<canvas>` capture, lazy singleton `Tesseract.js` worker execution, incremental text-cache deduplication (`lastFrameTextRef`), and Web Audio API dual-oscillator alert synthesis (`880Hz`/`587Hz`).

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Shared App Window / Device Audio)"]:::entity
    D8[("D8: Live Monitor Cycle State\nlastFrameTextRef, lastAnalysisCacheRef, scanHistory")]:::store
    P3_EXT("Process 3.0\nSync Local analyzeScam"):::externalproc

    P6_1_1("6.1.1\nAcquire Window MediaStream via\ngetDisplayMedia & Bind track.onended"):::process
    P6_2_1("6.2.1\n3.0s Interval Trigger &\nOffscreen Canvas Scale (Max 1280px)"):::process
    P6_2_2("6.2.2\nLazy-Init Singleton Tesseract Worker &\nRecognize Canvas Frame Text"):::process
    P6_2_3("6.2.3\nIncremental Text Cache Check\n(Hit -> Reuse Cache / Miss -> analyzeScam)"):::process
    P6_5_1("6.5.1\nUpdate activeAnalysis & Prepend\nCycle Log (Max 16 Entries)"):::process
    P6_6_1("6.6.1\nSynthesize Web Audio Dual-Tone Alert\n(880Hz/587Hz) & Push Notification"):::process

    E1 -->|"Select Telegram/WhatsApp Window & Allow Capture"| P6_1_1
    P6_1_1 -->|"Live VideoTrack Stream (1.0s Delay + 3.0s Loop)"| P6_2_1
    P6_2_1 -->|"Scaled Offscreen Canvas Buffer"| P6_2_2
    P6_2_2 -->|"Extracted Frame OCR Text"| P6_2_3

    P6_2_3 <-->|"Check / Update lastFrameTextRef & lastAnalysisCacheRef"| D8
    P6_2_3 -->|"Cache Miss Text Payload"| P3_EXT
    P3_EXT -->|"Sync Frame Threat Verdict"| P6_2_3
    P6_2_3 -->|"Frame Analysis Payload + Cycle #"| P6_5_1

    P6_5_1 -->|"Append Cycle Record (slice 0..15)"| D8
    P6_5_1 -->|"Live Viewport Status & Threat Card"| E1
    P6_5_1 -->|"riskScore >= 70 && alertsEnabled"| P6_6_1
    P6_6_1 -->|"Audio Oscillator Tone & Browser Notification"| E1
```

### Explanation of Subprocesses & Data Flows
1. **`6.1.1` Stream Acquisition & Cleanup:** Requests `displaySurface: 'window'` without audio and attaches `track.onended` so clicking the browser's native "Stop sharing" button immediately clears `intervalRef`.
2. **`6.2.1`–`6.2.2` Efficient Frame OCR:** Scales `<video>` frames down to max `1280px` width on an offscreen canvas and reuses one persistent `Tesseract` worker (`tesseractWorkerRef`) across cycles to avoid repeated WASM initialization overhead.
3. **`6.2.3` Incremental Frame Caching:** If the window text has not changed since the previous 3s cycle (`extractedText === lastFrameTextRef.current`), `lastAnalysisCacheRef` is reused immediately without recomputing `analyzeScam`.
4. **`6.5.1`–`6.6.1` Telemetry & Alerts:** Stores up to 16 recent cycle records in `scanHistory` and, when `alertsEnabled` and `riskScore >= 70`, plays a zero-asset Web Audio sawtooth+sine alert (`880Hz -> 587Hz -> 880Hz`) alongside a `Notification` popup if granted.
