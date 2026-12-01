# DFD Level 2 – AI Security Chatbot & Groq/xAI Communication

## Diagram Metadata
- **Diagram Title:** AI Security Chatbot Service (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `5.0`)
- **Diagram ID:** `DFD-2.5`
- **Balances With:** Process `5.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/components/AiAssistant.jsx`, `src/services/aiChatService.js`, `src/components/FormattedMessage.jsx`, `src/context/AppContext.jsx`

---

## Purpose of the Diagram
Decomposes Process `5.0 (AI Security Chatbot Service)` into its real-time chat input ingestion, `[Active Document Context]` injection from `sessionStorage`/`AppContext`, Groq/xAI API endpoint & model resolution (`getApiConfig`), HTTPS chat completions dispatch (`sendChatMessage`), Unicode/Markdown response formatting, and per-scan `chatHistory` persistence.

---

## Level 2 Chatbot Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    E2["E2: Groq / xAI\nCloud LLM API"]:::entity
    D4[("D4: Active Scan Session Store\nsessionStorage")]:::store
    P8_EXT("Process 8.0\nScan History & State Persistence"):::externalproc

    P5_1("5.1\nIngest User Chat Query &\nQuick Prompt Chips"):::process
    P5_2("5.2\nInject Active Scan Context\ninto System Prompt"):::process
    P5_3("5.3\nResolve API Provider, Key &\nModel (getApiConfig)"):::process
    P5_4("5.4\nDispatch Chat Completion &\nHandle API Errors"):::process
    P5_5("5.5\nFormat Assistant Reply &\nLog Scan Chat History"):::process

    %% User Inputs
    E1 -->|"Free-Text Query, Quick Prompt Click or Clear Chat"| P5_1
    P5_1 -->|"Sanitized Message Turn & Conversation History"| P5_2
    P5_1 -->|"User Message Turn (if activeScan present)"| P5_5

    %% Context Injection
    D4 -->|"Active Scan Context (filename, riskScore, verdict, flags)"| P5_2
    P5_2 -->|"System Prompt + Active Document Context + Messages Array"| P5_4
    P5_2 -->|"Auto-Context Announcement Bubble (on Scan Load)"| P5_5

    %% Provider Resolution
    P5_3 -->|"Resolved Endpoint (Groq or xAI), Model & Bearer API Key"| P5_4
    P5_4 -->|"AI Chat Completion Payload (POST JSON + Bearer Key)"| E2
    E2 -->|"Conversational AI Security Reply (or HTTP Error 401/429)"| P5_4

    %% Response & Persistence
    P5_4 -->|"Raw Assistant Reply Text (or User-Friendly Error Notice)"| P5_5
    P5_5 -->|"New User/AI Chat Message Turn (updateScanChat)"| P8_EXT
    P5_5 -->|"Formatted Unicode/Markdown Reply in Floating Chat Drawer"| E1
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)** — Opens the floating `AiAssistant` widget rendered inside `ProtectedRoute`, enters English/Hindi/Punjabi queries or clicks quick-prompt chips (`Verify Company & CIN`, `Is this job offer fake?`, `What is 1930 Helpline?`, `Telegram Task Scam`, or `Why is this flagged?`).
- **E2: Groq / xAI Cloud LLM API** — OpenAI-compatible `v1/chat/completions` endpoint serving `qwen/qwen3.8-27b` (Groq default) or `grok-2-latest` (xAI default when key starts with `xai-`).

---

## Subprocesses (`5.1` – `5.5`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **5.1** | **Ingest User Chat Query & Quick Prompt Chips** | `AiAssistant.jsx` (`handleSendMessage`, `QUICK_PROMPTS`, `handleClearChat`): Appends user message turn (`u-timestamp`), filters conversation messages into `{ role, content }` history, and passes user message to `updateScanChat` when `activeScan` exists. |
| **5.2** | **Inject Active Scan Context into System Prompt** | `AiAssistant.jsx` `useEffect([activeScan])` + `aiChatService.js` lines 67–79: Appends `[Active Document Context]` (`filename`, `riskScore`, `verdict`, and `flags` list) to `SYSTEM_PROMPT` so follow-up questions reference the inspected scan directly. |
| **5.3** | **Resolve API Provider, Key & Model (`getApiConfig`)** | `aiChatService.js` (`getApiConfig`): Reads `import.meta.env.VITE_AI_API_KEY` and `VITE_AI_MODEL`. Selects xAI (`https://api.x.ai/v1/chat/completions`, `grok-2-latest`) if key starts with `xai-`, otherwise Groq (`https://api.groq.com/openai/v1/chat/completions`, `qwen/qwen3.8-27b`). |
| **5.4** | **Dispatch Chat Completion & Handle API Errors** | `aiChatService.js` (`sendChatMessage`): Sends `POST` (`temperature: 0.7`, `max_tokens: 1200`), validates `isConfigured`, maps HTTP `401` (`INVALID_API_KEY`), `429` (`RATE_LIMIT_EXCEEDED`), and empty choices into typed errors caught by `AiAssistant.jsx`. |
| **5.5** | **Format Assistant Reply & Log Scan Chat History** | `FormattedMessage.jsx` (`cleanMathDelimiters`, Unicode superscript conversion, Markdown formatting) + `AiAssistant.jsx`: Renders AI reply bubble (or error notice), displays notification badge when `activeScan.riskScore >= 50`, and invokes `updateScanChat` in `8.0` to store the AI reply. |

---

## Data Stores
- **D4: Active Scan Session Store** (`sessionStorage["scamshield_active_scan"]` via `AppContext.activeScan`) — Read to contextualize chatbot prompts around the currently active document scan.

---

## Explanation of Data Flows
1. The user sends a message or clicks a quick prompt chip in `5.1`.
2. `5.2` merges the system cybersecurity prompt (`SYSTEM_PROMPT`) with active scan metadata from `D4`.
3. `5.3` selects either Groq Cloud or xAI Grok based on `VITE_AI_API_KEY`, and `5.4` transmits the `POST` request to `E2`.
4. `E2` returns the assistant completion; `5.5` converts any LaTeX/superscript patterns cleanly via `FormattedMessage`, renders it to `E1`, and logs the exchange into `D3` via `8.0`.

---

## How the Module Works
The `AiAssistant` floats globally across all authenticated routes inside `ProtectedRoute` (`App.jsx`). Whenever a user runs or selects a scan, the chatbot automatically announces the loaded document and injects its threat index and flagged red flags into the LLM system prompt so users can ask context-aware questions in English, Hindi, or Punjabi.
