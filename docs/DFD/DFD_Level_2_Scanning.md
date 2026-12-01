# DFD Level 2 – Multi-Modal Document Ingestion & OCR Processing

## Diagram Metadata
- **Diagram Title:** Multi-Modal Document Ingestion & OCR Processing (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `2.0`)
- **Diagram ID:** `DFD-2.2`
- **Balances With:** Process `2.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/pages/Scan.jsx`, `tesseract.js`

---

## Purpose of the Diagram
Decomposes Process `2.0 (Multi-Modal Ingestion & OCR Processing)` into the actual ingestion workflows implemented in `Scan.jsx`: mode selection (`upload`, `camera`, `text`, `link`), file reading & preview generation, webcam capture (`getUserMedia`), client-side `Tesseract.js` OCR extraction, payload + optional context assembly, and dispatch to the scam analyzer and persistence layer.

> **Implementation Fidelity Note:** In `Scan.jsx` (`processSelectedFile`), image files (`png`, `jpg`, `jpeg`, `webp`, `gif`) execute real `Tesseract.js` OCR, and `.txt` files are read via `FileReader.readAsText`. `.pdf` files are **not** parsed by a PDF text-extraction library—they populate a standardized document header string (`OFFICIAL APPOINTMENT / OFFER DOCUMENT [filename]`) for metadata/AI/optional-context inspection. `.docx` falls back to `FileReader.readAsText`.

---

## Level 2 Scanning & OCR Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    P4_EXT("Process 4.0\nCompany & MCA CIN Verification"):::externalproc
    P3_EXT("Process 3.0\nHybrid AI & Heuristic Scam Detection"):::externalproc
    P8_EXT("Process 8.0\nScan History & State Persistence"):::externalproc

    P2_1("2.1\nSelect Input Mode &\nLoad Quick / Company Template"):::process
    P2_2("2.2\nIngest Uploaded File &\nGenerate Base64 Preview"):::process
    P2_3("2.3\nCapture Live Camera Photo\nvia getUserMedia & Canvas"):::process
    P2_4("2.4\nExecute Client-Side\nTesseract.js WASM OCR"):::process
    P2_5("2.5\nAssemble Payload Text,\nURL & Optional Context"):::process
    P2_6("2.6\nDispatch Scan Job &\nUpdate Scanner Status"):::process

    %% Mode Routing & Templates
    E1 -->|"Tab Choice (Upload/Camera/Text/Link) or Mock Sample Click"| P2_1
    P4_EXT -->|"Selected Corporate Offer Template (location.state)"| P2_1
    P2_1 -->|"Text Template & Prefilled Filename"| P2_5

    %% File Upload Ingestion
    E1 -->|"Drag-and-Drop / Browse File (.png, .jpg, .webp, .pdf, .docx, .txt)"| P2_2
    P2_2 -->|"Image File Blob (for OCR)"| P2_4
    P2_2 -->|"Plaintext File Content / PDF Metadata String"| P2_5
    P2_2 -->|"Base64 Image Preview & File Size Metadata"| P2_6

    %% Camera Capture Ingestion
    E1 -->|"Camera Permission & Capture Photo Action (getUserMedia Stream)"| P2_3
    P2_3 -->|"Captured PNG Photo Blob"| P2_4
    P2_3 -->|"Captured Photo Base64 Preview & Filename"| P2_6

    %% OCR Processing
    P2_4 -->|"OCR Progress % (0-100) & Extracted Text Feedback"| E1
    P2_4 -->|"Recognized Plain Text String"| P2_5

    %% Payload Assembly
    E1 -->|"Pasted Message Text, Suspicious URL & Optional Context\n(Company, Salary/Fee, Platform)"| P2_5
    P2_5 -->|"Combined Payload Text & Effective Filename"| P2_6

    %% Dispatch Outputs
    P2_6 -->|"Normalized Text Payload & Metadata"| P3_EXT
    P2_6 -->|"Raw Text & Preview Data URL"| P8_EXT
    P2_6 -->|"OCR Text Preview, Progress Bars & Toast Feedback"| E1
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)** — Chooses scan modes, drops/uploads files, allows camera capture, pastes text or URLs, fills optional recruiter context, or clicks sample templates; receives OCR progress bars, extracted text preview, and upload toast alerts.

---

## Subprocesses (`2.1` – `2.6`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **2.1** | **Select Input Mode & Load Quick / Company Template** | `Scan.jsx` (`activeTab` state, `MOCK_SCAM_TEMPLATES`, `useEffect` reading `location.state.templateCompany` from `4.0`). |
| **2.2** | **Ingest Uploaded File & Generate Base64 Preview** | `Scan.jsx` (`handleDrop`, `handleFileInput`, `processSelectedFile`, `convertToBase64`): Computes file size, generates Base64 preview for images, routes images to `2.4`, assigns template metadata for `.pdf`, reads text via `FileReader.readAsText` for `.txt`/`.docx`. |
| **2.3** | **Capture Live Camera Photo via `getUserMedia` & Canvas** | `Scan.jsx` (`startCamera`, `capturePhoto`, `stopCamera`): Acquires environment-facing camera stream, draws frame onto hidden `<canvas>`, exports `image/png` Blob and Base64 preview URL. |
| **2.4** | **Execute Client-Side `Tesseract.js` WASM OCR** | `Scan.jsx` (`runOcr` using `createWorker('eng', 1)`): Runs optical character recognition entirely in-browser, streams `recognizing text` percentage progress to `E1`, terminates worker on completion. |
| **2.5** | **Assemble Payload Text, URL & Optional Context** | `Scan.jsx` (`handleAnalyse`): Combines `textInput`, prefixed `linkInput` (`[INSPECTED SUSPICIOUS LINK]: ...`), and optional details (`Claimed Company`, `Stated Salary / Demand`, `Contact Platform`); derives `effectiveFilename` (`Link Analysis (...)`, `Pasted Message Scan`, or uploaded filename). |
| **2.6** | **Dispatch Scan Job & Update Scanner Status** | `Scan.jsx` (`handleAnalyse`): Calls `analyzeScamAsync(payloadText, effectiveFilename)` in Process `3.0`, passes `(effectiveFilename, payloadText, result, previewUrl)` to `addScan` in Process `8.0`, updates `selectedScan` and displays verdict toast alerts. |

---

## Data Stores
*(No permanent data store is directly owned by `2.0`; transient state lives in React component state until `2.6` forwards finished scan artifacts to Process `8.0` for `D3`/`D4` storage.)*

---

## Explanation of Data Flows
1. Users can feed evidence into `2.1` via 4 tabs or pre-populated templates (`MOCK_SCAM_TEMPLATES` or a verified company template passed from `4.0`).
2. Images uploaded in `2.2` or snapped via `2.3` route to `2.4`, where `Tesseract.js` extracts text client-side and emits real-time progress (`0–100%`) back to the user (`E1`).
3. Recognized OCR text merges in `2.5` with pasted URLs and optional user context before `2.6` triggers forensic analysis (`3.0`) and scan persistence (`8.0`).

---

## How the Module Works
`Scan.jsx` provides a privacy-preserving ingestion front-end. Because OCR (`Tesseract.js` WASM) and camera frame capture (`canvas.toBlob`) run completely inside the browser, raw offer letters and screenshots never touch a backend file server prior to text extraction and scoring.
