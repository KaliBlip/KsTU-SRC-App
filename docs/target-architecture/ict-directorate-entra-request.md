# Technical Request to KsTU ICT Directorate — Microsoft Entra ID (SSO) Setup

> **Purpose:** Technical attachment to accompany the **SRC President's official letter** to the Kumasi Technical University (KsTU) Directorate of ICT requesting Microsoft Entra ID (Azure AD) single sign-on integration for the new **KsTU SRC Mobile App**.

---

## 1. Summary of Request

The Students' Representative Council (SRC) is upgrading the official **KsTU SRC Mobile Application** (`com.kstu.src`, Android & iOS) to replace manual account registration and password management with **University-verified Microsoft 365 (`kstu.edu.gh`) Single Sign-On**.

This guarantees that **only verified, active KsTU students and staff** can access SRC announcements, campus navigation, scholarship applications, and welfare/insurance claim submissions—eliminating impersonation and separate password resets.

---

## 2. Security & Privacy Assurance for ICT

- **Zero access to student mail, files, or internal systems:** The app **only** requests basic OIDC identity verification (`openid`, `profile`, `email`, `User.Read`). It **cannot** read emails, OneDrive files, Teams chats, grades, or student portal data.
- **Strictly single-tenant (`kstu.edu.gh`):** Personal Microsoft accounts (`@outlook.com`, `@hotmail.com`) and external university/organization accounts are blocked at Microsoft's login screen.
- **No passwords stored by the SRC app:** Authentication and MFA remain 100% under KsTU ICT's existing Microsoft 365 security policies. When a student graduates or has their university account disabled, mobile access ends automatically.

---

## 3. Requested Azure / Microsoft Entra App Registration Settings

Please create **one App Registration** in the **`kstu.edu.gh` Entra ID tenant** with the following configuration:

| Field | Required Value |
|---|---|
| **Display Name** | `KsTU SRC Mobile App` |
| **Supported Account Types** | **Accounts in this organizational directory only (`kstu.edu.gh` — Single tenant)** |
| **Redirect URI Platform** | **Web** |
| **Redirect URI** | `https://api.src-kstu.com/auth/v1/callback` |
| **Delegated API Permissions** | `openid`, `profile`, `email`, `User.Read` *(basic sign-in & profile read only)* |
| **Tenant-Wide Admin Consent** | **Yes — please grant Admin Consent** for the 4 permissions above so students are not blocked by *"Need admin approval"* (`AADSTS90094`) |
| **Client Secret** | Generate 1 Client Secret (24-month validity recommended) |

---

## 4. Information Needed Back from ICT Directorate

To wire the integration, please provide the SRC Technical Team with:

1. **Directory (Tenant) ID** *(UUID)*
2. **Application (Client) ID** *(UUID)*
3. **Client Secret Value** *(transmitted securely to the technical lead)*
4. **Student Email / UPN Format Confirmation:** Please confirm all active student sign-in email domains/patterns inside the tenant (for example, `@kstu.edu.gh` vs. any student subdomain such as `@st.kstu.edu.gh`).
5. **Optional Testing Account (Recommended):** 1 temporary student test account inside the tenant (or permission for an executive's account) so the team can verify SSO end-to-end before campus rollout.

---

## 5. Technical Contact for ICT Follow-Up

- **Organization:** KsTU Students' Representative Council (SRC) Technical Team
- **Support / Technical Email:** `support@src-kstu.com`
- **Mobile App Bundle ID:** `com.kstu.src` (iOS & Android)
