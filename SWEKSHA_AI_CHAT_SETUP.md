# SWEKSHA bilingual AI Chat Assistant

## What this change adds
- Hindi / English / Hinglish chat widget on the public website.
- OpenAI Responses API calls run only from a Supabase Edge Function.
- The model submits a lead only after the visitor explicitly agrees to follow-up.
- Enquiries use the existing \`public.enquiries\` table with \`enquiry_type = 'chat_assistant'\`; the current Customer Operations dashboard already lists that table.
- No email or WhatsApp message is sent automatically.

## Required Supabase setup (after PR review)
1. Deploy \`supabase/functions/sweksha-chat/index.ts\` as an Edge Function named \`sweksha-chat\` with JWT verification disabled for this public website endpoint. The function enforces an exact Origin allowlist and validates lead fields.
2. Add \`OPENAI_API_KEY\` in Supabase Dashboard → Edge Functions → Secrets. Never put this key in website code or Git.
3. Optionally add \`OPENAI_MODEL\`; default is \`gpt-6.2-astra\`.
4. Keep the existing \`public.enquiries\` RLS insert policy enabled. The function uses the publishable/anon key and does not bypass RLS.
5. Test on a preview/staging site, including a consented test enquiry, then verify it appears in Admin Dashboard → Service Enquiries.

## Cost and privacy
- OpenAI API usage is billed separately according to model and usage.
- Recent chat turns are sent to the OpenAI Responses API with \`store: false\`.
- No API secret is exposed to the browser.
- Contact details are saved only after explicit consent.
- No emails/WhatsApp messages are sent, and no production data is modified by this code alone.
