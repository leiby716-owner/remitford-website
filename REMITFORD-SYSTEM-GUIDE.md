# Remitford software — hosting, source, and safe backup

Last reviewed: December 25, 2026.

## Where the software lives
- Public site and original office frontend: GitHub repository `leiby716-owner/remitford-website`, default branch `main`.
- Live original office URL: https://remitford.com/office/original/
- Original office entry: `office/original/index.html`.
- Main office application: `office/original/original-app.js`.
- Authentication and Supabase transport: `office/original/cloud.js`.
- Gmail bill collection Apps Script source: `integrations/gmail-bills/Code.gs`.
- Backend: Supabase project `zitfopzligtwvzvljozb` (`remitford-office`). It holds shared records, access rules, documents, and Edge Functions.
- DNS/domain: `remitford.com` is managed separately from GitHub. Domain/DNS, Google account permissions, and Supabase secrets are **not** contained in the GitHub source download.

## How it works
1. Browser loads the static office files through the website.
2. Staff sign in through Supabase authentication. `cloud.js` mediates data calls using a public publishable key and staff session.
3. Records are stored in Supabase, not in the GitHub repository.
4. Dedicated billing Gmail `collectpeak3221@gmail.com` uses a separately authorized Google Apps Script scheduled trigger to send incoming message metadata to the `remitford-bill-intake` Edge Function. The backend stores items in `remitford_bill_imports` for review. This is **not** automatic invoice posting yet.
5. Google Voice is a separate account/integration and is not the billing Gmail inbox.

## Copy all website source code
Open https://github.com/leiby716-owner/remitford-website and choose **Code → Download ZIP**, or download https://github.com/leiby716-owner/remitford-website/archive/refs/heads/main.zip .
The ZIP contains source code from this repository. It does **not** contain Supabase customer data, private secrets, Google Apps Script trigger settings, or DNS settings.

## Back up data separately
Use the authorized Remitford **Settings → Download Backup** for the original application's supported record backup. Verify the file before relying on it. Documents stored in Supabase Storage and database tables outside the original application data require separate authorized exports. A website ZIP alone cannot restore the full online service.

## Cleanup status and cautions
- Removed duplicate legacy billing Gmail connection panel.
- Consolidated Backup & Import navigation into Settings.
- Old Gmail API/template compatibility functions remain in `cloud.js` and should be removed only after checking all callers and testing authenticated workflows.
- Main app JavaScript is large and includes successive compatibility wrappers; a full refactor must be incremental and regression-tested, not a blanket deletion.
- Do not delete Supabase tables, Edge Functions, staff policies, DNS records, credentials, or stored customer data just because a feature looks old.
- Never put service-role keys, private tokens, or passwords into a public repository or downloaded frontend.
- Automatic invoice creation, customer matching, and bill attachment handling are still incomplete.
