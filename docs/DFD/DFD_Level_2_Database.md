# DFD Level 2 – Client-Side Data Storage, Scan History & Preferences Persistence

## Diagram Metadata
- **Diagram Title:** Client-Side Data Storage, Scan History & Preferences Persistence (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `8.0`)
- **Diagram ID:** `DFD-2.6`
- **Balances With:** Process `8.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/context/AppContext.jsx`, `src/pages/ScanHistory.jsx`, `src/components/Navbar.jsx`

---

## Purpose of the Diagram
Decomposes Process `8.0 (Scan History & State Persistence)` into its browser-based storage, quota management, user-scoped isolation, active scan synchronization, deletion/cleanup, and UI preference persistence subprocesses.

> **Architectural Ground Truth Note:** No remote database (e.g., MongoDB or PostgreSQL) is connected in this application. Persistent user scan logs and preferences live in `localStorage`, while the active scan context uses `sessionStorage` to survive page refreshes with a 200 KB preview size guard. Additionally, `ScanHistory.jsx` destructures `clearHistory` from `useApp()`, whereas `AppContext.jsx` provides `clearAllHistory` (used successfully in `Navbar.jsx` drawers).

---

## Level 2 Database & Persistence Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    D3[("D3: User Scan History & Chat Store\nlocalStorage['scamshield_history_<email>']")]:::store
    D4[("D4: Active Scan Session Store\nsessionStorage['scamshield_active_scan']")]:::store
    D5[("D5: UI Preferences Store\nlocalStorage['scamshield_theme', 'scamshield_lang']")]:::store

    P1_EXT("Process 1.0\nUser Authentication"):::externalproc
    P2_EXT("Process 2.0\nMulti-Modal Ingestion"):::externalproc
    P3_EXT("Process 3.0\nHybrid Scam Detection"):::externalproc
    P5_EXT("Process 5.0\nAI Security Chatbot"):::externalproc
    P9_EXT("Process 9.0\nDashboard & Reporting"):::externalproc

    P8_1("8.1\nScope History by User &\nCreate Quota-Safe Scan Entry"):::process
    P8_2("8.2\nQuery, Search & Filter\nScan History & Gallery"):::process
    P8_3("8.3\nDelete / Clear History &\nRevoke Blob Previews"):::process
    P8_4("8.4\nSync Active Scan Context\nto sessionStorage"):::process
    P8_5("8.5\nAppend Scan Chat Turns\nto History Record"):::process
    P8_6("8.6\nManage Theme (Dark/Light) &\nMultilingual Strings (EN/HI/PA)"):::process

    %% 8.1 Create & Scope History
    P1_EXT -->|"Authenticated User Email Key"| P8_1
    P2_EXT -->|"Raw Text & Preview Data URL"| P8_1
    P3_EXT -->|"Completed Forensic Result & Verdict"| P8_1
    P8_1 -->|"User-Scoped Scan Array (Strips Previews >50KB on Quota Error)"| D3
    P8_1 -->|"Newly Created Scan Object"| P8_4

    %% 8.2 Query & Filter
    D3 -->|"Saved User Scan Array"| P8_2
    E1 -->|"Search Query & Verdict Filter (ALL / SCAM / SUSPICIOUS / SAFE)"| P8_2
    P8_2 -->|"Filtered Scan Cards, Left/Right Drawers & Image Gallery"| E1
    P8_2 -->|"Historical Scans & Aggregated Metrics"| P9_EXT
    P8_2 -->|"Selected Scan Object (Open Report / Resume)"| P8_4

    %% 8.3 Delete & Clear
    E1 -->|"Delete Single Scan or Clear All Action"| P8_3
    D3 -->|"Target Scan Record (for Blob URL Check)"| P8_3
    P8_3 -->|"Updated / Empty Scan Array"| D3
    P8_3 -->|"Clear Active Scan (if Deleted)"| P8_4

    %% 8.4 Active Scan Sync
    P1_EXT -->|"Logout Reset Signal"| P8_4
    P8_4 <-->|"Storable Active Scan JSON (Strips Preview >200KB)"| D4

    %% 8.5 Chat History Persistence
    P5_EXT -->|"New User/AI Chat Message Turn (scanId, sender, text)"| P8_5
    D3 -->|"Current User Scan Array"| P8_5
    P8_5 -->|"Updated Scan with Appended chatHistory"| D3
    P8_5 -->|"Updated activeScan chatHistory"| P8_4

    %% 8.6 UI Preferences
    E1 -->|"Theme Toggle (Light/Dark) & Language Selection (en/hi/pa)"| P8_6
    P8_6 <-->|"scamshield_theme & scamshield_lang"| D5
    P8_6 -->|"Localized UI Translations & CSS dark Class Applied"| E1
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)** — Searches, filters, selects, deletes, or clears scan history logs across `ScanHistory.jsx`, `Navbar.jsx` drawers, and `Scan.jsx` sidebar; toggles Light/Dark theme and `EN`/`HI`/`PA` localization.

