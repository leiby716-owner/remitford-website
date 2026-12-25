# Google Voice notification sync (regular Gmail, no extension)

This Google Apps Script runs in the Google account that owns Google Voice. It does not connect Gmail to ChatGPT.

## Status
The Google Apps Script source is committed, but **the Remitford receiving endpoint is not yet deployed**. Do not enable the trigger until a protected endpoint and its token are configured. The existing Remitford office and customer records are unchanged.

## Setup
1. Sign in to https://script.google.com/ using the Gmail account linked to Google Voice and create a project.
2. Paste `Code.gs` into the editor.
3. Under Project Settings → Script Properties, set `REMITFORD_WEBHOOK_URL` and `REMITFORD_WEBHOOK_TOKEN` from the Remitford backend setup. Never put the token in public GitHub or the website HTML.
4. Run `remitfordInstallVoiceSync` and approve Google permissions. The script installs a five-minute trigger.
5. Confirm that a Google Voice email notification arrived and that the receiving endpoint accepted and de-duplicated it before relying on the sync.

## Limitations
Google Voice personal accounts have no supported full SMS/call-history API. This script imports only notifications that Google Voice sends to Gmail. It does not read or send Google Voice SMS directly, retrieve complete outgoing conversations, or guarantee all calls. The Gmail search sender should be verified against an actual notification and adjusted if necessary. The first run looks back seven days (up to 100 threads per run). Backend must authenticate the webhook, reject duplicates by Gmail message ID, safely parse phone numbers, and match them to authorized customer records.
