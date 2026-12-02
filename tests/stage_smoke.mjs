import { chromium } from 'playwright';
const [S, share] = process.argv.slice(2);
const log = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy: { server: process.env.HTTPS_PROXY } });
for (const w of [390, 1440]) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, isMobile: w < 800, hasTouch: w < 800 });
  const p = await c.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error' && !/vercel\.live|feedback/.test(m.text())) errs.push(m.text()); });
  await p.goto(S + '/?_vercel_share=' + share, { waitUntil: 'networkidle' });
  log(`${w}_home_loads`, (await p.title()).length > 0 && (await p.locator('header').count()) > 0, await p.title());
  for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
    await p.goto(S + path + '?name=Ahmed&call=' + encodeURIComponent(new Date(Date.now() + 2 * 864e5).toISOString()), { waitUntil: 'networkidle' });
    const r = await p.evaluate(() => ({ plus: document.querySelectorAll('#sys-grid .s-add, #ag-grid .s-add').length, robots: document.querySelector('meta[name=robots]').content, hi: document.querySelector('[data-w="hi"]').textContent, cd: !document.querySelector('#welcome .cd').hidden }));
    await p.click('#sys-2 .s-add');
    await p.click('#sys-5 .s-open'); await p.waitForTimeout(200);
    const d = await p.evaluate(() => ({ open: document.getElementById('sys-dlg').open, tog: document.getElementById('cl-toggle').textContent, n: document.querySelector('.cl-n').textContent }));
    await p.keyboard.press('Escape');
    log(`${w}_${lang}_services_works`, r.plus === 35 && r.robots === 'noindex' && /Ahmed/.test(r.hi) && r.cd && d.open && d.n === '(1)', JSON.stringify({ ...r, ...d }));
    await p.evaluate(() => localStorage.clear());
  }
  log(`${w}_no_console_errors`, errs.length === 0, errs.join(' | '));
  await c.close();
}
await b.close();
