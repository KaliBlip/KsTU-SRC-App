# Comprehensive Intellectual Property, Clean-Room & Contract Analysis Report
**Project:** KsTU SRC Platform (`com.kstu.src`)  
**Date:** November 24, 2026  
**Subject:** Legal & IP Assessment of Legacy Flutter/Laravel App, New React Native/Supabase Platform, Store Account Custodianship, and NextBrain's Proposed Collaborator Agreement  

> [!IMPORTANT]
> **Disclaimer:** This document consolidates technical, architectural, and general software intellectual property / data-protection analysis under Ghanaian law (**Copyright Act, 2005 — Act 690** and **Data Protection Act, 2012 — Act 843**) to assist internal decision-making and preparation for formal review by the **Kumasi Technical University (KsTU) Legal Counsel**.

---

## 1. Factual Background & Historical Context

1. **Origin of the Legacy App:**
   - A previous KsTU SRC administration sought software to manage student announcements, welfare claims, scholarships, and campus services.
   - Because external commercial quotes exceeded the SRC's budget, a three-member student developer team (**"NextBrain"**) proposed a Flutter (Dart) + Laravel (PHP) application.
   - Under the arrangement with the then-SRC administration:
     - **The KsTU SRC paid all deployment, hosting, and store subscription costs.**
     - **Each of the three NextBrain developers was awarded a Master's degree scholarship (~GHS 8,000 each, ~GHS 24,000 total)** as an honorarium/compensation for developing the platform.

2. **Apple App Store & Google Play Console Account Custodianship:**
   - At launch, the SRC lacked organizational credentials (e.g., D-U-N-S number / corporate credit card) to open institutional Apple and Google Play developer accounts.
   - The three NextBrain developers declined to use their personal identities, bank statements, or cards to register the store accounts.
   - At the direct request of the then-SRC President, an independent student developer (**the Account Custodian**) registered both the **Apple Developer Account** and **Google Play Console Account** using his personal legal identity and Visa card, funded by the SRC.
   - The Google Play developer display name was set to **KsTU SRC** (Apple does not permit changing the display name of an Individual developer account without converting to an Organization entity).
   - Every year since inception, **the KsTU SRC transfers the renewal funds** to the Account Custodian to maintain the subscriptions on behalf of the SRC.
   - Because Apple restricts individuals to a single personal Apple Developer Account, the Account Custodian's personal account has remained tied up hosting the SRC's app.

3. **Current Operational Impasse (After Three Administrations):**
   - Usage of the legacy app declined over three successive administrations.
   - The three NextBrain developers have since graduated and, due to external work and personal commitments, are largely unreachable and unable to deliver timely maintenance or updates.
   - The current **Nana-Ohene-led SRC Administration (2025/2026 – 2026/2027)** requested the Account Custodian and the **SRC IT Committee Chairman** to step in and modernize/update the platform.
   - In response, NextBrain claimed sole ownership over the entire platform, failed to produce any original executed IP agreement (**"Schedule A"**), withheld backend source code and infrastructure control, and presented a self-drafted 21-page contract titled *"Software Development, Source Code Protection, Intellectual Property, Confidentiality and Technical Assistance Agreement"*.

---

## 2. Clean-Room & Copyright Analysis of the New Platform (`src_kstu_rn`)

### 2.1 Source Code & Architecture (100% Independent Clean-Room Implementation)
- **Copyright law protects specific *expression* (literal source code), not general *ideas*, *functions*, or *institutional workflows*.**
- The legacy NextBrain system was built with **Flutter (Dart)** on the frontend and **Laravel (PHP)** on the backend.
- The new platform (`src_kstu_rn`) is a complete clean-room engineering effort written from scratch in **TypeScript**:
  - **Mobile App:** Expo / React Native (`apps/mobile`)
  - **Admin Portal:** Next.js App Router (`apps/admin`)
  - **Backend & Database:** Supabase PostgreSQL with Row-Level Security (RLS) + Deno Edge Functions (`supabase/`)
  - **Edge Infrastructure:** Cloudflare Workers & Cloudflare R2 (`workers/`)
