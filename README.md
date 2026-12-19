# AI Interview Platform (Complete)

Full platform: student login, CV upload, **subject selection**, **Text / Voice / Video AI interviews**, feedback reports, history, dashboards and the admin backend.

## New in this version
- CV upload on the interview setup page (PDF / DOCX / TXT) – the CV is really read now (PDF needs a Gemini key)
- Subject picker (suggested from the CV, 20+ subjects, or type your own) – the AI asks questions on that subject
- Voice and Video modes now receive the CV + subject (before, only Text did)
- Gemini model is configurable (`GEMINI_MODEL`); old `gemini-1.5-flash` was retired
- Fixed admin API port fallback (8000 → 5000); added missing `.env.example` files

## What you need
- Node.js 20+ (`node -v`)
- MongoDB (local, or free MongoDB Atlas) – for the admin backend / candidates
- Free Gemini API key: https://aistudio.google.com/apikey
- Chrome or Edge (voice + video), internet connection

## Run – Terminal 1 (main app)
```bash
npm install
# open .env.local and set GEMINI_API_KEY=your_key
npm run dev          # http://localhost:3000
```

## Run – Terminal 2 (admin backend)
```bash
cd admin-backend
npm install
# open admin-backend/.env and check MONGODB_URI / JWT_SECRET
npm run seed         # creates default interview types (once)
npm run dev          # http://localhost:5000
```

`.env.local` and `.env` start with a dot, so they may be hidden (Windows: enable "Hidden items"). If missing, copy the matching `.env.example`.

## Student flow
Home → sign up / login → Candidate dashboard → Interview setup:
1. Upload CV  2. Choose subject  3. Pick round (Technical / HR / Managerial)  4. Pick Text / Voice / Video  → interview → feedback.

Admin: http://localhost:3000/admin/login (default `admin` / `admin123!@#` – change it in `admin-backend/.env`).

## Where things are
- Setup page (CV + subject + mode): `app/interview/setup/page.tsx`
- Subject list: `lib/subjects.ts`
- CV reading: `app/api/parse-cv/route.ts`, `lib/cv-parser.ts`
- AI interviewer: `app/api/chat/route.ts` · Scoring: `app/api/evaluate/route.ts`
- Original design notes: `DESIGN_DOC.md`
