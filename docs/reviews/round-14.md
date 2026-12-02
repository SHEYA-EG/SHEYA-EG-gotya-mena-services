# Round-14 independent review: Gotya MENA /services preview

(Saved by the implementer from the reviewer's hand-back, 1 Dec 2026. The reviewer's write was refused because subagents return findings as text. Findings are unchanged; the formatting is condensed. Evidence, scripts/, shots/ and live/ are in this folder.)

**Verdict: PASS.** 0 blockers, 0 should-fix. Every round-14 claim holds in the deployed bytes:
- the + button (owner request 5, part 1)
- the send placeholder (part 3)
- the fixes for N1, N2, N3, N5, N7 (lede), N8 and C2

There are no regressions against round 13: 3 new nits and 8 carried over.

**Read first:** "no outside requests" cannot be confirmed as worded, because every load GETs Google Fonts (fonts.googleapis.com and fonts.gstatic.com). This is unchanged since round 13, and the production home page does the same. There are no POSTs, and no list, name or contact id leaves the page (send.log).

## Live bytes
- Fetched at 18:01:28Z and again at 18:28:37Z, with identical bytes.
- sha1 values: /services/ 389da7205dd035f9cf97622096a7ce8f090bcb8a; /services/ar/ 45b9c9b4c1fe07cddf16624fd049b60767031b8a; /assets/services.ae9b7b39f1.js ae9b7b39f13383aa56d33407abc9a2b54ea5aaa3 (live/sha1.txt).
- Vercel: dpl_2UqkfJBTPJt7iLvoatE8Q9y3ih8r, READY, target production, created 2026-12-01T17:54:48Z. Nothing changed by the end of the review (vercel_deployment.txt, recheck_end.txt).
- Production unchanged: gotyamena.com/ sha1 f792deed…; /services/, /services/ar/ and /services/index.html all return 404; 0 home links to services (noindex_production.log).

## (a) The + button, 27 boxes, EN and AR
- **Add and remove (27/27 each way):**
  - Pressing + never opens the panel or changes the hash, and focus stays on the +.
  - aria-pressed, the on-list class, the list items and both counts are right, e.g. `["hdr(27)","bar(27)"]` after 27 adds.
  - Evidence: plus_functional.log.
- **Sync:**
  - Adding with + makes the panel button read "Remove from my call list".
  - Removing in the panel un-presses + while the panel is still open; adding in the panel presses + after it closes.
  - Removing in the list un-presses +, and the phone bar shows "(3)" at 390 px.
- **Keyboard:**
  - Tab order is link > + > next link.
  - Space and Enter toggle, focus stays on the +, and the focus ring is 3px rgb(237,63,0) with a 2px offset.
  - From CDP: role button, name "Add {name} to my call list" (no soft hyphen), and pressed is exposed.
- **axe-core 4.14.1:** 92 runs (WCAG 2.0/2.1/2.2 A+AA including target-size; light and dark; EN and AR; 320/390/1440 px; 10 states) found 0 violations (axe.log).
- **Contrast** (light / dark):

  | Element | Light | Dark |
  |---|---|---|
  | Border and "+" | 7.23 | 8.18 |
  | Pressed fill | 5.36 | 6.82 |
  | Check mark | 5.36 | 6.72 |
  | Hover | 6.65 | 7.50 |
  | Focus ring | 3.95 | 4.46 |

  Forced colours are OK (plus_contrast.log, forced_colors.log).
- **Layout:**
  - All 27 boxes, pressed and not pressed, at 5 standard widths plus 13 extra widths (340–1920): 0 failures.
  - Sizes: 24×24 at ≤420 px, 26 at 421–700 px, 28 from 701 px.
  - The hit test passes at 5 points per button, with no overlap with the number, group or name glyphs (plus_layout*.log).
- **Filter/search:** works while filtered or searched; hidden boxes' + are not rendered.
- **Persistence:** kept across a reload and in the other language.
- **No JS / no dialog:** 0 + buttons, and the lede has no + hint.