---

## Subprocesses (`8.1` – `8.6`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **8.1** | **Scope History by User & Create Quota-Safe Scan Entry** | `AppContext.jsx` (`getUserKey`, `addScan`, `safeSaveHistory`): Scopes key to `scamshield_history_<email>`, creates `scan-${Date.now()}` record, prepends to `history`, and automatically strips `preview` images (`>= 50 KB` or index `>= 2`) if `localStorage` throws a quota exception. |
| **8.2** | **Query, Search & Filter Scan History & Gallery** | `ScanHistory.jsx` (`filteredScans`), `Navbar.jsx` (`leftFilteredScans`, `rightFilteredScans`, `imageScans`, `templateScans`), `Scan.jsx` (`filteredHistory`): Performs client-side search on filename/reason/text and verdict filtering, plus supplies `history` to `Dashboard.jsx` (`9.0`). |
| **8.3** | **Delete / Clear History & Revoke Blob Previews** | `AppContext.jsx` (`deleteScan`, `clearAllHistory`): Calls `URL.revokeObjectURL()` on `blob:` previews to prevent browser memory leaks, removes entry or wipes array in `D3`, and clears `D4` if active scan is deleted. |
| **8.4** | **Sync Active Scan Context to `sessionStorage`** | `AppContext.jsx` (`setActiveScan`): Persists `scamshield_active_scan` in `D4`, stripping `preview` strings exceeding `200,000` chars so sessionStorage remains fast and within limits. |
| **8.5** | **Append Scan Chat Turns to History Record** | `AppContext.jsx` (`updateScanChat`): Appends `{ sender, text, timestamp }` to matching scan's `chatHistory` array in `D3` and mirrors the update into `activeScan` (`D4`). |
| **8.6** | **Manage Theme (Dark/Light) & Multilingual Strings** | `AppContext.jsx` (`theme`, `toggleTheme`, `language`, `setLanguage`, `t`) + `src/utils/translations.js`: Persists `scamshield_theme` and `scamshield_lang` in `D5`, toggles `.dark` on `document.documentElement`, and resolves localized strings with English fallback. |

---

## Data Stores
- **D3: User Scan History & Chat Store** (`localStorage["scamshield_history_<email>"]`)
- **D4: Active Scan Session Store** (`sessionStorage["scamshield_active_scan"]`)
- **D5: UI Preferences Store** (`localStorage["scamshield_theme"]`, `localStorage["scamshield_lang"]`)

---

## Explanation of Data Flows
1. `8.1` receives user identity from `1.0`, raw scan text/preview from `2.0`, and forensic verdicts from `3.0`, saving them safely into user-partitioned `D3` storage.
2. `8.2` serves filtered views for `ScanHistory.jsx`, `Navbar.jsx` left/right drawers, and `Dashboard.jsx` (`9.0`), updating `D4` via `8.4` whenever a user clicks to inspect a scan.
3. `8.3` performs cleanup and revokes blob URLs, `8.5` saves `AiAssistant` conversations inside each scan record, and `8.6` persists global theme and trilingual state in `D5`.

---

## How the Module Works
`AppContext.jsx` acts as the centralized browser state store and persistence coordinator. By isolating `localStorage` keys per authenticated email (`scamshield_history_<email>`) and implementing automatic preview-image stripping on quota errors, multiple user accounts can share a browser cleanly without losing scan diagnostics or corrupting JSON storage.
