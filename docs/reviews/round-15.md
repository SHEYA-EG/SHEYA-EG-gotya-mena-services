# Round-15 independent review: Gotya MENA /services preview

(Saved by the implementer from the reviewer's hand-back, 2 Dec 2026. The reviewer's write was refused because subagents return findings as text. The findings are unchanged, in condensed form. The evidence, scripts/, shots/ (82), live/, recheck/ and sources/ are in this folder.)

**Verdict: PASS.** 0 blockers, 2 should-fix (new), 13 new nits, 8 carried over.
- Owner request 6 is met in EN and AR, with and without JS:
  - the listed items are gone
  - the headline is big and says what he asked
  - the 8 agents cover posting, automation triggers, scraping, reviews and AI studio
  - the welcome strip shows only with link data
- R1, R2 (as a circle), R3 and the removed unit() comment all hold. There are no regressions.
- Resolved by the removed filter row: C1 (the first box now clears the phone bar with every link) and the long-Arabic-name remainder of N1.

## Live bytes
- Fetched at 2026-12-01T23:43:21Z and at 2026-12-02T00:22:21Z; identical both times and equal to the expected sha1s (live/sha1.txt, recheck_end.txt).
- Preview: dpl_FSA1WxedK4b7z4Gx41dGvgUkHQhh, READY. get_alias returns this deployment.
- Production was unchanged at the start and at the end:
  - / is f792deed…, /services/ is 389da720…, /services/ar/ is 45b9c9b4….
  - The newest gotya-systems deployment is dpl_8n5sVTvRQeMsDcDZGWRkhrNTNqBE.
  - The home page has 0 links to /services.
- noindex: the preview has the meta tag and the header; robots.txt and sitemap.xml return 404. Info: production /services/ has the meta tag but no X-Robots-Tag header.

## (a) Request 6
- **Removed:** 0 occurrences in EN and AR markup of sys-tools, sys-q, sys-count, sys-empty, data-filter, type="search", "Showing", "Search the systems", "Booked a call", «هل حجزت» and «البحث في الأنظمة». The CSS and JS for them are gone. "All 27 systems" remains only as the visually hidden `#h-grid`.
- **Welcome strip** (welcome.log, 148/0):
  - Hidden for: no query, a past call, a call more than 120 days away, "tomorrow", cid only, utm only, an empty name, a spaces-only name, a control-characters-only name.
  - Shown for: a name, a call, both, and the "it's time" state.
  - Always hidden without JS.
- **Headline** (h1):

  | Width | EN | AR |
  |---|---|---|
  | 320 | 36px | 34px |
  | 768 | 49.152px | 43.008px |
  | 1440 | 80px | 70px |

  At 1440 the EN headline runs 3 lines.
- **Agents:** 8 cards, ordered systems > agents > call list, covering all of the owner's examples. "AI studio" is not named because the page does not name HighLevel (decision 6); tell the owner.

