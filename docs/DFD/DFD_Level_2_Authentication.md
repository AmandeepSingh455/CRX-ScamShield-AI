# DFD Level 2 – Authentication & Session Management

## Diagram Metadata
- **Diagram Title:** User Authentication & Session Management (Level 2)
- **Diagram Level:** Level 2 (Decomposition of Process `1.0`)
- **Diagram ID:** `DFD-2.1`
- **Balances With:** Process `1.0` in `DFD_Level_1_System.md`
- **Source Files Verified:** `src/utils/auth.js`, `src/pages/Login.jsx`, `src/pages/Signup.jsx`, `src/context/AppContext.jsx`, `src/App.jsx`

---

## Purpose of the Diagram
Decomposes Process `1.0 (User Authentication & Session Management)` into its client-side registration, salted SHA-256 credential authentication, legacy password migration, JWT-structured token verification, route guarding (`ProtectedRoute` / `PublicRoute`), cross-tab/BFcache synchronization, and logout revocation subprocesses.

---

## Level 2 Authentication Diagram (Mermaid)

```mermaid
flowchart TB
    classDef entity fill:#eff6ff,stroke:#2563eb,stroke-width:2px,color:#0f172a
    classDef process fill:#ecfdf5,stroke:#059669,stroke-width:2px,color:#0f172a
    classDef store fill:#fefce8,stroke:#ca8a04,stroke-width:2px,color:#0f172a
    classDef externalproc fill:#f1f5f9,stroke:#64748b,stroke-width:1.5px,stroke-dasharray: 4 4,color:#334155

    %% External Entity & Data Stores
    E1["E1: User\n(Job Seeker / Citizen)"]:::entity
    D1[("D1: Registered Users Store\nlocalStorage['scamshield_registered_users']")]:::store
    D2[("D2: Auth Session & Token Store\nlocalStorage / sessionStorage")]:::store
    P8_EXT("Process 8.0\nScan History & State Persistence"):::externalproc

    %% Level 2 Subprocesses (1.1 - 1.5)
    P1_1("1.1\nValidate Input &\nRegister User"):::process
    P1_2("1.2\nAuthenticate Credentials &\nMint Session Token"):::process
    P1_3("1.3\nLoad & Verify\nJWT-Like Token"):::process
    P1_4("1.4\nEnforce Route Guard &\nCross-Tab / BFcache Sync"):::process
    P1_5("1.5\nLogout & Revoke\nActive Session"):::process

    %% 1.1 Registration Flow
    E1 -->|"Signup Credentials (Name, Email, Password, Confirm)"| P1_1
    D1 -->|"Existing Registered User Records"| P1_1
    P1_1 -->|"New Salted User Record (id, name, email, salt, passwordHash)"| D1
    P1_1 -->|"Signup Validation / Success Status & Login Redirect"| E1

    %% 1.2 Login & Legacy Migration Flow
    E1 -->|"Login Credentials (Email, Password, Remember Flag)"| P1_2
    D1 -->|"Stored User Record (salt + passwordHash or Legacy Plaintext)"| P1_2
    P1_2 -->|"Upgraded Salted SHA-256 Record (if Legacy Match)"| D1
    P1_2 -->|"Signed JWT-Like Token (7d/24h exp) & Safe User Profile"| D2
    P1_2 -->|"Auth Session Status & Error Feedback"| E1

    %% 1.3 Token Verification Flow
    D2 -->|"Stored Auth Token & User JSON"| P1_3
    P1_3 -->|"Clear Expired / Malformed Token Command"| D2
    P1_3 -->|"Session Validity State (user, token, isAuthenticated)"| P1_4
    P1_3 -->|"Authenticated User Email Key"| P8_EXT

    %% 1.4 Route Guarding & Sync Flow
    E1 -->|"Route Navigation / Browser Back-Forward (pageshow)"| P1_4
    P1_4 -->|"Route Access Grant or /login / /dashboard Redirect"| E1

    %% 1.5 Logout Flow
    E1 -->|"Logout Action Request"| P1_5
    P1_5 -->|"Remove Token & User Keys (local & session)"| D2
    P1_5 -->|"Session Cleared & Redirect to /login"| E1
    P1_5 -->|"Clear In-Memory Active Scan Context"| P8_EXT
```

