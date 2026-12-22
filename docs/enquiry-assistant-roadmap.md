# SWEKSHA Customer Enquiry Assistant
## Phase 1: Guided enquiries
Prioritize CVD/MPCVD machine service, inspection, repair and maintenance, plant setup, installation, spare parts, machine buy/sell and diamond trading. Offer Hindi and English; ask only relevant questions. Collect name, company, city, contact and requirement with consent. Review before submitting. Reuse existing enquiries and WhatsApp flow after verifying schema and current form integration. Show clear success/failure; never claim a lead was saved before confirmation.
## Phase 2: Admin workflow
Show assistant-origin enquiries in the existing dashboard, with status and follow-up. Avoid duplicate submissions. Keep existing site and enquiry forms intact.
## Phase 3: AI answers
Verify existing assistant implementation first. Add approved service FAQ and a human handoff. If model-backed answers are needed, use a server-side endpoint, never expose API keys in the browser. Limit responses to approved business information; do not promise prices, availability or technical fixes. Explain data use and avoid unnecessary personal data.
## Phase 4: Measurement and release
Test mobile and desktop, Hindi/English, consent, database failure, WhatsApp handoff and admin visibility. Track assistant opens, completed enquiries and source without recording chat text in analytics. Separate staff testing from customer traffic. Review changes before production deployment.
## Release verification
The guided bilingual assistant is merged into main. Its production deployment must be verified from the GitHub Pages deployment workflow before being described as live.