## (b) Agent claims vs sources
All 13 cited articles were fetched (sources/*.txt, sources/SOURCES_CHECK.txt). All 8 cards are supported, and none overstates. The risky points are S1, S2 and N8.

## (c) + toggle and call list
- **Add and remove:** 8/8 adds and 8/8 removes work, and mixed lists keep their order and types. A list item for an agent focuses its heading, with no panel. Copy includes the agents.
- **Send placeholder:**
  - As shipped it is hidden and inert, and visits make only GETs to the preview and Google Fonts.
  - The mocked payload is correct and includes agents.
- **Stored-list validation:** junk entries are dropped, except N3.
- **Keyboard:** Space and Enter work, and focus stays on the +.
- **Accessibility tree (CDP):** names and the pressed state are exposed.
- **axe:** 136 runs, 0 violations.
- **Contrast:** all ≥ 3:1 for non-text and ≥ 4.5:1 for text; badge 6.24 and label 6.65 in light mode.
- **Layout:** columns are 1/1/1/2/4 at 320/360/390/768/1440, with no sideways scroll. Every + is at least 24 px, gets its hits and overlaps no glyphs (120 checks pass).

## (d) Arabic
- No "!", no Arabic-Indic digits, no dialect words, and Arabic commas only.
- R1 is fixed: «بعد يومين ساعتين دقيقتين», with each word alone (76/76 checks on a fixed clock).
- The h1 is correct MSA. Wording points are N1 and N2.

## (e) R2 and R3
- **R2:** the tap area is a circle that reaches 6 px past the edge midpoints. Probes 1–5 px out hit every time; 6 px is the boundary.
- **R3:** the send button is styled. Contrast is 7.23 in light mode and 8.18 in dark mode, and it is 48 px tall.

## (f) Regressions: none
- 27/27 panels and deep links work, and there are 0 console errors.
- All link formats are accepted or rejected as before; N2 holds, the "it's time" state shows, Clear now focuses the h1, and the cid rules pass 9/9.
- Unchanged: no booking or "free consultation" text; the consent table, the #connections, #ai and #faq sections, and the 27 sample setups are byte-identical; html-validate gives the same 2 recommended-preset items.
- First view (firstview.log, 140 PASS), first box bottom:

  | State | EN | AR |
  |---|---|---|
  | No link | 322/322/322/468/608 | 355/360/360/534/653 |
  | Name and call | 508/487/487/591/726 | 529/534/505/657/745 |

  Worst with a 40-character name: 779. All clear of the phone bar at 732.

## (g) Names
The 8 examples reuse the exact existing businesses and places in EN and AR. No new businesses, people or brands are introduced.

## Should-fix (new)
- **S1. The page contradicts itself on review replies.** The #ai rule says "Review replies wait for your approval before they are posted." / «تنتظر الردود على التقييمات موافقتك قبل نشرها.» But the agent card says "on their own or after your approval", and its example has 5-star thank-yous going out within the hour. Qualify the rule, or make the example approval-only.
- **S2. The marketing email example has consent but no opt-out.** The standing rule asks for both. The system-24 sample of the same newsletter has an unsubscribe link. Add "with an unsubscribe link" / «مع رابط لإلغاء الاشتراك».

## Nits (new)
- **N1.** «كل أحد» and «كل اثنين» are ambiguous; use «كل يوم أحد» and «كل يوم اثنين».
- **N2.** Arabic wording:
  - «فيُجاب عن سؤال أيام طبيب الأطفال» should read better.
  - «مع قطع هذا الشهر الجديدة» should read «مع القطع الجديدة لهذا الشهر».
  - «يردّان» should be «ويردّ كل وكيل».
  - Optional: «تعبئة نموذج» / "a form submission".
- **N3.** The stored list accepts a nested array `["a1"]` (it coerces to "a1"). Fix: `typeof n === 'string' &&`.
- **N4.** An agent list item scrolls the heading, not the card, into view: the card bottom can be off screen (at 1440×800, and 24 px under the phone bar at 390). The focused heading has no visible cue. Possible fix: `focus({preventScroll:true})` after the scroll.
- **N5.** On phones the R2 tap circle covers the edge pixels of some name glyphs (≤ 80 px², never a glyph centre). This is the trade-off of R2.
- **N6.** The call-list lede still says "The systems…". The AR agent list items show a Latin "AI". The copied list does not mark agents.
- **N7.** The send payload's `n` is a number for systems and a string for agents. Tell the endpoint builder.
- **N8.** The sources table needs updating:
  - 155000007931 is now dated 1 Dec 2026.
  - 4 cited articles have no date.
  - "call assistants" from the knowledge base needs 155000008315 (Skills Platform).
  - The per-star approval holds need 155000005156.
- **N9.** The nav has no link to #agents.
- **N10.** "paediatrician" is British spelling in a mostly US page.
- **N11.** JS comments name HighLevel, while the page avoids the name.
- **N12.** Layout shift on load at 390 px: 0.66–0.84, measured with a 4× CPU slowdown (production round 14: 0.58–0.73). It comes from the no-JS boxes collapsing into tiles and from the strip starting hidden. Not a regression.
- **N13.** The programmatic focus targets (the h1, `.ag-name`) have no outline.

## Carried over
- **N6 (round 13):** with a name only, Clear sits inside the collapsed details.
- **N7 remainder:** without JS, the onboarding text still mentions the call list.
- **C3:** html-validate recommended preset, 2 items.
- **C4:** weak sample names #3, #16 and #2.
- **C5:** owner-pending items. The Workflow AI Agent bills tokens and premium actions; the Managed Agents Unified Workspace is in Labs.
- **Known:** the first JS comment line still says "filter and search".
- **Google Fonts:** GET-only, as before.
- **Test artefacts:** the FAIL lines in calllist.log and nits.log are timing; they pass with a wait.
