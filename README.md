# Full-Time Recruitment Automation — MERN MVP

A MERN implementation of the supplied Recruitment & Outreach Automation blueprint.

## Stack
- Frontend: React + Vite
- Backend: Node.js + Express
- Database: MongoDB + Mongoose
- Browser automation: Playwright
- Email: Nodemailer / Gmail SMTP
- AI: Gemini primary, OpenRouter fallback
- Resume parsing: mammoth / pdf-parse
- Resume output: DOCX using docx package
- Analytics: React dashboard + MongoDB aggregation

## Features
1. Candidate management
2. Target-role configuration
3. Recruiter records
4. USA / bench / role filtering
5. LinkedIn session setup with a visible browser
6. LinkedIn content scraping MVP
7. Recruiter dashboard with filters
8. Test/live outreach approval
9. Gmail SMTP sending
10. Duplicate protection
11. JD keyword hooks
12. AI resume tailoring endpoint
13. Follow-up eligibility and threaded follow-up headers
14. Gmail IMAP reply synchronization
15. Analytics dashboard

## Requirements
- Node.js 18+
- MongoDB local or MongoDB Atlas
- Windows is recommended if using Microsoft Word for DOCX -> PDF conversion
- A Gmail account with an App Password for SMTP/IMAP
- LinkedIn account for the manual session setup
- Gemini/OpenRouter API key for AI customization

## Google Cloud OAuth 2.0 Setup Guide

Follow these steps to set up Google OAuth 2.0 for live Gmail integration:

1. **Open Google Cloud Console**: Go to [https://console.cloud.google.com/](https://console.cloud.google.com/).
2. **Create/Select Project**: Create a new project or select your existing project (e.g. `RecruitFlow-Enterprise`).
3. **Enable Gmail API**:
   - Navigate to **APIs & Services** > **Library**.
   - Search for **Gmail API** and click **Enable**.
4. **Configure OAuth Consent Screen**:
   - Go to **APIs & Services** > **OAuth consent screen**.
   - Select **User Type** (Internal or External).
   - Fill in App Name (`RecruitFlow`), User Support Email, and Developer Contact Email.
   - Add scopes:
     - `.../auth/gmail.send` (Send emails)
     - `.../auth/gmail.readonly` (Read/sync replies)
     - `.../auth/userinfo.email` (View connected email address)
   - Save and continue.
5. **Create OAuth 2.0 Credentials**:
   - Go to **APIs & Services** > **Credentials**.
   - Click **+ Create Credentials** > **OAuth client ID**.
   - Select Application type: **Web application**.
   - Name: `RecruitFlow Web Client`.
   - Add Authorized redirect URI:
     `http://localhost:5000/api/gmail/callback`
   - Click **Create**.
6. **Save Environment Credentials**:
   - Copy the generated **Client ID** and **Client Secret**.
   - Open `server/.env` and configure:
     ```env
     GOOGLE_CLIENT_ID=your_client_id.apps.googleusercontent.com
     GOOGLE_CLIENT_SECRET=your_client_secret
     GOOGLE_REDIRECT_URI=http://localhost:5000/api/gmail/callback
     ```

## Run

### Backend
```bash
cd server
npm install
copy .env.example .env
npm run dev
```

### Frontend
Open another terminal:
```bash
cd client
npm install
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

## Safe testing
Keep `TEST_MODE=true`. The dashboard requires an explicit confirmation before live sending.

## Notes
This is an MVP adaptation of the supplied technical document. LinkedIn UI selectors can change and should be maintained separately. Use the automation only in ways permitted by the relevant platform terms and applicable laws.

## New in this version

### Auth
- Set `JWT_SECRET` in `server/.env` (server refuses to boot without it).
- Create the first admin: `cd server && node src/scripts/create-admin.js "Your Name" you@example.com "StrongPass123"`
- Log in from the app's login screen with that email/password. Only admins can send LIVE emails; recruiters can still run test sends.

### Scheduler
- Set `ENABLE_SCHEDULER=true` in `server/.env` to auto-run reply sync and follow-ups on a cron schedule instead of manual button clicks. `LIVE_MODE=true` lets scheduled follow-ups actually send (default is safe/test mode).

### Hardened LinkedIn scraper
- Retries failed scrapes with backoff, isolates per-card failures, and falls back through alternate selectors in `server/src/config/selectors.json` if LinkedIn's markup changes. Check `GET /api/pipeline/scrape-logs` if scraping returns 0 results.

### Resume tailoring review flow
- New two-step flow: `POST /api/outreach/tailor-resume/preview` generates structured content + fabrication flags (years/amounts/names not in the original resume); `POST /api/outreach/tailor-resume/finalize` writes the DOCX after review. The dashboard's "Tailor" button now shows this review screen before generating a file. The old one-shot `/api/outreach/tailor-resume` endpoint still works for backward compatibility.

### New dependencies
Run `npm install` again in `/server` to pick up `jsonwebtoken`, `bcryptjs`, `express-rate-limit`, `helmet`, `node-cron`, and `multer@2`.
