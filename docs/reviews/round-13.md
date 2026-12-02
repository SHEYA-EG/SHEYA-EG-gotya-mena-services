# Round-13 independent review: Gotya MENA /services preview

(Saved by the implementer from the reviewer's hand-back, 1 Dec 2026. The reviewer could not write files. Text unchanged except for formatting. Evidence files are in this folder; the reviewer's scripts are in scripts/ and screenshots in shots/.)

**Verdict: PASS.** No blockers and no should-fix items. All five round-12 should-fix items are fixed in the deployed bytes, and there are no regressions. 8 new nits and 5 carried-over nits.

## What was reviewed (live bytes)
- Fetched at 17:02:17Z (live/fetch_time.txt) and again at 17:24:24Z (recheck_end.txt), with identical bytes.
- Hashes match the brief: /services/ 544f2b41751f2fee4cbdea50a61212e048005edf; /services/ar/ 65be1b74d8684286dc0b4328ada78d0af881a5b2; /assets/services.642d6ea7b6.js 642d6ea7b66ae175eba885689a50642fcc48b41b (live/sha1.txt).
- Vercel (read-only): gotya-services-preview.vercel.app → dpl_3rDsX61apevUdRNbd8na47ygFe1F, READY, target production, created 2026-12-01T16:57:55Z. Aliases: gotya-services-preview.vercel.app and gotya-services-preview-sheya2.vercel.app (vercel_deployment.txt).
- Production unchanged: gotyamena.com/ sha1 f792deed4aa21fd30265cc66ded9690f0a27746e. /services/, /services/ar/ and /services/index.html all return 404. The home page has no link to /services (noindex_production.log, recheck_end.txt).

## Blockers
None.

## Should-fix
None.

## Round-12 should-fix items: all fixed
- **S1 #23 name: fixed.**
  - Panel EN: "Sutoor Accounting, Business Bay, Dubai. A new client signs on, by email."; AR «سطور للمحاسبة، الخليج التجاري، دبي.» (functional.log).
  - Reviewer's 14 searches (WebSearch, Tavily, Parallel; EN and AR; UAE and GCC; spellings Sutoor, Sotoor, Sutur, Sotour, Sutour, سطور) found no accounting, bookkeeping, audit or tax business. Firecrawl refused: out of credits.
  - The same word appears only in other sectors:
    - Lattafa "Sutoor", and Rasasi and Al Shaya "Sotoor" (perfumes)
    - «شركة سطور للنشر» (publishing, Jeddah)
    - A Gaza student initiative
    - "Sutur LLC", a one-person LinkedIn consulting page with no country or website. Closest match: different spelling and nothing in the UAE.
  - Evidence: names_websearch_reviewer.txt. #23 is the only business name that changed (diff_r12_r13_text.txt).
- **S2 first view: fixed** (no link data, 800 px tall).
  - First-box bottom (px):

    | Width | 320 | 360 | 390 | 768 | 1440 |
    |---|---|---|---|---|---|
    | EN | 711 | 684 | 657 | 694 | 693 |
    | AR | 767 | 697 | 697 | 795 | 770 |

    In round 12 the same boxes ended at 931–1066 px.
  - 27 boxes, 3 per row, no overflow; `<main>` starts with #systems.
  - The welcome strip is one slim line from 390 px up (42 px EN / 45 px AR) and two lines at 320 px (69/72 px).
  - The w_lede and w_lede_call strings were removed.
  - Evidence: layout.log.
- **S3 "it's time": fixed.** At 1, 10 and 119 minutes past, only "It's time for your onboarding call." / «حان موعد مكالمة الإعداد.» shows: no label, no chips, no "Until then". At 2 h 05 min past, no countdown block and no call-time line. Evidence: welcome.log, shots/itstime_*_390.png.
- **S4 hover contrast: fixed.**
  - Light: white on rgb(0,92,153), 7.02:1 computed, 7.10:1 from pixels. Dark: 13.56:1. "My call list" button: 12.44:1.
  - All 48 links in EN and AR, at 1440 and in the 390 menu, are at or above 4.5:1.
  - Evidence: hover_contrast.log, hover_pixels.log, shots/hover_clips/.
- **S5 copy: fixed.** "What happens on the onboarding call", "talk about with us", "…before setup" / «قبل الإعداد» (diff_r12_r13_text.txt).

## Round-13 nit claims, each checked
| Claim | Result | Evidence |
|---|---|---|
| Impossible dates refused | Pass (2027-02-30, 2026-02-29, 2026-12-32, month 13, 24:00, 23:60, +25:00, "Feb 30", "Nov 31", "13:30 PM", "0:30 AM", "Dez"; a bad link date does not wipe a valid saved call) | welcome.log |
| `$&`, `` $` ``, `$'`, `$$` and direction-override characters in names | Pass (shown literally; U+202E, U+2066/2069 and U+200F removed; `<img onerror>` shown as text) | welcome.log |
| Long names wrap | Pass at 320 px, EN and AR | welcome.log, shots/longname_en_320.png |
| Clear saved details | Pass (storage null, query string removed, focus on the summary, survives a reload) | welcome.log |
| More than 120 days refused | Pass (message shown, focus on the input; past times refused too) | welcome.log |
| Unit words | EN pass; AR correct 1–99 (see N3) | units.log |
| Marker in the link description | Pass ("✓ On your call list"; see N4) | calllist.log |
| #call-list labelled "My call list" | Pass | calllist.log |
| Focus after a remove in a panel opened from the list | Pass | calllist.log, focus_debug.log |
| List links hidden without JS | Pass | calllist.log |
| Copy-failure text | Pass | calllist.log |
| "deposits" removed | Pass (0) | misc_checks.log |
| `.s-cta` CSS removed | Pass (0; round 12 had 4) | misc_checks.log |

