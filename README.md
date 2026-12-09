# ITM NSS Unit — Blood Demand, Verification & Community Portal

React + Firebase (Authentication, Cloud Firestore) portal for **ITM NSS Unit** featuring a public community homepage, three-tier role hierarchy (`user`, `admin` with Super Admin approval gate, and `super_admin`), blood demand duplicate detection, side-by-side manual & database matching verification, daily issued certificate tracking, and a live Donor Gallery ("Our Blood Heroes").

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Configure `.env` (already created from `.env.example`):
   - Fill in your Firebase Web App credentials (`VITE_FIREBASE_*`).
   - Set `VITE_SUPER_ADMIN_EMAIL` to the email address of your initial Super Admin.

3. Paste [firestore.rules](firestore.rules) in Firebase Console → **Firestore Database → Rules → Publish**. (Firebase Storage / Blaze billing is **not** required: demand letter images and donor gallery photos are automatically compressed in-browser and stored directly in Firestore on the 100% free Spark plan; PDFs up to 580 KB are also supported directly.)

4. **Designating the Initial Super Admin**:
   - **Option A (Automatic via `.env`)**: Set `VITE_SUPER_ADMIN_EMAIL=your-superadmin@itm.edu.in` in `.env`, restart Vite, and sign up with that email at `/admin/signup`. It will automatically be created with `role: "super_admin"` and `approvalStatus: "approved"`.
   - **Option B (Manual in Firestore)**: Sign up normally, then in Firebase Console → Firestore Database → `users/{uid}`, set `role` to `"super_admin"` and `approvalStatus` to `"approved"`.

5. Start the development server (on Windows PowerShell, use `npm.cmd run dev` if script execution policy blocks `npm.ps1`):
   ```bash
   npm.cmd run dev
   ```

## Routes

- `/` — Public ITM NSS Unit Home Page (Hero, 6+ Camps / 700+ Lives Helped / 100% Verified stats, "Our Blood Heroes" Donor Wall, Helpline)
- `/user/login`, `/user/signup`, `/user/dashboard` — Blood Requester portal
- `/admin/login`, `/admin/signup`, `/admin/pending`, `/admin/dashboard` — NSS Admin portal (gated by `approvalStatus === "approved"`)
- `/super-admin/login`, `/super-admin/dashboard` — Super Admin approval queue & full operations console
