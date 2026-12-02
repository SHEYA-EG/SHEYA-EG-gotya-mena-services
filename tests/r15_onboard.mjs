// Round 14 copy of r13_onboard (marker -> box button). Round 12: "waiting for your onboarding call" page. Usage: node r12_onboard.mjs [baseURL]
import { chromium } from 'playwright';
import fs from 'node:fs';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const axeSrc = fs.readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const out = []; const log = (k, ok, d = '') => { out.push({ k, ok }); console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : '')); };
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
const errs = [];
fs.mkdirSync('r12_shots', { recursive: true });
const TZ = 'Africa/Cairo';
const pad = n => String(n).padStart(2, '0');
/* a call time 2 days 3 hours 10 minutes from now, as Cairo-local ISO with offset (Cairo is UTC+2 in December) */
const callAt = new Date(Date.now() + ((2 * 24 + 3) * 60 + 10) * 60000);
const cairo = new Date(callAt.getTime() + 2 * 3600e3);
const iso = `${cairo.getUTCFullYear()}-${pad(cairo.getUTCMonth() + 1)}-${pad(cairo.getUTCDate())}T${pad(cairo.getUTCHours())}:${pad(cairo.getUTCMinutes())}+02:00`;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const h12 = cairo.getUTCHours() % 12 || 12, ap = cairo.getUTCHours() < 12 ? 'AM' : 'PM';
const ghl = `${DAY[cairo.getUTCDay()]}, ${MON[cairo.getUTCMonth()]} ${cairo.getUTCDate()}, ${cairo.getUTCFullYear()} ${h12}:${pad(cairo.getUTCMinutes())} ${ap}`;
const cd = p => p.evaluate(() => ({ hidden: document.querySelector('#welcome .cd').hidden, d: (el => el.textContent === '' && el.nextElementSibling.textContent === 'يومين' ? 2 : +el.textContent)(document.querySelector('[data-cd="d"]')),
  h: +document.querySelector('[data-cd="h"]').textContent, m: +document.querySelector('[data-cd="m"]').textContent,
  hi: document.querySelector('[data-w="hi"]').textContent, when: document.querySelector('[data-w="when"]').textContent,
  whenHidden: document.querySelector('[data-w="when"]').hidden, label: document.querySelector('#welcome .cd-label').hidden,
  units: [...document.querySelectorAll('[data-cdl]')].map(x => x.textContent), set: document.querySelector('[data-w="set"]').textContent }));
const near = r => !r.hidden && r.d === 2 && r.h === 3 && r.m >= 9 && r.m <= 11;
const axe = async (p, tag) => { await p.addScriptTag({ content: axeSrc });
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(x => x.id + ':' + x.nodes.length));
  log(tag, v.length === 0, v.join(',')); };

