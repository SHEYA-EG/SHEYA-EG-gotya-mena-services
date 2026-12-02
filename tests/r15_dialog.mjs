import { chromium } from 'playwright';
import fs from 'node:fs';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const axeSrc = fs.readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const out = []; const log = (k, ok, d = '') => { out.push({ k, ok }); console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : '')); };
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
const errs = [];
for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(lang + ': ' + e.message));
  await p.goto(B + path, { waitUntil: 'networkidle' });
  { const r = await p.evaluate(() => ({ first: document.querySelector('main').firstElementChild.id, h1: [...document.querySelectorAll('h1')].map(h => h.id), hero: !!document.querySelector('.s-hero') }));
    log(`${lang}_R9_page_starts_with_systems`, r.first === 'systems' && r.h1.length === 1 && r.h1[0] === 'h-sys' && !r.hero, JSON.stringify(r)); }
  { const html = await p.content(); const old = ['A plumbing company, a missed call', 'sorry we missed your call at the plumbing company', 'the plumbing company you just called', "the clinic's AI assistant", 'A home-cleaning company,', 'A gym, a former member', 'شركة سباكة، مكالمة فائتة', 'مساعد الذكاء الاصطناعي في العيادة'].filter(t => html.includes(t));
    const sample = await p.$$eval('#sys-grid .s-ex .ex-ctx', l => l.length); const named = await p.$$eval('#sys-grid .s-ex .ex-ctx', l => l.filter(x => /[,،]/.test(x.textContent.split('.')[0])).length);
    log(`${lang}_R9_examples_personalized`, old.length === 0 && sample === 27 && named === 27, JSON.stringify({ old, sample, named })); }
  { const html = await p.content(); const real = ['Nasim Air', 'نسيم للتكييف', 'Silk Skin', 'Raqam Accounting', 'رقم للمحاسبة', 'Sakan Real', 'سكن للعقارات', 'Sanabel', 'سنابل', 'Basma Dental', 'بسمة لطب', 'سهم للسيارات', 'Sahm Motors', 'لمعة لتنظيف', 'Lamaa', 'Rosa Beauty', 'صالون روزا', 'Mabsam', 'مبسم', 'Sijil', 'سجل للمحاسبة', 'Sufra Kitchen', 'سفرة للطبخ', 'Shams Car', 'شمس للعناية', 'Rihana', 'ريحانة', 'Diyar Renovation', 'ديار للتجديد', 'Manzil Properties', 'منزل للعقارات', 'Nuqta', 'نقطة للعناية', 'Raqraq', 'رقراق', 'Zukhruf', 'زخرف', 'Mithqal', 'مثقال', 'Kaffa', 'كفّة'].filter(t => html.includes(t));
    log(`${lang}_R10_no_real_business_names`, real.length === 0, JSON.stringify(real)); }
  if (lang === 'ar') { const html = await p.content(); const f = (html.match(/>العميلة/g) || []).length;
    log('ar_R11_female_customer_label', f >= 7, String(f)); }
  for (const w of [390, 1440]) { await p.setViewportSize({ width: w, height: 900 }); await p.addScriptTag({ content: axeSrc });
    const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(x => x.id + ':' + x.nodes.length));
    log(`${lang}_R10_axe_default_page_${w}_incl_best_practice`, v.length === 0, v.join(',')); }
  await p.setViewportSize({ width: 1440, height: 900 });
  log(`${lang}_tiles_class`, await p.$eval('#sys-grid', g => g.classList.contains('tiles')));
  log(`${lang}_3_columns_1440`, (await p.$eval('#sys-grid', g => getComputedStyle(g).gridTemplateColumns.split(' ').length)) === 3);
  log(`${lang}_details_hidden_in_boxes`, await p.$$eval('#sys-grid .s-full', l => l.every(x => getComputedStyle(x).display === 'none')));
  let bad = [];
  for (let n = 1; n <= 27; n++) {
    await p.click(`#sys-${n} .s-open`);
    const r = await p.evaluate(n => {
      const d = document.querySelector('#sys-dlg'), li = document.getElementById('sys-' + n);
      return { open: d.open, title: d.querySelector('#sys-dlg-h').textContent === li.querySelector('.s-open').textContent,
        ex: d.querySelectorAll('.chat li').length, res: !!d.querySelector('.ai-res'), how: d.querySelectorAll('ol li').length,
        inc: d.querySelectorAll('.ticks li').length, chips: d.querySelectorAll('.s-chips li').length, hash: location.hash,
        focus: document.activeElement && document.activeElement.id };
    }, n);
    if (!(r.open && r.title && r.ex >= 1 && r.res && r.how >= 3 && r.inc >= 3 && r.chips >= 1 && r.hash === '#sys-' + n && r.focus === 'sys-dlg-h')) bad.push(n + ':' + JSON.stringify(r));
    await p.keyboard.press('Escape'); await p.waitForTimeout(80);
    const after = await p.evaluate(n => ({ open: document.querySelector('#sys-dlg').open, focus: document.activeElement.closest('li') && document.activeElement.closest('li').id, hash: location.hash }), n);
    if (after.open || after.focus !== 'sys-' + n || after.hash !== '') bad.push(n + ' close:' + JSON.stringify(after));
  }
  log(`${lang}_all_27_open_with_example_and_close`, bad.length === 0, bad.slice(0, 3).join(' | '));
  { let miss = []; for (let n = 10; n <= 16; n++) { await p.click(`#sys-${n} .s-open`); if (!(await p.$('#sys-dlg .ex-note'))) miss.push(n); await p.keyboard.press('Escape'); await p.waitForTimeout(60); }
    let extra = []; for (const n of [1, 8, 27]) { await p.click(`#sys-${n} .s-open`); if (await p.$('#sys-dlg .ex-note')) extra.push(n); await p.keyboard.press('Escape'); await p.waitForTimeout(60); }
    log(`${lang}_arabic_note_in_ai_panels_only`, miss.length === 0 && extra.length === 0, JSON.stringify({ miss, extra })); }
  // next / previous, and the first and last
  await p.click('#sys-1 .s-open');
  log(`${lang}_prev_disabled_on_first`, await p.$eval('[data-step="-1"]', x => x.disabled));
  await p.click('[data-step="1"]');
  log(`${lang}_next_goes_to_2`, (await p.evaluate(() => location.hash)) === '#sys-2');
  await p.keyboard.press('Escape');
  await p.click('#sys-27 .s-open');
  log(`${lang}_next_disabled_on_last`, await p.$eval('[data-step="1"]', x => x.disabled));
  await p.click('#sys-dlg [data-dlg-close]'); await p.waitForTimeout(80);
  log(`${lang}_close_button`, !(await p.$eval('#sys-dlg', d => d.open)));
  // backdrop click closes
  await p.click('#sys-5 .s-open'); await p.mouse.click(5, 5); await p.waitForTimeout(80);
  log(`${lang}_backdrop_closes`, !(await p.$eval('#sys-dlg', d => d.open)));
  // axe with the dialog open
  await p.click('#sys-12 .s-open'); await p.addScriptTag({ content: axeSrc });
  const ax = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(v => v.id + ':' + v.nodes.length));
  log(`${lang}_axe_dialog_open_1440`, ax.length === 0, ax.join(','));
  await p.screenshot({ path: `shots/${lang}_dlg12_1440.png` });
  await ctx.close();
  // deep link
  const c2 = await b.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); p2.on('pageerror', e => errs.push(lang + ' deep: ' + e.message));
  await p2.goto(B + path + '#sys-18', { waitUntil: 'networkidle' });
  await p2.waitForTimeout(300);
  log(`${lang}_deep_link_focus_in_dialog`, (await p2.evaluate(() => document.activeElement && document.activeElement.id)) === 'sys-dlg-h');
  log(`${lang}_deep_link_opens_18`, await p2.evaluate(() => document.querySelector('#sys-dlg').open && document.querySelector('#sys-dlg-h').textContent.replace(/­/g, '') === document.querySelector('#sys-18 .s-open').textContent.replace(/­/g, '')));
  const full = await p2.evaluate(() => { const d = document.querySelector('#sys-dlg').getBoundingClientRect(); return { w: Math.round(d.width), h: Math.round(d.height) }; });
  log(`${lang}_dialog_full_screen_390`, full.w === 390 && full.h === 844, JSON.stringify(full));
  await p2.addScriptTag({ content: axeSrc });
  const ax2 = await p2.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(v => v.id + ':' + v.nodes.length));
  log(`${lang}_axe_dialog_open_390`, ax2.length === 0, ax2.join(','));
  const ov = await p2.evaluate(() => document.querySelector('.dlg-body').scrollWidth <= document.querySelector('.dlg-body').clientWidth);
  log(`${lang}_dialog_no_overflow_390`, ov);
  await c2.close();
  // three a row and no overflow on small phones
  for (const w of [320, 340, 360, 390, 768]) {
    const c3 = await b.newContext({ viewport: { width: w, height: 800 } }); const p3 = await c3.newPage();
    await p3.goto(B + path, { waitUntil: 'networkidle' });
    const r = await p3.evaluate(() => ({ cols: getComputedStyle(document.querySelector('#sys-grid')).gridTemplateColumns.split(' ').length,
      over: document.documentElement.scrollWidth > innerWidth,
      clip: [...document.querySelectorAll('#sys-grid .s-name')].filter(h => h.scrollWidth > h.clientWidth + 1).map(h => h.textContent),
      split: (() => { const bad = []; const wide = innerWidth > 700;
        document.querySelectorAll('#sys-grid .s-open').forEach(a => { const t = a.firstChild; if (!t) return; const txt = t.textContent; let i = 0;
          for (const m of txt.matchAll(/[^\s-]+/g)) { const word = m[0]; const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + word.length);
            const lines = new Set([...r.getClientRects()].map(x => Math.round(x.top))).size;
            if (lines > 1 && (wide || !word.includes('\u00AD'))) bad.push(word.replace(/\u00AD/g, '')); } }); return bad; })() }));
    log(`${lang}_${w}_three_a_row_no_overflow_no_split_words`, r.cols === 3 && !r.over && r.clip.length === 0 && r.split.length === 0, JSON.stringify(r));
    await c3.close();
  }
}
log('no_page_errors', errs.length === 0, errs.join(' | '));
await b.close();
const f = out.filter(o => !o.ok).length; console.log(JSON.stringify({ total: out.length, failed: f })); process.exit(f ? 1 : 0);
