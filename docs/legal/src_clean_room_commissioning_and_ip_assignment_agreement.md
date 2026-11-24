# CLEAN-ROOM SOFTWARE COMMISSIONING, 100% INTELLECTUAL PROPERTY ASSIGNMENT, AND STORE ACCOUNT CUSTODIANSHIP AGREEMENT

**Project:** KsTU SRC Connect Digital Platform (`com.kstu.src` · `src-kstu.com` · `admin.src-kstu.com`)  
**Institution:** Kumasi Technical University Students' Representative Council (KsTU-SRC)  
**Administration:** Nana-Ohene-led SRC Administration (2025/2026 – 2026/2027 Academic Year)  
**Effective Date:** ______________________________

> **Note:** This draft template is prepared for review and endorsement by the **University Legal Counsel, Kumasi Technical University**, prior to formal execution.

---

## 1. PARTIES TO THIS AGREEMENT

This Agreement is entered into by and between:

### 1.1 THE INSTITUTIONAL OWNER ("THE SRC")
**Kumasi Technical University Students' Representative Council (KsTU-SRC)**, an official student governance body of Kumasi Technical University, Kumasi, Republic of Ghana, represented by:
- **Name:** Nana Adu Asare  
- **Official Position:** President, KsTU Students' Representative Council  
- **Administration:** Nana-Ohene-led SRC Administration (2025/2026 – 2026/2027)  

### 1.2 THE COMMISSIONED TECHNICAL TEAM & ACCOUNT CUSTODIAN ("THE DEVELOPERS")
1. **Technical Lead & App Store / Google Play Account Custodian:**  
   - **Full Name:** ____________________________________________________  
   - **Role:** Lead Systems Architect & Interim Store Account Custodian  
2. **SRC IT Committee Chairman:**  
   - **Full Name:** ____________________________________________________  
   - **Role:** Chairman, KsTU SRC Information Technology Committee  

---

## 2. BACKGROUND AND PURPOSE

2.1. The KsTU SRC previously utilized a legacy Flutter (Dart) and Laravel (PHP) mobile application developed three to four years ago by former student developers ("NextBrain"), who received Master's degree scholarship honoraria from the SRC while the SRC funded all hosting and developer account subscription costs.

2.2. Due to the graduation and unavailability of the legacy developers, the absence of any delivered backend source code or original intellectual property schedule ("Schedule A"), and the presentation of an unacceptable collaborator agreement that sought to restrict the SRC's institutional sovereignty and student data governance, the KsTU SRC has resolved to **formally retire and decommission the legacy Flutter/Laravel system**.

2.3. The SRC has commissioned the Developers to engineer a brand-new, clean-room digital platform from scratch—**KsTU SRC Connect**—under terms that guarantee **100% institutional ownership, administrative control, and data sovereignty for the KsTU SRC** across current and all future student administrations.

---

## 3. SCOPE OF THE NEW CLEAN-ROOM PLATFORM

3.1. The newly developed **KsTU SRC Connect** platform covered by this Agreement comprises:
1. **Student Mobile Application (`apps/mobile`):** Developed from scratch in TypeScript using Expo SDK 58 and React Native (`com.kstu.src`) for iOS and Android.
2. **Executive Admin Dashboard (`apps/admin`):** Developed from scratch in TypeScript using Next.js (`admin.src-kstu.com`) with 4-tier role-based access control (`admin`, `exec`, `faculty_exec`, `dept_exec`).
3. **Public Landing & Compliance Portal (`apps/web`):** Developed in Next.js (`src-kstu.com`) including Privacy Policy, Terms of Use, and Support pages.
4. **Database & Serverless Backend (`supabase/`):** PostgreSQL 17 database schema, Row-Level Security (RLS) policies, security triggers, immutable audit logs, and Deno Edge Functions (`student-direct-login`, `manage-exec-role`, `r2-presign-upload`, `r2-presign-download`, `send-announcement-push`).
5. **Edge & Storage Infrastructure (`workers/`):** Cloudflare Workers (`api-proxy`, `share-router`, `kstu-news-sync`, `tiktok-clips-sync`) and Cloudflare R2 storage buckets.

3.2. **Clean-Room Warranty:** The Developers warrant and confirm that the new platform has been engineered entirely from scratch in TypeScript, SQL, and Deno/Cloudflare runtimes, and incorporates **zero lines of source code** from the legacy PHP/Laravel backend or Dart/Flutter mobile repository, and zero proprietary visual artwork belonging to the legacy developers.

---

## 4. UNCONDITIONAL 100% INTELLECTUAL PROPERTY ASSIGNMENT TO THE KsTU SRC