## (b) Send placeholder
- **Shipped config:** `{"send_url": ""}`. The button is hidden even with 3 systems listed, and a forced .click() does nothing.
- **Cannot be switched on** from 7 URL patterns, 7 storage keys in localStorage and sessionStorage, or a cookie: 16 PASS, 0 requests to the mock host, 0 non-GET requests.
- **Full-visit network log:** EN 23 requests to 3 hosts (the preview, fonts.googleapis.com, fonts.gstatic.com) and AR 31 requests, all GET, with no name, cid or list in URLs or Referers.
- **cid:** valid values are stored up to 64 characters; invalid forms are rejected; Clear saved details removes it.
- **Switched-on path, tested only by rewriting the HTML in a route and mocking the endpoint:**
  - One JSON POST with the expected body, and "Sent to our team." / «أُرسلت القائمة إلى فريقنا.»
  - No double send; 500 and abort show the failure text.
  - http, javascript:, //host, space, quote and upper-case "HTTPS" addresses keep it hidden.
  - axe is clean.

## (c) Round-13 nits
| Item | Result |
|---|---|
| N1 (link, 800 px tall) | Pass. EN 752/752/752/725/741; AR 793/798/769/795/753 at 320/360/390/768/1440. Without a link: EN 674/649/649/671/693; AR 709/689/689/745/734. |
| N1 long names | AR 23–24 characters: 814 (320), 819 (360). AR 37–40 characters: 835/819/790. EN ≤ 774 up to 40 characters. |
| N2 | Pass. A coming saved call is kept against past, more-than-120-days or impossible link times; a link with another coming time still replaces it. |
| N3 | Pass, 76/76 with a fixed clock (0 يوم/ساعة/دقيقة; dual word alone; 100–102 يوم; 103–110 أيام; 111+ يومًا). |
| N4 | Gone. |
| N5 | Pass, 12/12 once the asynchronous close event has fired (6–16 ms after Escape). |
| N7 | The lede passes. |
| N8 | Pass for object, number, array, boolean and null. |
| C2 | Pass (0 occurrences). |

## (d) Regressions: none
- **Request 1:** all 27 panels open, Previous/Next work, the deep link works, filters show 9/7/11/27, and search works.
- **Welcome strip:** 121 PASS (welcome.log). The open form stays inside the strip.
- **No booking / "free consultation":** 0 matches. The only "Book a free site visit" is inside the made-up Qaws sample.
- **noindex:** meta and header present; the preview has no robots.txt or sitemap.
- **Consent table:** byte-identical to round 13.
- **Arabic:** 0 "!", 0 Arabic-Indic digits, 0 of 28 dialect words; the JS is ASCII.
- **Connections:** byte-identical.
- **html-validate:** the standard preset passes; the recommended preset reports the same 2 items.
- **Diffs:** limited to the claimed changes.

## (e) Business names
Unchanged. The grid markup and the 27 sample business lines are byte-identical to round 13.

## Nits (new)
- **R1.** Arabic case after «بعد»: the countdown reads «تبدأ مكالمة الإعداد بعد يومان ساعتان دقيقتان». MSA needs the genitive dual: «يومين»، «ساعتين»، «دقيقتين». Fix index 2 of the AR cd_forms d/h/m (units.log, firstview.log).
- **R2.** The + is 24×24 at ≤420 px. That meets the WCAG 2.2 AA minimum, but it is about half the 44–48 px of the other buttons, and a near miss opens the panel.
- **R3.** When the send button is switched on (it is hidden today), it has class "btn" only and shows the browser's default button face (light: rgb(0,0,0) on rgb(239,239,239)). The cross-origin JSON POST needs the real endpoint to answer the CORS preflight; check this when part 3 is connected.

## Nits (carried over)
- **N1 remainder:** long Arabic names, measured above. At AR 320 with 37–40 characters, only 9 px of the first row shows above the phone bar.
- **C1 (updated):** without a link, the first box now clears the phone bar at every phone width. With a countdown link, the bottom of the box sits under the bar by EN 20/20/20 and AR 61/66/37 px at 320/360/390.
- **N6:** with only a name, "Clear saved details" sits inside the collapsed section.
- **N7 remainder:** without JS, the onboarding-call section still mentions the call list.
- **C3:** html-validate recommended preset, 2 items.
- **C4:** weak sample names #3, #16 and #2, unchanged.
- **C5:** owner-pending items.
- **Known:** services.js line 78 is an outdated comment.

## Reading the FAIL counts
- calllist.log has 2 FAILs and nits.log 6. All of them read the focus before the dialog's asynchronous close event had fired. They pass with a wait in n5_focus.log (12/12) and close_timing.log (6/6).
- Every other log has 0 FAILs.