---

## External Entities
- **E1: User (Job Seeker / Citizen)** — Provides registration fields (`name`, `email`, `password`, `confirmPassword`), login credentials (`email`, `password`, `remember`), navigation events, and logout requests; receives validation messages, session tokens, and route access.

---

## Subprocesses (`1.1` – `1.5`)
| Subprocess ID | Name | Implementation Basis |
| :--- | :--- | :--- |
| **1.1** | **Validate Input & Register User** | `Signup.jsx` + `AppContext.signup` + `auth.registerUser`: Validates non-empty fields, password confirmation, minimum 6-char length, email format, uniqueness in `D1`, generates 16-byte `crypto.getRandomValues` salt + Web Crypto `SHA-256` hash, persists user in `D1`. |
| **1.2** | **Authenticate Credentials & Mint Session Token** | `Login.jsx` + `AppContext.login` + `auth.authenticateUser`: Looks up user by lowercase email in `D1`, hashes `${salt}:${password}` with SHA-256 (or migrates legacy plaintext password automatically), creates a 3-segment Base64URL JWT-structured token (`exp`: 7 days if `remember`, else 24h; random 256-bit signature), writes to `D2`. |
| **1.3** | **Load & Verify JWT-Like Token** | `auth.loadAuthSession` & `auth.verifyToken`: Reads `sessionStorage` first then `localStorage` (`D2`), verifies 3-part format, parses payload JSON, checks `exp` against current epoch seconds, revokes expired/corrupted tokens, emits `user` email key to `8.0`. |
| **1.4** | **Enforce Route Guard & Cross-Tab / BFcache Sync** | `App.jsx` (`ProtectedRoute`, `PublicRoute`) + `AppContext.jsx` `storage` & `pageshow` listeners + per-page `useEffect` user guards: Prevents unauthenticated access (including browser Back-Forward cache restoration via `window.location.replace('/login')`) and redirects logged-in users away from `/login` and `/signup`. |
| **1.5** | **Logout & Revoke Active Session** | `AppContext.logout` + `auth.clearAuthSession`: Deletes `scamshield_auth_token` and `scamshield_user` from both `localStorage` and `sessionStorage` (`D2`), clears `activeScan`, closes drawers, and navigates to `/login`. |

---

## Data Stores
- **D1: Registered Users Store** (`localStorage["scamshield_registered_users"]`)
- **D2: Auth Session & Token Store** (`localStorage` when `remember === true`, or `sessionStorage` when `remember === false`, keys `scamshield_auth_token` and `scamshield_user`)

---

## Explanation of Data Flows
1. **Signup Flow:** User inputs pass validation in `1.1`, which checks `D1` for duplicate emails, computes a salted SHA-256 hash using Web Crypto (`crypto.subtle.digest`), writes the record to `D1`, and redirects to `/login`.
2. **Login Flow:** `1.2` queries `D1`, compares hashed credentials, transparently upgrades any legacy unhashed account in `D1`, generates a Base64URL token, and stores it in `D2` (`localStorage` or `sessionStorage` depending on `remember`).
3. **Session Verification & Route Access:** `1.3` validates tokens in `D2` on startup and cross-tab `storage`/`pageshow` events, passing valid `isAuthenticated` state to `1.4` and the user email scope to `8.0`.
4. **Logout:** `1.5` removes all keys in `D2` and resets active scan/drawer state in `8.0`.

---

## How the Module Works
Authentication in `CRX ScamShield AI` is implemented completely client-side in `src/utils/auth.js` without backend calls. Passwords are protected via per-user random salts and Web Crypto SHA-256 digests before storage in `localStorage`. Sessions use structured JWT-format tokens with explicit expiration timestamps and BFcache back-button protection so logging out cannot be bypassed with browser history navigation.