4.1. **Total Institutional Ownership:** The Developers hereby irrevocably and unconditionally assign, transfer, and convey to the **Kumasi Technical University Students' Representative Council (KsTU-SRC)** **one hundred percent (100%) of all right, title, interest, copyright, and intellectual property rights** in and to the newly developed **KsTU SRC Connect** platform, including all source code, database schemas, migrations, Edge Functions, Cloudflare Workers, technical documentation, and UI designs.

4.2. **Waiver of Personal Ownership or Commercial Claims:** The Developers expressly waive any personal copyright ownership, royalty claims, or commercial holdback over the platform. The Developers confirm that they are delivering this system for the collective benefit of the students of Kumasi Technical University and the KsTU SRC.

4.3. **Perpetual Continuity Across Administrations:** All ownership rights, administrative credentials, source code repositories, Supabase projects, and Cloudflare accounts belong to the **KsTU SRC as an institution** and shall pass seamlessly to each successive elected SRC administration during official executive handover.

---

## 5. APPLE APP STORE & GOOGLE PLAY ACCOUNT CUSTODIANSHIP AND TRANSFER

5.1. **Acknowledgment of Historical Account Creation:** The parties record that the Apple Developer Program account and Google Play Console account currently hosting the official KsTU SRC mobile application (`com.kstu.src`) were created in the personal name and identity of the **Account Custodian** at the request of a former SRC President, with all initial registration fees and subsequent annual renewal subscriptions funded by the **KsTU SRC**.

5.2. **Fiduciary Custodianship for the SRC:** The Account Custodian confirms that the `com.kstu.src` application listings on the Apple App Store and Google Play Store are held **strictly in trust and custodianship for the KsTU SRC**, and not for any former or current developer personally.

5.3. **Undertaking to Transfer Upon Institutional Account Setup:**
1. The KsTU SRC (in coordination with the Kumasi Technical University IT Directorate and Legal Counsel) shall take steps to register an official **Organization** Apple Developer Account (using the University/SRC D-U-N-S Number) and an official institutional Google Play Console account.
2. While the institutional accounts are being established, the Account Custodian shall continue to serve as interim custodian to publish and maintain the new **KsTU SRC Connect** releases on behalf of the SRC, with the SRC continuing to cover the official store subscription renewal fees.
3. Immediately upon the activation of the SRC's official institutional Apple Developer and Google Play Console accounts, the Account Custodian shall execute an official **App Store Connect App Transfer** and **Google Play Console App Transfer** of `com.kstu.src` into the SRC's institutional accounts at no transfer fee, thereby freeing the Account Custodian's personal Apple ID and Google account.

---

## 6. STUDENT DATA PROTECTION & GOVERNANCE (ACT 843)

6.1. In accordance with **Ghana's Data Protection Act, 2012 (Act 843)**, **Kumasi Technical University / KsTU SRC** is the sole **Data Controller** of all student personal data processed through the platform (`@kstu.edu.gh` emails, index numbers, academic hierarchy assignments, scholarship applications, and welfare claim records).

6.2. All production database environments, encryption keys (`STUDENT_AUTH_PEPPER`), Cloudflare R2 buckets, and Superadmin (`admin`) credentials shall remain under the institutional oversight of the KsTU SRC and authorized University oversight officers.

---

## 7. GOVERNING LAW

7.1. This Agreement shall be governed by and construed in accordance with the laws of the **Republic of Ghana** and the statutes and regulations of **Kumasi Technical University**.

---

## 8. EXECUTION AND SIGNATURES

### A. FOR AND ON BEHALF OF THE KUMASI TECHNICAL UNIVERSITY STUDENTS' REPRESENTATIVE COUNCIL (KsTU-SRC)

- **Full Name:** Nana Adu Asare  
- **Position:** President, KsTU Students' Representative Council (2025/2026 – 2026/2027)  
- **Signature:** ____________________________________________________  
- **Date:** _________________________________________________________  
- **Official SRC Stamp:**  

---

### B. THE COMMISSIONED TECHNICAL TEAM & ACCOUNT CUSTODIAN

**1. Technical Lead & Interim Store Account Custodian**  
- **Full Name:** ____________________________________________________  
- **Signature:** ____________________________________________________  
- **Date:** _________________________________________________________  

**2. Chairman, KsTU SRC IT Committee**  
- **Full Name:** ____________________________________________________  
- **Signature:** ____________________________________________________  
- **Date:** _________________________________________________________  

---

### C. ENDORSED / WITNESSED BY (UNIVERSITY OVERSIGHT / LEGAL COUNSEL)

- **Full Name:** ____________________________________________________  
- **Official Position:** ______________________________________________  
- **Signature:** ____________________________________________________  
- **Date:** _________________________________________________________  