- **Zero lines** of NextBrain's PHP/Laravel backend code (which was never provided) and **zero lines** of their Dart/Flutter source code are used in the new platform.

### 2.2 Database Schema, API Field Names & Institutional Rules
- Deriving domain requirements and field names (`faculty_id`, `dept_id`, `index_no`, `has_body_been_buried`, `is_parent_alive`, etc.) by inspecting how the legacy mobile client structured student forms is standard **interoperability and domain modeling**.
- Under established copyright principles (*merger doctrine* and *scènes à faire*), data fields dictated by real-world institutional procedures (such as the questions on a KsTU SRC welfare claim or scholarship application, or KsTU's academic hierarchy) are **functional elements and are not copyrightable**.

### 2.3 Fixtures, Seed Data & Visual Assets
- **Institutional Facts Belong to KsTU / Public Domain:** The names of KsTU faculties, departments, academic programmes, campus names (Main Campus, Adako Jachie), campus building names, and GPS coordinates are factual university data. NextBrain cannot assert copyright over KsTU's academic structure or building coordinates.
- **Official Branding:** The name **"KsTU SRC"**, the Kumasi Technical University crest, and the SRC logo belong to **KsTU / KsTU SRC**, not to NextBrain.
- **Visual Assets Cleanliness:** All legacy unused onboarding images (`onboarding-1.png`–`onboarding-5.png`) have been removed from `src_kstu_rn`. The new mobile app bundles only newly generated custom illustrations (`onboarding-notices.jpg`, `onboarding-resources.jpg`, `onboarding-map.jpg`) and official KsTU/SRC branding.

---

## 3. Clause-by-Clause Review of NextBrain's Proposed Contract

> [!CAUTION]
> **Critical Finding:** NextBrain's 21-page document ([CONTRACT AGREEMENT-COLLABORATORS-upd.pdf](file:///Users/kaliblip/Downloads/CONTRACT%20AGREEMENT-COLLABORATORS-upd.pdf)) is a **unilaterally drafted trap agreement**. It attempts to get the current SRC President and the two new developers to **retroactively sign away the SRC's institutional rights** and validate ownership and financial claims for which NextBrain cannot produce any prior executed contract ("Schedule A").

### Key Red Flags in the Proposed Contract

| Clause(s) | What the Clause Says | Legal & Institutional Risk |
| :--- | :--- | :--- |
| **Clauses 2.6, 5.4, 5.6(e), 19.7** | References *"established contractual privileges"*, *"previous agreements"*, and *"existing entitlements"* of NextBrain. | **Missing "Schedule A":** NextBrain has not produced any original signed contract granting them IP ownership after receiving ~GHS 24,000 in SRC scholarships and SRC-funded hosting. Signing this document legally manufactures those unverified rights for the first time. |
| **Clauses 3.1–3.7, 7.1–7.7, 8.4** | Demotes the two SRC-appointed developers to *"Temporary Technical Assistants"* who cannot implement any SRC request, merge code, or deploy updates without prior approval from NextBrain. | **Operational Paralysis:** NextBrain is already unreachable due to post-graduation commitments (acknowledged in Clause 2.3). Requiring unanimous written approval from all three graduated developers (Clause 7.3(b)–(c)) permanently paralyzes the SRC app. |
| **Clauses 4.1–4.2, 4.7–4.8, 18.5** | Mandates that the backend **must remain PHP/Laravel** and declares any migration or replacement of the backend a **"MATERIAL BREACH"** carrying financial liability (Clause 16.2(e)). | **Vendor Lock-In Trap:** NextBrain holds the private Laravel backend and refuses to share it. Forbidding a backend replacement locks the SRC into a black-box server controlled by external alumni. |
| **Clauses 5.5, 5.6(b)–(c), 15.5** | Bars the assistant developers from building a replacement app under the same or different branding and requires handing over all new work to NextBrain upon termination. | **Blocks Clean-Room Replacement:** As long as this contract is **unsigned**, you and the SRC are completely free to build and launch a clean-room replacement. Signing it would contractually prohibit you from doing so. |
| **Clause 6.3** | States that assistant developers shall not have access to *"App Store and Google Play Console ownership accounts."* | **Factually & Legally Absurd:** The Apple App Store and Google Play Console accounts are legally registered in **your personal name** (using your Visa card and identity) as custodian for the SRC. NextBrain has zero legal claim over your personal developer accounts. |
| **Clauses 10.1–10.7, 18.3** | Declares as a *"material condition"* that NextBrain retains ongoing entitlements to *"Maintenance and technical support budgets"*, *"Development and upgrade budgets"*, and *"Scholarship opportunities"*, and that any payment to assistant developers cannot reduce NextBrain's entitlements. | **Double Financial Burden on Student Dues:** Forces the SRC to continue funding/compensating graduated alumni who are no longer actively maintaining the app while separately bearing the cost of new developers. |
| **Clauses 5.7, 18.6–18.9, 19.6** | Binds current and future SRC administrations indefinitely beyond the 2026/2027 academic year. | **Perpetual Encumbrance:** Attempts to bind future student administrations to NextBrain's control in perpetuity. |

---

## 4. Data Protection Act, 2012 (Act 843) & Institutional Sovereignty

Under **Ghana's Data Protection Act, 2012 (Act 843)**:
1. **KsTU / KsTU SRC is the Data Controller:** Student personal data—including `@kstu.edu.gh` institutional emails, student index numbers, phone numbers, academic levels, and sensitive welfare/medical/bereavement claim attachments—is collected under the institutional authority of the KsTU SRC.
2. **Risk of Graduated Alumni Holding Unaudited Backend Servers:** Allowing three graduated alumni to retain exclusive root control over an undisclosed Laravel database containing sensitive student records, while refusing administrative handover to the SRC, exposes the SRC and the University to serious regulatory and data-privacy risk.
3. **Full SRC Ownership of the New Platform:** By retiring the legacy system and deploying the new clean-room platform (`src_kstu_rn`) where **the KsTU SRC holds 100% ownership of the source code, Supabase database, and Cloudflare infrastructure**, the SRC restores proper institutional data governance.

---

## 5. Answers to Key Strategic Questions

### Q1: Can you refuse to sign NextBrain's contract and ask for a formal account/app transfer instead?
- **Yes.** You have zero legal obligation to sign their contract. Refusing to sign keeps you free of every restrictive covenant in Sections 4, 5, 6, 7, 14, 15, and 16.

### Q2: Can the SRC discontinue the old NextBrain app (given NextBrain cannot provide Schedule A), build a new app from scratch, and keep you as store account custodian until the SRC sets up its own institutional accounts?
- **Yes, 100% permissible.**
  - An institution is never legally forced to use legacy software forever—especially when the original developers have already been compensated via Master's scholarships, are unavailable to maintain it, and cannot produce a contract ("Schedule A") proving exclusive ownership.
  - Because the Apple and Google Play accounts were created in your name at the SRC's request and funded by the SRC, you are the **custodian for the KsTU SRC**, not for NextBrain.
  - Once the SRC/University registers an official **Organization** Apple Developer Account (using the University's D-U-N-S number) and an official Google Play Console account, you can transfer the app (`com.kstu.src`) via **App Store Connect App Transfer** and **Google Play App Transfer**, freeing your personal Apple ID for your own projects.

### Q3: Will there be any legal issues if you and the IT Committee Chairman build the new system from scratch and grant 100% ownership (with no personal IP claim) to the KsTU SRC?
- **No legal issues**, provided:
  1. Neither you, the IT Committee Chairman, nor the SRC President signs NextBrain's collaborator agreement;
  2. The legacy Flutter/Laravel app is formally retired by the SRC;
  3. The new platform (`src_kstu_rn`) remains 100% clean-room (no NextBrain PHP/Dart code or proprietary artwork); and
  4. The transition is reviewed and endorsed by the **KsTU University Legal Counsel** and documented with a simple commissioning/ownership assignment letter between your team and the KsTU SRC.
