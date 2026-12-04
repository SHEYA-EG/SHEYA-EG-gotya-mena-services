# Releases: gotyamena.com/services

All releases are Vercel production deployments of project `gotya-systems`. Each one serves the home page files unchanged:

| File | SHA-1 |
|---|---|
| index.html | f792deed4aa21fd30265cc66ded9690f0a27746e |
| assets/catch.9e913e4c67.js | 9e913e4c… |
| assets/data-en.9448d0c924.js | 9448d0c9… |
| assets/ind-en.8d131a9244.js | 8d131a92… |
| assets/planner.7aa43ce7a3.js | 7aa43ce7… |
| vercel.json | ab3a6c2e… |

The services files are listed per release below. Every release followed the same path:
1. Private preview
2. Test suites
3. Secret scan
4. Independent review by a separate agent
5. Owner approval
6. Staging deployment on `gotya-systems`, verified byte for byte
7. Production release
8. Suites re-run against gotyamena.com

## Round 15b (current), 2 Dec 2026, about 03:30 Cairo time
- **Production deployment:** `dpl_CGnNTPnHhysU7XCZxgxd8QRyfwqu`.
- **Staging:** `dpl_HdoecSoqyo8okhVcVaLjHKobpvSt`.
- **Files:**

  | File | SHA-1 | Size |
  |---|---|---|
  | services/index.html | bfd3de227daac6bc0e0ccb71e28e0841ef6156e7 | 140138 B |
  | services/ar/index.html | 765951c3d9214f6442bbe383a63d91fa77eefe7e | 179326 B |
  | assets/services.86ea0afcbd.js | 86ea0afcbdc1a9685279ed7d402cd1464d5589e4 | 17487 B |

- **Changes since round 14:**
  - **Removed from the top:** the welcome line (it now shows only with link data), "All 27 systems" (now a visually hidden heading), the lede, the filters, the search and the count.
  - **Added:** a big headline, and the "AI agents we can add for you" section with 8 agents, each with a +.
  - **Other fixes:**
    - Arabic genitive dual after «بعد»
    - larger + tap area
    - styled send button
    - the review-reply rule now matches the agents card
    - unsubscribe link in the email example
    - Arabic wording fixes
- **Reviews:** `reviews/round-15.md` PASS (2 should-fix, both fixed in 15b) and `reviews/round-15b.md` PASS (0 should-fix).
- **Live suites on gotyamena.com:** 457/457.
- **Rollback:** promote `dpl_8n5sVTvRQeMsDcDZGWRkhrNTNqBE` (round 14).

## Round 14, 1 Dec 2026, about 21:20 Cairo time
- **Production deployment:** `dpl_8n5sVTvRQeMsDcDZGWRkhrNTNqBE`.
- **Files:**

  | File | SHA-1 |
  |---|---|
  | services/index.html | 389da7205dd035f9cf97622096a7ce8f090bcb8a |
  | services/ar/index.html | 45b9c9b4c1fe07cddf16624fd049b60767031b8a |
  | assets/services.ae9b7b39f1.js | ae9b7b39f13383aa56d33407abc9a2b54ea5aaa3 |

- **Changes:**
  - First release of /services on the domain.
  - + button on every system box.
  - Hidden "Send my list" placeholder.
- **Review:** `reviews/round-14.md` PASS.
- **Live suites on gotyamena.com:** 391/391.
- **Rollback:** promote `dpl_9nuchEKvecPuPD4m7sNqunSbRkYo` (home page only, no /services).

## Round 16 (4 Dec 2026): name change to "Gotya MENA"
- Owner instruction: "gotya mena only. Remove anything that has gotya systems".
- Services EN/AR: the copyright footer now reads "Gotya MENA". Home page (not in this repo): title, meta description, og:title, hero line, comparison header, FAQ question, footer.
- Files: services/index.html 6206e77e49a7d48c772b6ebf986f17d0a0e87934; services/ar/index.html 20fe710c45958390fe67028e7dcbd2253206a4b6; home index.html 6409aaa079e2a603b3dec75a98d6401a24e9f181. JS unchanged.
- Gates: local suites 423/423 and audits; staging dpl_14eE9KSChyRE2RpGrnyopzZs9c4K byte-verified; independent review FAIL (a hidden `Gotya&nbsp;Systems` in the home FAQ), fixed, re-review PASS; owner approval 4 Dec 03:50.
- Production: dpl_RUeR1yR5FhKskiE5eVYpTeubdYfd. Live suites 423/423; audits EN 13/13, AR 13/13.
- Lesson: name checks must also match `&nbsp;` and U+00A0.
