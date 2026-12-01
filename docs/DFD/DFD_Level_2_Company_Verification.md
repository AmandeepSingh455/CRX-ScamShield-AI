# DFD Level 2 – Company & MCA CIN Verification

## Diagram Metadata
- **Diagram Title:** Company & MCA CIN Verification (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `4.0`)
- **Diagram ID:** `DFD-2.4`
- **Balances With:** Process `4.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/utils/companyVerifier.js`, `src/data/companiesData.js`, `src/components/CompanyRegistryModal.jsx`, `src/pages/Dashboard.jsx`

---

## Purpose of the Diagram
Decomposes Process `4.0 (Company & MCA CIN Verification)` into its automated forensic CIN/company verification subprocesses called during document scans (`3.0`) and its interactive 1,000-company MCA directory modal & offer-letter template launcher used directly by the user (`E1`) on the Dashboard.

---

## Level 2 Company Verification Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    D6[("D6: MCA Corporate Registry\nCOMPANIES_DATABASE (1,000 Entities)")]:::store
    P3_EXT("Process 3.0\nHybrid AI & Heuristic Scam Detection"):::externalproc
    P2_EXT("Process 2.0\nMulti-Modal Ingestion & OCR"):::externalproc

    P4_1("4.1\nExtract & Validate\n21-Digit MCA CIN Format"):::process
    P4_2("4.2\nDetect Forged / Invalid\nCIN Citations"):::process
    P4_3("4.3\nMatch Claimed Company Names\n& Aliases in Registry"):::process
    P4_4("4.4\nCross-Verify CIN-to-Company\nConsistency"):::process
    P4_5("4.5\nSearch, Filter Registry Modal &\nGenerate Offer Template"):::process

    %% Automated Scan Verification Path
    P3_EXT -->|"Extracted Company Name & Cited CIN (Document Text)"| P4_1
    P3_EXT -->|"Document Text for Forged CIN Check"| P4_2
    P3_EXT -->|"Normalized Document Text"| P4_3

    P4_1 -->|"Valid Uppercase CIN List"| P4_4
    P4_2 -->|"fakeCinMatch Flag"| P4_4
    D6 -->|"Company Name, Aliases & CIN Records"| P4_3
    P4_3 -->|"matchedCompanies Array"| P4_4
    D6 -->|"Exact CIN Lookup Record"| P4_4
    P4_4 -->|"Company Match, Verified Entity, Fake CIN & Mismatch Flags"| P3_EXT

    %% Interactive Directory Modal Path
    E1 -->|"Company / CIN Search, Sector Filter, Copy CIN & Template Click"| P4_5
    D6 -->|"Full 1,000 Company Records & Sectors"| P4_5
    P4_5 -->|"MCA Company Registry & CIN Verification Results (Max 60 Shown)"| E1
    P4_5 -->|"Selected Corporate Offer Template (templateCompany)"| P2_EXT
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)** — Opens the `1,000+ Registered Companies` modal from `Dashboard.jsx`, filters by sector or searches by company name/CIN/domain/city/state/alias, copies CINs to clipboard, or clicks `Use Template` to pre-fill an authentic offer sample in `Scan.jsx`.

---

## Subprocesses (`4.1` – `4.5`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **4.1** | **Extract & Validate 21-Digit MCA CIN Format** | `extractCINs` & `isValidCINFormat` (`companyVerifier.js`): Matches `MCA_CIN_REGEX` (`[LUlu]\d{5}[A-Za-z]{2}\d{4}[A-Za-z]{3}\d{6}`). |
| **4.2** | **Detect Forged / Invalid CIN Citations** | `verifyDocumentCompanyAndCIN` (`companyVerifier.js` lines 75–85): Scans phrases near `cin`, `corporate identity no`, or `registration no` that contain 6–25 alphanumeric chars but fail 21-char `isValidCINFormat`, flagging `fakeCinMatch`. |
| **4.3** | **Match Claimed Company Names & Aliases in Registry** | `verifyDocumentCompanyAndCIN` (lines 88–105): Case-insensitively scans document text against `name` and `aliases` (>= 4 chars) across all 1,000 entries in `D6`. |
| **4.4** | **Cross-Verify CIN-to-Company Consistency** | `findCompanyByCIN` & `verifyDocumentCompanyAndCIN` (lines 108–136): Resolves valid CINs against `D6` (`verifiedCompany`) and sets `cinMismatch = true` if a claimed company in `matchedCompanies` does not match `verifiedCompany.cin`. |
| **4.5** | **Search, Filter Registry Modal & Generate Offer Template** | `CompanyRegistryModal.jsx` + `Dashboard.jsx` (`handleSelectCompany`): Computes sector list, filters `D6` live (rendering up to 60 cards), copies CIN (`navigator.clipboard.writeText`), and navigates to `/scan` with `state: { templateCompany }`. |

---

## Data Stores
- **D6: MCA Corporate Registry** (`src/data/companiesData.js` — `COMPANIES_DATABASE`, read-only static array of 1,000 registered Indian companies with `{ cin, name, sector, domain, city, state, status, aliases }`).

---

## Explanation of Data Flows
1. When Process `3.0` runs, document text branches concurrently through `4.1` (valid 21-char CIN extraction), `4.2` (malformed/fake CIN catch), and `4.3` (brand & alias matching against `D6`).
2. `4.4` checks whether a found valid CIN in `D6` actually matches the claimed company in `4.3`, returning `{ detectedCINs, fakeCinMatch, matchedCompanies, verifiedCompany, cinMismatch }` to `3.0`.
3. Independently, users browse `D6` in `4.5`, inspect official domains/CINs, or launch a pre-filled authentic test scan in `2.0`.

---

## How the Module Works
This verification module provides offline, deterministic corporate authentication using India's Ministry of Corporate Affairs (MCA) 21-character CIN structure (`L/U + 5-digit NIC + 2-letter State + 4-digit Year + 3-letter Class + 6-digit RegNo`). It catches both structurally fake CINs (e.g., `CIN-FAKE99999`) and stolen real CINs belonging to a different enterprise.
