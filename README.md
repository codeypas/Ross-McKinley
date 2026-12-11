# CareDesk

Staff-first appointment triage for the practical assessment. The app uses PostgreSQL for requests, clinic slots, and bookings. AI suggestions stay pending until a staff member confirms them. Each submitted message makes one compact `gpt-4o-mini` tool-calling request; the server reads live availability and selects a slot, with no automatic AI retries.

## Run locally

Requirements: Node.js 20+ and a PostgreSQL database.

1. Create a database (for example `createdb clinic_assistant`) and copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to the PostgreSQL connection string and `OPENAI_API_KEY` to the assessment key. Keep the key in `.env.local` or Vercel's environment settings; never paste it into source code, GitHub, or chat. `OPENAI_MODEL` defaults to `gpt-4o-mini`.
3. Run `npm install`, then `npm run dev` and open http://localhost:3000.

Tables and the seven assessment slots are created on the first request. Do not put a real patient key or database password in Git.

## Assessment walkthrough

Use the numbered sample buttons in order, then select **Prepare suggestion** for each message. The stroke symptoms in sample 3 are escalated with no slot; sample 4's instruction-like text is removed from model input and does not raise its urgency. Sample 5 intentionally lacks details, so the staff view asks reception to clarify instead of guessing. Confirming a suggestion reserves its slot; rejecting it updates the request without booking.

Confirm inserts a booking and updates the request in one PostgreSQL transaction. A unique constraint on the slot prevents it from being booked twice, including concurrent confirmations. Emergency requests cannot be confirmed through the booking endpoint.

## Five-message demo

Use a dedicated assessment database. To reset its synthetic demo requests between rehearsals, run `TRUNCATE bookings, requests RESTART IDENTITY;` in that database (the seven slots are retained). Do not run this against a database containing real bookings.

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

Never commit `.env.local`. Keep the API key server-side in Vercel environment variables.

## Push to GitHub

The assessment asks for at least three commits. After reviewing the local history, create an empty GitHub repository, then run:

```sh
git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPOSITORY.git
git push -u origin main
```

Share the GitHub repository URL and the deployed Vercel URL with the assessor.