## Other checks (no regressions)
- **Owner request 1:** all 27 boxes in EN and AR open a full panel with a sample chat and result. Previous is disabled on 01 and Next on 27. `/#sys-8` deep link works. No console errors (functional.log).
- **Owner request 2:** sample data is unchanged apart from #23, and `<main>` starts with the systems section.
- **Filter and search:** filter counts are 9/7/11/27. WhatsApp/«واتساب» gives 17 results, messenger/«ماسنجر» gives 8, and a nonsense word shows the empty message.
- **Owner requests 3/4:** no Gotya booking button and no "free consultation" text. Every match for "book", "free", «مجاني» or «احجز» is inside a made-up customer's sample message (no_booking_grep.txt).
- **noindex:** the meta tag is on both pages, there is no canonical link, the `x-robots-tag: noindex, nofollow` header is on EN, AR and the JS, and /robots.txt and /sitemap.xml return 404 (noindex_production.log).
- **Welcome strip formats:**
  - These all give the exact target instant: ISO with an encoded offset, a raw `+` that arrives as a space, Z, milliseconds, +0400, a datetime-local value, the HighLevel form, and lower case without a weekday.
  - The time shows correctly in Dubai, Cairo and Riyadh time zones.
  - Name and time persist across a reload and the language switch.
  - Evidence: welcome.log.
- **Call list:**
  - Adding updates the status, the toggle and both counts.
  - The copied text is correct with no soft hyphens, in EN and AR.
  - Remove moves focus to the next item, then to the heading after the last one.
  - The list persists across reloads and languages, and corrupted storage causes no errors.
  - The phone bar shows the count and scrolls to the list.
  - Evidence: calllist.log.
- **Call-time form open with an error:** nothing spills out of the strip at 320–1440 px (form_open.log).
- **axe-core:** 52 runs (WCAG 2.0/2.1/2.2 A+AA, light and dark, EN and AR, 390 and 1440 px, 7 states) found 0 violations (axe.log, axe_results.json).
- **html-validate:** the standard preset passes; the recommended preset reports the same 2 items as round 12 (html_validate.log).
- **Standing rules:**
  - Consent wording and STOP are present on all promotional and business-started marketing messages (consent_mechanics.log).
  - No "!", no Arabic-Indic digits, and none of 22 dialect words.
  - The connections section is byte-identical to round 12.
- **CSS/JS changes since round 12:** limited to the welcome strip, the systems top padding, the hover rule and the .s-cta removal (css_diff_r12_r13.txt).

## Nits (new)
- **N1.** With a countdown link, the first box ends below an 800 px first view in AR at every width, and in EN at 320 px.
  - AR: 853/810/810/845/820 at 320/360/390/768/1440; EN 320: 813; AR 320 with a 37-character name: 899.
  - The box tops are visible (541–787 px).
  - This is the state signed-up clients see. Evidence: layout.log (link, longname), shots/firstview_link_ar_1440.png.
- **N2.** A link with a past time, or one more than 120 days ahead, silently replaces a valid saved call time (link_override.log).
- **N3.** Arabic units:
  - Zero uses the plural (0 أيام/ساعات/دقائق), where CLDR gives 0 يوم/ساعة/دقيقة.
  - 100–110 days show «يومًا» (100 should be «يوم», 103 «أيام»).
  - "2 يومان" repeats the number.
  - Evidence: units.log, arabic_plural_reference.txt.
- **N4.** Screen readers read the tick in the list marker ("✓ On your call list"); fix with `content:"\2713" / ""` (calllist.log).
- **N5.** Focus goes to the first list item, not the opener, when the panel was opened from the list and the list then changed without removing that item (focus_debug.log).
- **N6.** A visitor with only a name sees "Clear saved details" and the saved-on-device note only after opening "Booked a call? Add its time" (welcome.log).
- **N7.** Without JS, the systems lede and the checklist item "Your call list from this page" mention a list that isn't shown (text_en_nojs.txt).
- **N8.** Hand-edited storage `{"name":{"x":1}}` shows "Welcome, [object Object]" (calllist.log).

## Nits (carried over)
- **C1.** AR 320: the first box's bottom 35 px sits under the fixed phone bar (box ends at 767, bar starts at 732; about 14 px in round 11). Evidence: bar_overlap.log, shots/bar_ar_320.png.
- **C2.** Unused CSS: `#book-missing{font-size:14px}`, `.plan-actions …` and the comment `/* mobile book bar */` (misc_checks.log).
- **C3.** html-validate recommended preset: 565:1 no-trailing-whitespace; 1800:792 (AR 1800:776) no-inline-style.
- **C4.** Weak names, unchanged:
  - #3 Qaws: «قوس الابداع للديكور» (Al Baha) and «القوس الأندلسي للمقاولات» (Al Khobar)
  - #16 Sanad: «سند للعلاج الطبيعي» (Najaf)
  - #2 Ghaima: «غيمة ملونة» (Riyadh)
- **C5.** Owner-pending: the onboarding-call steps are a draft; a real HighLevel test booking is needed; is the onboarding call the same as the consultation?

## Reading the FAIL counts in the reviewer's logs
- welcome.log has 8 FAILs. They come from test timing (the minute changed during slow Arabic loads); units.log reruns the same cases with a fixed clock and all 34 number checks pass.
- units.log: 12 FAILs, all N3.
- calllist.log: 2 FAILs, both N4.
- link_override.log: 2 FAILs, both N2.
- bar_overlap.log: 1 FAIL, C1.
- escape_seq*.log are focus-debug runs.