for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, timezoneId: TZ, locale: lang === 'ar' ? 'ar-EG' : 'en-GB' });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(B).origin });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(lang + ': ' + e.message));
  await p.goto(B + path, { waitUntil: 'networkidle' });

  /* booking removed, unlisted */
  const st = await p.evaluate(() => ({ cal: document.querySelectorAll('a[href*="calendar"]').length,
    txt: /book a free consultation|free consultation|استشارة مجانية|الاستشارة المجانية/i.test(document.body.innerText),
    robots: (document.querySelector('meta[name="robots"]') || {}).content || '', canon: !!document.querySelector('link[rel="canonical"]'),
    cta: !!document.querySelector('.s-cta'), mbar: document.querySelector('#mbar a').getAttribute('href'), head: document.querySelector('header a.cl-link').getAttribute('href') }));
  log(`${lang}_no_booking_buttons_or_free_consultation_text`, st.cal === 0 && !st.txt && !st.cta, JSON.stringify(st));
  log(`${lang}_noindex_and_no_canonical`, st.robots === 'noindex' && !st.canon, st.robots);
  log(`${lang}_header_and_phone_bar_lead_to_call_list`, st.mbar === '#call-list' && st.head === '#call-list');

  /* welcome without link data: generic greeting, no countdown, call-time control shown */
  let r = await cd(p);
  { const w = await p.evaluate(() => ({ hidden: document.getElementById('welcome').hidden, lede: !!document.querySelector('#h-sys + .lede') }));
    log(`${lang}_R15_welcome_hidden_without_link_and_no_lede`, w.hidden && !w.lede && r.hidden, JSON.stringify(w)); }
  await axe(p, `${lang}_axe_default_1440`);

  /* link with name + ISO time (+ sent as %2B) */
  await p.goto(B + path + '?name=Ahmed&call=' + encodeURIComponent(iso), { waitUntil: 'networkidle' });
  r = await cd(p);
  log(`${lang}_link_name_and_iso_countdown`, near(r) && r.hi.includes('Ahmed') && r.when.length > 8, JSON.stringify(r));
  log(`${lang}_latin_digits_in_countdown_text`, !/[٠-٩۰-۹]/.test(r.when), r.when);
  await p.screenshot({ path: `r12_shots/${lang}_welcome_countdown_1440.png` });
  await axe(p, `${lang}_axe_with_countdown_1440`);

  /* persisted: same page without parameters keeps name + countdown */
  await p.goto(B + path, { waitUntil: 'networkidle' });
  r = await cd(p);
  log(`${lang}_saved_on_device_after_reload`, near(r) && r.hi.includes('Ahmed'), r.hi);

  /* '+' arriving as a space, and HighLevel's text format */
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + path + '?call=' + iso.replace('+', '%20'), { waitUntil: 'networkidle' });
  r = await cd(p); log(`${lang}_plus_as_space_still_parsed`, near(r), iso.replace('+', ' '));
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + path + '?call=' + encodeURIComponent(ghl), { waitUntil: 'networkidle' });
  r = await cd(p); log(`${lang}_highlevel_text_format_parsed`, near(r), ghl + ' ' + JSON.stringify({ d: r.d, h: r.h, m: r.m }));

  /* invalid / past values: no countdown */
  for (const bad of ['tomorrow', '2020-01-01T10:00+02:00', '<script>']) {
    await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?call=' + encodeURIComponent(bad), { waitUntil: 'networkidle' });
    r = await cd(p); log(`${lang}_bad_call_value_ignored_${bad.replace(/\W/g, '')}`, r.hidden);
  }

  /* R13: range checks, it's-time state, unit words, odd names, clearing */
  for (const bad of ['2027-02-30T10:00', '2027-13-01T10:00+02:00', '2027-01-01T25:00', 'Wed, Feb 30, 2027 3:30 PM']) {
    await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?call=' + encodeURIComponent(bad), { waitUntil: 'networkidle' });
    r = await cd(p); log(`${lang}_R13_impossible_date_ignored_${bad.replace(/\W/g, '')}`, r.hidden);
  }
  { const now = new Date(Date.now() - 5 * 60000 + 2 * 3600e3);
    const isoNow = `${now.getUTCFullYear()}-${pad(now.getUTCMonth() + 1)}-${pad(now.getUTCDate())}T${pad(now.getUTCHours())}:${pad(now.getUTCMinutes())}+02:00`;
    await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?call=' + encodeURIComponent(isoNow), { waitUntil: 'networkidle' });
    const it = await p.evaluate(() => ({ cd: !document.querySelector('#welcome .cd').hidden, label: document.querySelector('#welcome .cd-label').hidden,
      grid: document.querySelector('#welcome .cd-grid').hidden, now: !document.querySelector('#welcome .cd-now').hidden }));
    log(`${lang}_R13_its_time_state_consistent`, it.cd && it.label && it.grid && it.now, JSON.stringify(it));
    await p.screenshot({ path: `r12_shots/${lang}_R13_its_time.png` }); }
  { const one = new Date(Date.now() + ((1 * 24 + 1) * 60 + 1) * 60000 + 30000 + 2 * 3600e3);
    const iso1 = `${one.getUTCFullYear()}-${pad(one.getUTCMonth() + 1)}-${pad(one.getUTCDate())}T${pad(one.getUTCHours())}:${pad(one.getUTCMinutes())}+02:00`;
    await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?call=' + encodeURIComponent(iso1), { waitUntil: 'networkidle' });
    r = await cd(p);
    const want = lang === 'en' ? ['day', 'hour'] : ['يوم', 'ساعة'];
    log(`${lang}_R13_unit_words_singular`, r.d === 1 && r.h === 1 && r.units[0] === want[0] && r.units[1] === want[1], JSON.stringify(r.units) + ' ' + r.d + '/' + r.h + '/' + r.m);
    await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?call=' + encodeURIComponent(iso), { waitUntil: 'networkidle' });
    r = await cd(p);
    const want2 = lang === 'en' ? ['days', 'hours'] : ['يومين', 'ساعات'];
    log(`${lang}_R13_unit_words_plural`, r.units[0] === want2[0] && r.units[1] === want2[1], JSON.stringify(r.units)); }
  { await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?name=' + encodeURIComponent('A$&B$`C' + String.fromCharCode(0x202E) + 'D'), { waitUntil: 'networkidle' });
    const hi = await p.textContent('[data-w="hi"]');
    log(`${lang}_R13_name_special_chars_literal`, hi.includes('A$&B$`CD') && !hi.includes(String.fromCharCode(0x202E)), hi); }
  { await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?name=Ahmed&call=' + encodeURIComponent(iso), { waitUntil: 'networkidle' });
    await p.click('#welcome summary'); await p.click('.cd-clear');
    const cl = await p.evaluate(() => ({ hi: document.querySelector('[data-w="hi"]').textContent, cd: document.querySelector('#welcome .cd').hidden, q: location.search, ls: localStorage.getItem('gx_call') }));
    await p.reload({ waitUntil: 'networkidle' });
    const cl2 = await p.textContent('[data-w="hi"]');
    log(`${lang}_R13_clear_saved_details`, !cl.hi.includes('Ahmed') && cl.cd && cl.q === '' && cl.ls === null && !cl2.includes('Ahmed'), JSON.stringify(cl)); }
  { await p.evaluate(() => localStorage.clear());
    await p.goto(B + path + '?name=Ahmed', { waitUntil: 'networkidle' });
    await p.click('#welcome summary');
    const far = new Date(Date.now() + 200 * 864e5 + 2 * 3600e3);
    await p.fill('#cd-in', `${far.getUTCFullYear()}-${pad(far.getUTCMonth() + 1)}-${pad(far.getUTCDate())}T10:00`);
    await p.click('.cd-form button[type="submit"]');
    const m = await p.textContent('.cd-msg');
    log(`${lang}_R13_far_future_refused`, m.length > 5 && (await cd(p)).hidden, m); }

  /* name is text only */
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + path + '?name=' + encodeURIComponent('<img src=x onerror=alert(1)>Sara'), { waitUntil: 'networkidle' });
  const x = await p.evaluate(() => ({ imgs: document.querySelectorAll('#welcome img').length, hi: document.querySelector('[data-w="hi"]').textContent }));
  log(`${lang}_name_rendered_as_text`, x.imgs === 0 && !x.hi.includes('<') && x.hi.includes('Sara'), x.hi);

  /* entering a call time by hand; past time refused; remove */
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + path + '?name=Ahmed', { waitUntil: 'networkidle' });
  await p.click('#welcome summary');
  const local = iso.slice(0, 16);
  await p.fill('#cd-in', '2020-01-01T10:00'); await p.click('.cd-form button[type="submit"]');
  const badMsg = await p.textContent('.cd-msg');
  log(`${lang}_past_time_refused`, badMsg.length > 5 && (await cd(p)).hidden, badMsg);
  await p.fill('#cd-in', local); await p.click('.cd-form button[type="submit"]');
  r = await cd(p);
  const focusSum = await p.evaluate(() => document.activeElement.matches('#welcome summary'));
  log(`${lang}_manual_time_sets_countdown`, near(r) && focusSum, JSON.stringify({ d: r.d, h: r.h, m: r.m, set: r.set }));
  await p.click('#welcome summary'); await p.click('.cd-clear');
  log(`${lang}_remove_call_time`, (await cd(p)).hidden);

  /* call list */
  await p.evaluate(() => localStorage.clear());
  await p.goto(B + path, { waitUntil: 'networkidle' });
  const empty0 = await p.evaluate(() => ({ box: !document.querySelector('.cl-box').hidden, empty: !document.getElementById('cl-empty').hidden, n: document.querySelector('header .cl-n').textContent }));
  log(`${lang}_call_list_empty_state`, empty0.box && empty0.empty && empty0.n === '(0)', JSON.stringify(empty0));
  await p.click('#sys-1 .s-open'); await p.waitForTimeout(200);
  const t0 = await p.textContent('#cl-toggle');
  await p.click('#cl-toggle');
  const after = await p.evaluate(() => ({ t: document.getElementById('cl-toggle').textContent, st: document.querySelector('.dlg-status').textContent, n: document.querySelector('header .cl-n').textContent, mark: document.querySelector('#sys-1 .s-add').getAttribute('aria-pressed') === 'true', on: document.getElementById('sys-1').classList.contains('on-list') }));
  log(`${lang}_add_from_panel`, after.t !== t0 && after.st.includes('(1)') && after.n === '(1)' && after.mark && after.on, JSON.stringify(after));
  { const d = await p.evaluate(() => { const a = document.querySelector('#sys-1 .s-add'), n = document.querySelector('#sys-1 .s-open').textContent.replace(/\u00AD/g, ''); return { pressed: a.getAttribute('aria-pressed'), label: a.getAttribute('aria-label'), n }; });
    log(`${lang}_R14_box_button_shows_panel_add`, d.pressed === 'true' && d.label.includes(d.n), JSON.stringify(d)); }
  await axe(p, `${lang}_axe_panel_with_list_toggle`);
  await p.click('[data-step="1"]'); await p.waitForTimeout(150);
  const t2 = await p.evaluate(() => ({ t: document.getElementById('cl-toggle').textContent, st: document.querySelector('.dlg-status').textContent }));
  log(`${lang}_toggle_follows_panel`, t2.t === t0 && t2.st === '', JSON.stringify(t2));
  await p.click('#cl-toggle');   /* #2 */
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.goto(B + path, { waitUntil: 'networkidle' });   /* persisted */
  const items = await p.$$eval('#cl-items .cl-open', els => els.map(e => e.textContent));
  log(`${lang}_list_saved_and_shown`, items.length === 2 && items[0].startsWith('01') && items[1].startsWith('02'), JSON.stringify(items));
  await p.click('#cl-items li:first-child .cl-open'); await p.waitForTimeout(200);
  const opened = await p.evaluate(() => ({ open: document.getElementById('sys-dlg').open, num: document.querySelector('[data-f="num"]').textContent }));
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const back = await p.evaluate(() => document.activeElement.matches('#cl-items li:first-child .cl-open'));
  log(`${lang}_list_item_opens_panel_and_focus_returns`, opened.open && opened.num === '01' && back, JSON.stringify(opened));
  /* hover contrast in the header (light mode) */
  { await p.hover('#site-nav a[href="#connections"]'); await p.waitForTimeout(200);
    const hv = await p.evaluate(() => { const a = document.querySelector('#site-nav a[href="#connections"]'), h = document.querySelector('header.top');
      const pc = s => s.match(/[\d.]+/g).map(Number); const fg = pc(getComputedStyle(a).color), bg = pc(getComputedStyle(h).backgroundColor), ov = pc(getComputedStyle(a).backgroundColor);
      const al = ov.length > 3 ? ov[3] : 1, mix = [0, 1, 2].map(i => ov[i] * al + bg[i] * (1 - al));
      const L = c => { const v = c.map(x => { x /= 255; return x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4; }); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
      const l1 = L(fg), l2 = L(mix); return Math.round(((Math.max(l1, l2) + .05) / (Math.min(l1, l2) + .05)) * 100) / 100; });
    log(`${lang}_R13_header_hover_contrast_aa`, hv >= 4.5, String(hv)); await p.mouse.move(5, 500); }
  /* R13: remove inside a panel opened from the list, then close: focus stays in the list */
  await p.click('#cl-items li:first-child .cl-open'); await p.waitForTimeout(200);
  await p.click('#cl-toggle'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const fl = await p.evaluate(() => ({ cls: document.activeElement.className, id: document.activeElement.id, n: document.querySelectorAll('#cl-items li').length }));
  log(`${lang}_R13_focus_stays_in_list_after_panel_remove`, (fl.cls === 'cl-open' || fl.id === 'h-cl') && fl.n === 1, JSON.stringify(fl));
  await p.click('#sys-1 .s-open'); await p.waitForTimeout(200); await p.click('#cl-toggle'); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.goto(B + path, { waitUntil: 'networkidle' });
  { const lab = await p.evaluate(() => document.getElementById('call-list').getAttribute('aria-labelledby'));
    log(`${lang}_R13_list_section_label`, lab === 'h-cl', lab); }
  await p.click('#cl-copy'); await p.waitForTimeout(300);
  const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  const cst = await p.textContent('#cl-status');
  log(`${lang}_copy_list`, clip.split('\n').length === 3 && /^1\. /.test(clip.split('\n')[1]) && cst.length > 5, JSON.stringify(clip));
  await axe(p, `${lang}_axe_with_list_1440`);
  await p.locator('#call-list').screenshot({ path: `r12_shots/${lang}_call_list_1440.png` });
  const firstNum = await p.evaluate(() => Number(document.querySelector('#cl-items li:first-child .cl-num').textContent));
  await p.click('#cl-items li:first-child .cl-rm');
  const rm = await p.evaluate(n => ({ n: document.querySelectorAll('#cl-items li').length, focus: document.activeElement.className, h: document.querySelector('header .cl-n').textContent, mark: !!document.querySelector('#sys-' + n + ' .cl-mark') }), firstNum);
  log(`${lang}_remove_from_list`, rm.n === 1 && rm.focus === 'cl-open' && rm.h === '(1)' && !rm.mark, JSON.stringify(rm));
  await p.click('#cl-items li:first-child .cl-rm');
  const rm2 = await p.evaluate(() => ({ empty: !document.getElementById('cl-empty').hidden, focus: document.activeElement.id }));
  log(`${lang}_remove_last_focus_heading`, rm2.empty && rm2.focus === 'h-cl', JSON.stringify(rm2));

  /* onboarding call section content */
  const oc = await p.evaluate(() => ({ steps: document.querySelectorAll('.oc-steps > li').length, ready: document.querySelectorAll('.oncall .ticks li').length,
    hs: [...document.querySelectorAll('#call-list h2, #call-list h3')].map(h => h.tagName) }));
  log(`${lang}_onboarding_call_section`, oc.steps === 3 && oc.ready === 4, JSON.stringify(oc));

  /* phone: welcome, countdown, phone bar count, list, no overflow */
  const m = await b.newContext({ viewport: { width: 360, height: 780 }, isMobile: true, hasTouch: true, timezoneId: TZ });
  const mp = await m.newPage(); mp.on('pageerror', e => errs.push(lang + ' m: ' + e.message));
  await mp.goto(B + path + '?name=Mona&call=' + encodeURIComponent(iso), { waitUntil: 'networkidle' });
  await mp.click('#sys-3 .s-open'); await mp.waitForTimeout(200); await mp.click('#cl-toggle'); await mp.keyboard.press('Escape'); await mp.waitForTimeout(200);
  const ph = await mp.evaluate(() => ({ bar: document.querySelector('#mbar .cl-n').textContent, ow: document.documentElement.scrollWidth - innerWidth,
    cdw: Math.round(document.querySelector('.cd-grid').getBoundingClientRect().width) }));
  log(`${lang}_phone_360_bar_count_no_overflow`, ph.bar === '(1)' && ph.ow <= 0, JSON.stringify(ph));
  await mp.screenshot({ path: `r12_shots/${lang}_welcome_360.png` });
  await mp.setViewportSize({ width: 390, height: 844 });
  await axe(mp, `${lang}_axe_phone_390_with_countdown_and_list`);
  await m.close();

  /* no JavaScript: no broken controls */
  const nj = await b.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const np = await nj.newPage();
  await np.goto(B + path, { waitUntil: 'networkidle' });
  const nojs = await np.evaluate(() => ({ cl: document.querySelector('.cl-box').hidden, set: document.querySelector('.cd-set').hidden, cd: document.querySelector('.cd').hidden, oc: !!document.querySelector('.oncall') }));
  log(`${lang}_no_js_hides_interactive_parts`, nojs.cl && nojs.set && nojs.cd && nojs.oc, JSON.stringify(nojs));
  { const nj2 = await np.evaluate(() => ({ head: document.querySelector('header .cl-link').hidden, bar: document.getElementById('mbar').hidden }));
    log(`${lang}_R13_no_js_hides_call_list_links`, nj2.head && nj2.bar, JSON.stringify(nj2)); }
  await nj.close();
  await ctx.close();
}
for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  for (const w of [320, 390, 768, 1440]) {
    const fc = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 800, hasTouch: w < 800 });
    const fp = await fc.newPage();
    await fp.goto(B + path, { waitUntil: 'networkidle' });
    const bot = await fp.evaluate(() => Math.round(document.getElementById('sys-1').getBoundingClientRect().bottom));
    const bar = await fp.evaluate(() => { const m = document.getElementById('mbar'); return m && !m.hidden && getComputedStyle(m).display !== 'none' ? Math.round(m.getBoundingClientRect().top) : 800; });
    log(`${lang}_R13_first_box_in_first_view_${w}`, bot <= 800, bot + ' <= 800 (phone bar top ' + bar + ')');
    if (w === 390 || w === 1440) await fp.screenshot({ path: `r12_shots/${lang}_R13_firstview_${w}.png` });
    await fc.close();
  }
}
log('no_page_errors', errs.length === 0, errs.join(' | '));
await b.close();
const failed = out.filter(o => !o.ok).length;
console.log(JSON.stringify({ total: out.length, failed }));
process.exit(failed ? 1 : 0);
