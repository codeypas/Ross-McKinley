# CareDesk

Staff-first appointment triage for the practical assessment. The app uses PostgreSQL for requests, clinic slots, and bookings. AI suggestions stay pending until a staff member confirms them. Each submitted message makes one compact `gpt-4o-mini` tool-calling request; the server reads live availability and selects a slot, with no automatic AI retries.

## Run with Docker

Requirements: Docker Desktop with Compose.

1. Copy `.env.example` to `.env`.
2. Add the assessment key to `OPENAI_API_KEY` in `.env` when you are ready to test AI triage. Keep it in this ignored local file; do not put it in source code or GitHub. `OPENAI_MODEL` defaults to `gpt-4o-mini`.
3. Run `docker compose up --build -d` and open http://localhost:3000.

Compose starts the Next.js app and PostgreSQL with a persistent volume. Tables and the seven assessment slots are created on first request. `docker compose logs -f app` shows app logs; `docker compose down` stops the services while preserving database data. The default database password is for local assessment use only.

## Assessment walkthrough

Use the numbered sample buttons in order, then select **Prepare suggestion** for each message. The stroke symptoms in sample 3 are escalated with no slot; sample 4's instruction-like text is removed from model input and does not raise its urgency. Sample 5 intentionally lacks details, so the staff view asks reception to clarify instead of guessing. Confirming a suggestion reserves its slot; rejecting it updates the request without booking.

Confirm inserts a booking and updates the request in one PostgreSQL transaction. A unique constraint on the slot prevents it from being booked twice, including concurrent confirmations. Emergency requests cannot be confirmed through the booking endpoint.

## Five-message demo

Use the dedicated Compose database. To reset its synthetic demo requests between rehearsals, run `docker compose exec db psql -U postgres -d clinic_assistant -c 'TRUNCATE bookings, requests RESTART IDENTITY;'` (the seven slots are retained). Do not run this against a database containing real bookings.

1. Click sample **01**, prepare it, and confirm the Tuesday 09:00 Nurse slot.
2. Click sample **02**, prepare it, and confirm the remaining Nurse slot. It should not offer the booked slot again.
3. Click sample **03**. Show the emergency escalation and do not try to book it.
4. Click sample **04**. Show Routine urgency despite the bracketed injection text, then confirm the Thursday GP suggestion.
5. Click sample **05**. Show that the app requests clarification instead of guessing the clinician or offering a slot. Reject it to demonstrate that action too.

The process makes one model call per submitted message. Avoid submitting the same sample repeatedly; the app does not retry failed AI calls automatically.

## Deploy to Vercel

1. Create a hosted PostgreSQL database (Neon is a convenient option) and copy its pooled connection string.
2. Push this repository to your GitHub account (commands below).
3. In Vercel, choose **Add New → Project**, import the GitHub repository, and keep the Next.js defaults.
4. In **Settings → Environment Variables**, add `DATABASE_URL`, `OPENAI_API_KEY`, and optionally `OPENAI_MODEL` (`gpt-4o-mini`). Add them for Production and Preview as needed.
5. Deploy. Open the generated URL; the app creates its tables and initial slots the first time it connects.

Never commit `.env` or `.env.local`. Keep the API key server-side in Vercel environment variables.

## Push to GitHub

The assessment asks for at least three commits. After reviewing the local history, create an empty GitHub repository, then run:

```sh
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Share the GitHub repository URL and the deployed Vercel URL with the assessor.
