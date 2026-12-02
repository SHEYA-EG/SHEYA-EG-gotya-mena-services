// Automated audit for the Gotya site. Usage: node audit.mjs /abs/path/index.html outdir
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const { HtmlValidate } = await import('html-validate');

const [, , file, outDir, urlArg] = process.argv;
const pageUrl = urlArg || ('file://' + file);
fs.mkdirSync(outDir, { recursive: true });
const html = fs.readFileSync(file, 'utf8');
const report = { file, bytes: Buffer.byteLength(html), when: new Date().toISOString(), checks: {} };
const pass = (k, ok, detail) => { report.checks[k] = { ok, detail }; };

// 1. HTML validity
const hv = new HtmlValidate({ extends: ['html-validate:recommended'], rules: {
  'no-inline-style': 'off', 'long-title': 'off', 'no-trailing-whitespace': 'off', 'prefer-native-element': 'off',
  'attribute-boolean-style': 'off', 'void-style': 'off', 'no-raw-characters': 'off', 'element-required-attributes': 'error',
  'wcag/h63': 'off', 'heading-level': 'off', 'tel-non-breaking': 'off', 'attribute-empty-style': 'off', 'svg-focusable': 'off' } });
const hvr = await hv.validateString(html);
const hvMsgs = hvr.results.flatMap(r => r.messages.map(m => `${m.line}:${m.column} [${m.ruleId}] ${m.message}`));
pass('html_validate', hvr.valid, hvMsgs.slice(0, 40));

// 2. Static text scans
const text = html.replace(/<script[\s\S]*?<\/script>/g, s => s).replace(/<[^>]+>/g, ' ');
const banned = ['should work', 'probably fine', 'likely correct', 'i believe this handles', 'this should be sufficient', 'temporary fix', 'quick patch', 'mostly done', 'basically complete', 'TODO', 'lorem', 'REVISE', 'TBD'];
const hits = banned.filter(w => html.includes(w) || text.toLowerCase().includes(w.toLowerCase()) && w === w.toLowerCase());
pass('banned_words', hits.length === 0, hits);
const secretPats = [/sk-[A-Za-z0-9]{20,}/, /AKIA[0-9A-Z]{16}/, /AIza[0-9A-Za-z\-_]{35}/, /ghp_[A-Za-z0-9]{36}/, /xox[baprs]-[A-Za-z0-9-]+/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\./];
const sec = secretPats.filter(r => r.test(html)).map(String);
pass('secret_scan', sec.length === 0, sec);
const aiCount = (text.match(/\bAI\b/g) || []).length;
const words = text.split(/\s+/).filter(Boolean).length;
pass('ai_density_info', true, { ai_mentions_visible_text_approx: aiCount, words });
const fakeProof = /(testimonial|★★★★★|trusted by \d|\d+\+? (clients|businesses) (served|trust))/i.test(text);
pass('no_invented_proof', !fakeProof, fakeProof ? 'pattern found' : 'none');
const extHosts = [...new Set([...html.matchAll(/(?:src|href)="(https?:\/\/[^"/]+)/g)].map(m => m[1]))];
pass('external_hosts_info', true, extHosts);

