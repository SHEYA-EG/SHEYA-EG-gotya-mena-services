# Gotya MENA services page

The page clients see after signing up, while they wait for their onboarding call. Live at:
- English: https://gotyamena.com/services/
- Arabic: https://gotyamena.com/services/ar/

The page shows:
- a big headline ("While you wait, see what more you can have")
- the client's name and a countdown to their call (only when their link carries them)
- the 27 Gotya MENA systems, each with a full sample setup
- 8 AI agents we can add
- a "My call list" the client builds with the + buttons
- what happens on the onboarding call

It is reached by link only. It is not in the site menu, and search engines are told not to index it (`<meta name="robots" content="noindex">`).

**Current version:** round 16, released 4 Dec 2026 as Vercel production deployment `dpl_RUeR1yR5FhKskiE5eVYpTeubdYfd` (project id `prj_1CliE1ywe8IpwaXByldiW68jytNR`). Change: the company name now reads "Gotya MENA" everywhere (footer on both services pages; 7 places on the home page, which is not in this repo). Previous: round 15b `dpl_CGnNTPnHhysU7XCZxgxd8QRyfwqu` (rollback target). See docs/RELEASES.md.

## Connecting it to the sign-up flow

The page needs one thing from the sign-up flow: a personalised link sent to the client once the onboarding call is booked.

```
https://gotyamena.com/services/?name={{contact.first_name}}&call={{appointment.start_time}}
https://gotyamena.com/services/ar/?name={{contact.first_name}}&call={{appointment.start_time}}
```

**Where to send it from.** Use the automation that runs when the onboarding call is booked: the confirmation SMS, email or WhatsApp, or a redirect after booking if your booking page supports one. Use the Arabic link for Arabic-speaking clients.

**Parameters:**

| Parameter | Effect | Rules |
|---|---|---|
| `name` | Shows "Welcome, {name}" / «أهلًا بك يا {name}» | Cleaned (control and direction characters removed), shown as text only, at most 40 characters. |
| `call` | Starts the countdown | Accepted: ISO 8601 with offset (best, e.g. `2026-12-03T14:00+02:00`); `2026-12-03T14:00` (visitor's local time); the text form `Wed, Nov 5, 2025 3:30 PM` (visitor's local time). A countdown shows for calls up to 120 days ahead. From the start time until 2 hours after, the page says "It's time for your onboarding call." Past or impossible times are ignored, and a past time in a link never replaces a coming call saved earlier. |
| `cid` | Optional: the contact id, for the "Send my list" feature below | Letters, digits, `_` and `-` only, at most 64 characters. |

**Encoding.** URL-encode the values: spaces, commas, and the `+` in an offset.

**Visitors without a link.** They see the page without the welcome strip.

**Storage.** Everything is kept in the visitor's browser only (`localStorage` keys `gx_call` and `gx_list`). Nothing is sent to a server. "Clear saved details" on the page removes the name, time and cid.

**Before sending links to clients, make one real test booking.** `{{appointment.start_time}}` carries no time zone, and SMS apps can break links that contain spaces. Check that the name and the countdown arrive correctly on a phone.

## "Send my list to our team" (built, switched off)

This button sends the client's call list to you. It stays hidden until an address is set.

1. **Choose the receiver**, for example a workflow with an Inbound Webhook trigger.
2. **Set the address.** It must start with `https://`. Either:
   - edit `<script type="application/json" id="gx-config">{"send_url": ""}</script>` in both HTML files, or
   - set `SEND_URL` in `source/build/services/build_services.py` and rebuild.
3. **Add `&cid={{contact.id}}` to the link** so the list can be matched to the contact.
4. **Allow browser requests.** The page sends `POST` with `Content-Type: application/json` from https://gotyamena.com, so the endpoint must answer the CORS preflight:
   - `Access-Control-Allow-Origin` must allow https://gotyamena.com
   - `Access-Control-Allow-Headers` must include `content-type`
5. **Body:**
   ```json
   {"list":[{"n":3,"name":"Lead Qualification"},{"n":"a1","name":"AI Social Posting Agent"}],
    "name":"Ahmed","call":"2026-12-03T12:00:00.000Z","contact_id":"abc123","lang":"en",
    "page":"https://gotyamena.com/services/"}
   ```
   `n` is a number (1–27) for systems and a string `"a1"`…`"a8"` for AI agents.
6. **Do one real test send.** On failure the page tells the client to use "Copy list" instead.

## What's in this repository

| Folder | Contents |
|---|---|
| `deploy/` | The three files that are live. Serve them at the site root so `/services/`, `/services/ar/` and `/assets/services.86ea0afcbd.js` resolve. They are static, with no server code. The pages load Google Fonts and this one script. Page links point to `/` (the home page) and to the other language. |
| `source/` | The build: text in `build/services/strings_*.json` (page), `systems_*.json` (the 27 systems and their samples) and `channels.json` (connections); style and behaviour in `services.css` and `services.js` (keep the JS ASCII-only); shared header and footer styles from `build/template.html`; logo paths in `logo/`. |
| `tests/` | The browser test suites used for every release (Playwright, axe-core, html-validate). |
| `docs/` | `SOURCES.md` (the HighLevel help articles behind every connection and AI-agent claim), `RELEASES.md`, and `reviews/` (the independent review reports for rounds 13 to 15b). |

**Building:**
- Run `npm run build`, or `cd source/build/services && python3 build_services.py`. It needs Python 3 and no packages, and writes to `source/site/`.
- The script's file name carries a hash of its content, so deploy all three files together.
- This source rebuilds the files in `deploy/` byte for byte.

**Arabic check:** `npm run check-ar` should report 0 errors and 0 warnings. It checks for no "!", no Arabic-Indic digits and no dialect words.

**Testing:**
1. Run `npm install` and `npx playwright install chromium`, or set `CHROME_PATH` to a Chrome binary.
2. Run `BASE_URL=https://gotyamena.com npm test`. The audit suite runs separately: `node tests/r15_audit.mjs deploy/services/index.html out-en https://gotyamena.com/services/`.
3. On 2 Dec 2026 the full set passed 457/457 against gotyamena.com.

## Open items
- **Onboarding-call steps:** the text in "What happens on the onboarding call" is a draft; confirm it matches the real call.
- **Native Arabic review:** not done yet.
- **"Send my list":** decide the receiver (see above).
- **Naming HighLevel:** the page does not name HighLevel (for example, the "AI Page & Website Builder" card is AI Studio). Decide whether product names should appear.
- **AI agent availability:** some AI agents are new or in early access (for example Managed Agents' Unified Workspace in Labs), and some bill per use (the workflow AI Agent action). Confirm per client account.
- **Minor review nits** (see `docs/reviews/round-15b.md`):
  - the list label repeats "AI"/«وكيل» before agent names that already start with it
  - mixed "summarise"/"summarized"
  - the h1 has no visible focus cue after "Clear saved details"
