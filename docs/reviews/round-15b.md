# Round-15b independent verification: Gotya MENA /services preview

(Saved by the implementer from the verifier's hand-back, 2 Dec 2026. Findings unchanged, format condensed. The evidence, scripts/, shots/ (64), live/, recheck/ and sources/ are in this folder.)

**Verdict: PASS.**
- 0 blockers and 0 should-fix.
- The round-15 should-fix items S1 and S2 are fixed in EN and AR, and every claimed nit fix holds on the live bytes.
- No regressions.
- 4 new nits, all minor, plus carried items.

## Live bytes
- Fetched at 00:52:21Z and again at 01:18:39Z; both match EN bfd3de22…, AR 765951c3… and JS 86ea0afc… (17487 B).
- The preview is dpl_63VBmdRmL2QH7rRNb7v3JdMLrjBS (get_alias returned it at the start and at the end).
- Production was unchanged during the check: / f792deed…, /services/ 389da720…, gotyamena.com alias dpl_8n5s….
  - Info: staging dpl_HdoecSoqyo8okhVcVaLjHKobpvSt appeared, as a preview with no aliases.
- noindex: the meta tag and the header are present, and robots.txt and sitemap.xml return 404.
- Changes since round 15:
  - 8 text lines per language
  - 1 CSS rule
  - the AR data-num, now «وكيل»
  - the script name
  - 4 JS hunks

## Claims
| Item | Result |
|---|---|
| S1 | Fixed. The rule now reads "…unless you choose automatic replies for some reviews." / «…إلا إذا اخترت الرد التلقائي على بعض التقييمات.» It is consistent with the agent card and system 15. |
| S2 | Fixed. "…and an unsubscribe link…" / «ورابط لإلغاء الاشتراك» |
| N1 | Fixed. «كل يوم أحد» and «كل يوم اثنين» |
| N2 | Fixed. «فيجيب عن سؤال عن أيام عمل طبيب الأطفال», «ويردّ كل وكيل», «تعبئة نموذج» / "a form submission" |
| N3 | Fixed. Nested arrays are rejected (`[["a1"]]` gives 0 items). agents.log: 68 PASS. |
| N4 | Fixed. The whole card is in view 8/8 at 1440×800, 1440×600, 768, 390×844, 390×664 and 360×640, in light and dark, EN and AR. |
| N13 cue | Fixed for the agent cards: a 3px orange outline, 3.95:1 light and 4.46:1 dark. |
| N6 | Fixed. The lede names agents, and the AR labels read «وكيل». |
| N8 | Partly fixed (see the carried items). |
| N10 | Fixed. "pediatrician's working days" |
| N11 | Fixed. 0 HighLevel, gohighlevel, LeadConnector and GHL, and 0 "filter and search", in the JS and HTML. |

## Regressions: none
- Call list with systems and agents: agents.log has 0 FAILs. The calllist.log and N5 FAILs are the known close-event timing artefact; they pass with a wait.
- Welcome strip: 148/0.
- Panels: 27/27.
- axe: 136 runs, 0 violations.
- First view: 140/0.
- Arabic mechanics are clean, and "free consultation" appears 0 times.
- The unchanged sections are byte-identical, and html-validate shows the same 2 items.
- The Arabic reading of the new phrases is correct MSA.

## Nits (new)
- **n1.** The list label repeats the name: «وكيل وكيل الأتمتة الذكي», and EN "AI AI Automation Agent" ×5, which round 15 did not report. The AR label is 15 px wider than the numbers.
- **n2.** A mouse click on an agent heading also draws the orange card frame, because the rule uses `:focus` and the heading has tabindex=-1. Cosmetic.
- **n3.** At 320×568 a card can be taller than the visible space. The heading is always visible, and from 360×640 up the whole card is visible.
- **n4.** Mixed spelling: "summarise" in system 16 next to "summarized" in system 15. Pre-existing.

## Carried over
- **N8 remainder:**
  - The Web Research row still dates 155000007931 as 24 Nov (it shows 1 Dec).
  - 155000001074 and 155000007393 have no date in the table.
  - "Dates not shown" is wrong for 155000005156 (27 Oct 2026), 155000005516 (29 Jul 2025) and 155000000088 (20 Nov 2026).
- **N13 remainder:** the h1 has no focus cue after Clear.
- **N6 remainder:** the copied list does not mark agents.
- **Not changed, by decision:** N5, N7, N9, N12.
- **Earlier items:** N6 round 13, the N7 no-JS text, C3, C4, C5, Google Fonts GET-only, and "AI studio" not named (decision 6).
