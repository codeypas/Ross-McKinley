# CareDesk

Staff-first appointment triage for the practical assessment. The app uses PostgreSQL for requests, clinic slots, and bookings. AI suggestions stay pending until a staff member confirms them.

## Run locally

Requirements: Node.js 20+ and a PostgreSQL database.

1. Create a database (for example `createdb clinic_assistant`) and copy `.env.example` to `.env.local`.
2. Set `DATABASE_URL` to the PostgreSQL connection string and `OPENAI_API_KEY` to the assessment key. `OPENAI_MODEL` defaults to `gpt-4o-mini`.
3. Run `npm install`, then `npm run dev` and open http://localhost:3000.

Tables and the seven assessment slots are created on the first request. Do not put a real patient key or database password in Git.

## Assessment walkthrough

Use the numbered sample buttons in order, then select **Prepare suggestion** for each message. The stroke symptoms in sample 3 are escalated with no slot; sample 4's instruction-like text is treated as patient content and does not raise its urgency. Confirm or reject the other suggestions from the dashboard. Sample 5 intentionally lacks details so the staff view shows the missing information without inventing it.

Confirm inserts a booking and updates the request in one PostgreSQL transaction. A unique constraint on the slot prevents it from being booked twice, including concurrent confirmations. Emergency requests cannot be confirmed through the booking endpoint.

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
