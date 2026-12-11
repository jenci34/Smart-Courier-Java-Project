# JENX – Smart Courier Management System

Full-stack project: React/Vite frontend, Spring Boot REST API and MySQL.

## Requirements
- Java 17+, Maven 3.9+
- Node.js 20+
- MySQL 8+

## 1. Database
- Fresh install: run `database/jenx_schema.sql` in MySQL Workbench.
- Existing `jenx_courier` database: run `database/upgrade_existing.sql` once. See `database/README.md`.

## 2. Backend settings (set in your own terminal, never commit them)
```powershell
$env:JENX_DB_USERNAME="root"
$env:JENX_DB_PASSWORD="YOUR_MYSQL_PASSWORD"
$env:JENX_ADMIN_PASSWORD="A_STRONG_PASSWORD_YOU_CHOOSE"   # recommended
```
Optional: `JENX_DB_URL`, `JENX_ADMIN_EMAIL` (default `admin@jenx.local`), `JENX_PARTNER_SHARE` (default `0.70`).

**Admin account:** created on first start if it does not exist. If `JENX_ADMIN_PASSWORD` is not set, a random password is printed once to the backend console. The password is never stored in source code and is never shown on the login page.

## 3. Start the backend (Terminal 1)
```powershell
cd backend
mvn spring-boot:run
```
Check `http://localhost:8080/api/health`.

## 4. Start the frontend (Terminal 2)
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Do not open `index.html` directly.

## Homepage pictures and video
- Pictures: put your own images in `frontend/public/images/` as `truck.jpg`, `bike.jpg`, `parcel.jpg` and `delivery-person.jpg` (see the README in that folder). Missing files fall back to the online image, then to a drawn illustration.
- Video: `frontend/public/videos/jenx-intro.mp4` plays in the homepage video section. It is a computer-generated animation (not AI-generated). Replace the file with your own video of the same name.

## Features
**Customers:** registration and login; booking with sender/receiver details, material selection (Electronics, Glass, Plastic, Clothes, Documents, Food, Others), weight and dimensions, fragile flag, live 3D parcel and vehicle-bay planner with packing and handling guidance; estimate; tracking; separate photo upload (own shipments only); voice-assisted booking; "My dashboard" with own bookings; rule-based help chatbot (not an AI model); customer reviews with star rating, text and photo, editable by the author, one per delivered shipment; International Courier page with sample estimates clearly marked as needing JENX confirmation; video tutorial storyboards (labelled as storyboards, not videos).

**Delivery partners:** registration with vehicle details; profile editing (name, mobile, email, vehicle, service area, expected monthly earnings); upload of profile photo, identity proof and work-verification documents (images or PDF, up to 5 MB, stored privately); dashboard with assigned and completed deliveries, delivery history, total, paid and pending earnings, this-month progress against expected earnings, availability (Available, Ready to Work, Busy, Offline), and loading and handling guidance per parcel.

**Admin:** bookings monitor and status updates; manual partner assignment (only to partners who are approved and available); partner directory with profile details and documents; approve or reject verification with a reason; availability override; mark partner payouts as paid; analytics (revenue, status and material breakdowns, 7-day bookings, payouts, partner verification and availability counts).

## Verification workflow
1. A partner registers and uploads identity proof and work-verification documents. Status becomes `PENDING`.
2. Admin opens the partner under "Partner verification", reviews the documents and approves or rejects. Rejection requires a reason.
3. Only `APPROVED` partners can be assigned. Uploading new identity or work documents sends the partner back to `PENDING`.

## Payouts
When a partner marks a shipment `DELIVERED`, the partner payout is set to the booking amount multiplied by `JENX_PARTNER_SHARE` (default 70%). Admin marks it paid. This is a rules-based calculation and should be checked against your real commercial terms.

## Pricing and estimates
Delivery estimates and prices are rules-based, not a trained AI model. Chargeable weight uses the greater of actual weight and volumetric weight (L × W × H ÷ 5000). Fragile and glass parcels carry a surcharge.

## Security notes
- Passwords are stored as BCrypt hashes. Session tokens are stored in the database; add expiry, rotation, HTTPS and rate limiting before public deployment.
- Partner documents live in `backend/private-uploads/` and are only served through authenticated endpoints. Parcel and review photos are in `backend/uploads/` and are publicly readable by URL.
- Uploaded files are checked by their leading bytes and renamed on the server. Add malware scanning before public deployment.
- Change the admin password and do not commit `.env` files, real passwords or `private-uploads/`.

## Known limitations
- Email, SMS, WhatsApp and live GPS tracking are not configured.
- Homepage photos use your files in `public/images/` when present; otherwise online photos (internet needed), then drawn illustrations.
- Tutorials are storyboards until real videos are recorded.
- Tamil translation covers the original text only; newer text is English.
- Reviews require a delivered shipment, so the first review needs a delivered booking.
- Testing: the frontend was built and tested in a headless browser against a test stand-in for the API. The backend was checked for syntax only in the build environment, which had no Maven access. Run `mvn spring-boot:run` and the end-to-end flows (registration, booking, partner documents, admin approval and assignment, delivery, payout, review) on your machine before relying on them.


## Admin password reset (existing database)

The admin account is not recreated on every start. To intentionally reset an existing admin password:

1. Stop the backend.
2. Set `JENX_ADMIN_EMAIL` to the existing admin email (default `admin@jenx.local`).
3. Set `JENX_ADMIN_PASSWORD` to a new unique password of at least 12 characters.
4. Set `JENX_ADMIN_RESET=true`.
5. Start the backend once and confirm the log says the administrator password was reset.
6. Immediately set `JENX_ADMIN_RESET=false` or remove it before the next restart.

This updates only the configured ADMIN user's BCrypt password and clears that user's old session token. It does not delete user accounts, shipments, or other records. Never commit real passwords or `.env` files.

## Frontend API URL and production CORS

The frontend reads `VITE_API_BASE_URL` at build time. For local development it defaults to `http://localhost:8080`. For deployment, set it to the backend base URL, without `/api` (for example `https://your-api-host.example`). Configure backend `JENX_CORS_ALLOWED_ORIGINS` to the exact frontend origin (for example `https://your-site.example`). Separate multiple origins with commas.