// 3. Browser checks
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy: (process.argv[4] || '').startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined });
const widths = [360, 390, 768, 1024, 1440];
const overflow = {}, consoleErrs = [];
for (const w of widths) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const page = await ctx.newPage();
  page.on('console', m => { if (m.type() === 'error') consoleErrs.push(`${w}px: ${m.text()}`); });
  page.on('pageerror', e => consoleErrs.push(`${w}px pageerror: ${e.message}`));
  await page.goto(pageUrl, { waitUntil: 'load' });
  await page.waitForTimeout(2500);
  overflow[w] = await page.evaluate(() => {
    const W = document.documentElement.clientWidth, bad = [];
    for (const el of document.querySelectorAll('body *')) {
      if (el.closest('#catch,.stack-wrap,#ind-tabs')) continue;
      const r = el.getBoundingClientRect();
      if (r.width && (r.right > W + 1 || r.left < -1)) bad.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''}.${el.className}`.slice(0, 80));
    }
    return { scrollW: document.documentElement.scrollWidth, W, bad: bad.slice(0, 10) };
  });
  await page.screenshot({ path: path.join(outDir, `full-${w}.png`), fullPage: true });
  await page.screenshot({ path: path.join(outDir, `fold-${w}.png`) });
  if (w === 1440 || w === 390) {
    await page.addScriptTag({ content: axeSrc });
    const ax = await page.evaluate(async () => {
      const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } });
      return r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, help: v.help, targets: v.nodes.slice(0, 4).map(n => n.target.join(' ')) }));
    });
    report.checks[`axe_${w}`] = { ok: ax.filter(v => ['critical', 'serious'].includes(v.impact)).length === 0, detail: ax };
  }
  if (w === 1440) {
    // functional checks
    const fx = await page.evaluate(async () => {
      const out = {}, vis = () => [...document.querySelectorAll('#sys-grid>li')].filter(l => !l.hidden);
      out.total_rows = document.querySelectorAll('#sys-grid>li').length;
      out.no_filters_or_search = !document.querySelector('#sys-q, [data-filter], #sys-count, #sys-empty, #sys-tools');
      out.all_visible = vis().length;
      out.agents = document.querySelectorAll('#ag-grid > li').length;
      out.ai_examples = document.querySelectorAll('.ai-card').length;
      out.conn_groups = document.querySelectorAll('.c-card').length;
      out.anchors_missing = [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.querySelector(h));
      out.book_links = [...new Set([...document.querySelectorAll('a.btn')].map(a => a.getAttribute('href')))];
      out.ext_links = [...document.querySelectorAll('a[href^="http"]')].map(a => a.href);
      out.fonts_loaded = [...document.fonts].filter(f => f.status === 'loaded').map(f => f.family + ' ' + f.weight);
      return out;
    });
    report.checks.functional = { ok: fx.total_rows === 27 && fx.no_filters_or_search && fx.all_visible === 27 && fx.agents === 8 && fx.anchors_missing.length === 0 && fx.ai_examples === 7, detail: fx };
    // reduced motion
    const ctx2 = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
    const p2 = await ctx2.newPage(); await p2.goto(pageUrl); await p2.waitForTimeout(1200);
    await p2.screenshot({ path: path.join(outDir, 'reduced-motion-1440.png') });
    const anims = await p2.evaluate(() => document.getAnimations().length);
    report.checks.reduced_motion = { ok: anims === 0, detail: { running_animations: anims } };
    await ctx2.close();
    // dark scheme
    const ctx3 = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'dark' });
    const p3 = await ctx3.newPage(); await p3.goto(pageUrl); await p3.waitForTimeout(1200);
    await p3.screenshot({ path: path.join(outDir, 'dark-full-1440.png'), fullPage: true });
    await p3.addScriptTag({ content: axeSrc });
    const axd = await p3.evaluate(async () => (await axe.run(document, { runOnly: { type: 'rule', values: ['color-contrast'] } })).violations.map(v => ({ id: v.id, n: v.nodes.length, targets: v.nodes.slice(0, 6).map(n => n.target.join(' ')) })));
    report.checks.axe_dark_contrast = { ok: axd.length === 0, detail: axd };
    await ctx3.close();
  }
  await ctx.close();
}
pass('no_horizontal_overflow', Object.values(overflow).every(o => o.scrollW <= o.W && o.bad.length === 0), overflow);
pass('console_errors', consoleErrs.length === 0, consoleErrs.slice(0, 20));
await browser.close();

const failed = Object.entries(report.checks).filter(([, v]) => !v.ok).map(([k]) => k);
report.summary = { total: Object.keys(report.checks).length, failed };
fs.writeFileSync(path.join(outDir, 'audit-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
for (const [k, v] of Object.entries(report.checks)) console.log((v.ok ? 'PASS ' : 'FAIL ') + k + (v.ok ? '' : ' :: ' + JSON.stringify(v.detail).slice(0, 900)));
