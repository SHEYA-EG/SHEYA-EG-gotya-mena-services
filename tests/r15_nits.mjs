// Round 14b: fixes for round-13 review nits N1, N2, N3, N5, N7, N8, C2. Usage: node r14b_nits.mjs [baseURL]
import { chromium } from 'playwright';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const log = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
const NOW = new Date('2026-12-10T08:00:00Z');
const iso = ms => new Date(ms).toISOString();
const chips = p => p.evaluate(() => ['d', 'h', 'm'].map(k => document.querySelector(`[data-cd="${k}"]`).textContent + '|' + document.querySelector(`[data-cdl="${k}"]`).textContent));

for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  // N3: unit words, fixed clock
  const want = lang === 'ar'
    ? { 0: '0|يوم', 1: '1|يوم', 2: '|يومين', 3: '3|أيام', 10: '10|أيام', 11: '11|يومًا', 99: '99|يومًا', 100: '100|يوم', 101: '101|يوم', 102: '102|يوم', 103: '103|أيام', 110: '110|أيام', 111: '111|يومًا', 119: '119|يومًا' }
    : { 0: '0|days', 1: '1|day', 2: '2|days', 3: '3|days', 11: '11|days', 100: '100|days', 103: '103|days', 119: '119|days' };
  const bad = [];
  for (const [d, exp] of Object.entries(want)) {
    const c = await b.newContext(); const p = await c.newPage();
    await p.clock.setFixedTime(NOW);
    const t = NOW.getTime() + ((+d * 24 + 2) * 60 + 2) * 60000;   // d days, 2 hours, 2 minutes
    await p.goto(B + path + '?call=' + encodeURIComponent(iso(t)), { waitUntil: 'networkidle' });
    const r = await chips(p);
    const hm = lang === 'ar' ? ['|ساعتين', '|دقيقتين'] : ['2|hours', '2|minutes'];
    if (r[0] !== exp || r[1] !== hm[0] || r[2] !== hm[1]) bad.push(d + ': ' + r.join(' '));
    await c.close();
  }
  { const c = await b.newContext(); const p = await c.newPage(); await p.clock.setFixedTime(NOW);
    await p.goto(B + path + '?call=' + encodeURIComponent(iso(NOW.getTime() + (3 * 60 + 1) * 60000)), { waitUntil: 'networkidle' });
    const r = await chips(p); const z = lang === 'ar' ? ['0|يوم', '3|ساعات', '1|دقيقة'] : ['0|days', '3|hours', '1|minute'];
    if (r.join() !== z.join()) bad.push('0d3h1m: ' + r.join(' '));
    const vis = await p.evaluate(() => { const e = document.querySelector('[data-cd="d"]'); return getComputedStyle(e).display; });
    if (vis === 'none') bad.push('zero number hidden');
    await c.close(); }
  log(`${lang}_N3_unit_words`, bad.length === 0, bad.join(' ; '));
  if (lang === 'ar') { const c = await b.newContext(); const p = await c.newPage(); await p.clock.setFixedTime(NOW);
    await p.goto(B + path + '?call=' + encodeURIComponent(iso(NOW.getTime() + ((2 * 24 + 5) * 60 + 7) * 60000)), { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => { const e = document.querySelector('[data-cd="d"]'); return { txt: e.textContent, disp: getComputedStyle(e).display, chip: e.parentElement.textContent }; });
    log('ar_N3_dual_word_alone', r.txt === '' && r.disp === 'none' && r.chip === 'يومين', JSON.stringify(r)); await c.close(); }

  // N2: a stale or far-off link time does not replace a coming call saved earlier
  { const c = await b.newContext(); const p = await c.newPage();
    const good = Date.now() + 2 * 864e5; good - (good % 60000);
    await p.goto(B + path + '?name=Ahmed&call=' + encodeURIComponent(iso(good - (good % 60000))), { waitUntil: 'networkidle' });
    const t0 = await p.evaluate(() => JSON.parse(localStorage.getItem('gx_call')).t);
    const res = [];
    for (const q of [iso(Date.now() - 3 * 864e5), iso(Date.now() + 150 * 864e5)]) {
      await p.goto(B + path + '?call=' + encodeURIComponent(q), { waitUntil: 'networkidle' });
      res.push(await p.evaluate(() => ({ t: JSON.parse(localStorage.getItem('gx_call')).t, cd: !document.querySelector('#welcome .cd').hidden })));
    }
    const newer = Date.now() + 5 * 864e5; const nq = iso(newer - (newer % 60000));
    await p.goto(B + path + '?call=' + encodeURIComponent(nq), { waitUntil: 'networkidle' });
    const t2 = await p.evaluate(() => JSON.parse(localStorage.getItem('gx_call')).t);
    log(`${lang}_N2_stale_or_far_link_keeps_saved_call`, res.every(x => x.t === t0 && x.cd) && t2 === Date.parse(nq), JSON.stringify({ t0, res, t2 }));
    await c.close(); }
  { const c = await b.newContext(); const p = await c.newPage();   // nothing saved: a past link time is stored (no countdown), as before
    await p.goto(B + path + '?call=' + encodeURIComponent(iso(Date.now() - 864e5)), { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => ({ s: localStorage.getItem('gx_call'), cd: document.querySelector('#welcome .cd').hidden }));
    log(`${lang}_N2_past_link_with_nothing_saved_no_countdown`, r.cd, JSON.stringify(r)); await c.close(); }

  // N5: focus back to the list item that opened the panel after the list changed
  { const c = await b.newContext({ viewport: { width: 1280, height: 900 } }); const p = await c.newPage();
    await p.goto(B + path, { waitUntil: 'networkidle' });
    for (const n of [1, 2, 3]) await p.click(`#sys-${n} .s-add`);
    await p.locator('#cl-items .cl-open').nth(2).click(); await p.waitForTimeout(200);
    await p.click('[data-step="1"]'); await p.waitForTimeout(150);      // to system 4
    await p.click('#cl-toggle');                                          // add 4: list re-rendered
    await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    const f = await p.evaluate(() => ({ cls: document.activeElement.className, txt: document.activeElement.textContent, inList: !!document.activeElement.closest('#cl-items') }));
    log(`${lang}_N5_focus_returns_to_opener_item`, f.inList && f.cls === 'cl-open' && f.txt.startsWith('03'), JSON.stringify(f));
    await c.close(); }

  // N8: a stored name that is not text is ignored
  { const c = await b.newContext(); const p = await c.newPage();
    await p.goto(B + path); await p.evaluate(() => localStorage.setItem('gx_call', JSON.stringify({ name: { x: 1 }, t: 'x' })));
    const errs = []; p.on('pageerror', e => errs.push(e.message));
    await p.reload({ waitUntil: 'networkidle' });
    const hi = await p.textContent('[data-w="hi"]');
    log(`${lang}_N8_object_name_ignored`, !/object/i.test(hi) && errs.length === 0, hi + ' ' + errs.join());
    await c.close(); }

  // N7: without JavaScript the lede does not mention the call list or the + button
  { const c = await b.newContext({ javaScriptEnabled: false }); const p = await c.newPage(); await p.goto(B + path);
    const t = await p.textContent('#h-ag + .lede');
    const exp = lang === 'ar' ? 'إلى جانب الأنظمة الـ27: وكلاء ذكاء اصطناعي ينشرون ويبحثون ويكتبون ويبنون لك.' : 'Beyond the 27 systems: AI agents that post, research, write and build for you.';
    log(`${lang}_N7_no_js_lede`, t === exp, t); await c.close(); }

  // C2: unused home-page rules left out
  { const c = await b.newContext(); const p = await c.newPage(); await p.goto(B + path);
    const html = await p.content();
    log(`${lang}_C2_unused_css_gone`, !/book-missing|plan-actions|mobile book bar/.test(html)); await c.close(); }

  // N1: first view with a countdown link, 800 px tall
  for (const [w, q] of [[320, 'Ahmed'], [360, 'Ahmed'], [390, 'Ahmed'], [768, 'Ahmed'], [1440, 'Ahmed'], [390, 'Abdulrahman Al Mansouri'], [768, 'Abdulrahman Al Mansouri']]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 800, hasTouch: w < 800 }); const p = await c.newPage();
    await p.goto(B + path + '?name=' + encodeURIComponent(q) + '&call=' + encodeURIComponent(iso(Date.now() + (2 * 24 * 60 + 190) * 60000)), { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => { const m = document.getElementById('mbar'); return { bot: Math.round(document.getElementById('sys-1').getBoundingClientRect().bottom),
      top: Math.round(document.getElementById('sys-1').getBoundingClientRect().top), bar: m && getComputedStyle(m).display !== 'none' && !m.hidden ? Math.round(m.getBoundingClientRect().top) : 800 }; });
    log(`${lang}_N1_first_box_with_link_${w}_${q.length > 10 ? 'longname' : 'name'}`, r.bot <= 800 && r.top < r.bar, JSON.stringify(r));
    await c.close();
  }
}
await b.close();
