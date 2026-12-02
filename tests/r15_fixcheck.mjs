import { chromium } from 'playwright';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const out = []; const log = (k, ok, d = '') => { out.push({ k, ok }); console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : '')); };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
const errs = [];
async function page(path, w = 1440) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(path + ': ' + e.message));
  await p.goto(B + path, { waitUntil: 'networkidle' }); return p;
}
const vis = p => p.$$eval('#sys-grid > li', els => els.filter(e => !e.hidden).length);
const chips = (p, n) => p.$$eval(`#sys-${n} .s-chips li`, l => l.map(x => x.textContent.trim()));
for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const p = await page(path);
  const html = await p.content(); const text = await p.evaluate(() => document.body.innerText);
  log(`${lang}_27_cards`, (await p.$$eval('#sys-grid > li', l => l.length)) === 27);
  log(`${lang}_no_square`, !/Square/.test(text), 'Square mentions: ' + (text.match(/Square/g) || []).length);
  log(`${lang}_no_checkout_buttons`, !/checkout buttons|أزرار إتمام الشراء/.test(text));
  log(`${lang}_no_DM_comment_capture`, !/DM and comment lead capture|التقاط العملاء المحتملين من الرسائل الخاصة/.test(text));
  const c18 = await chips(p, 18), c1 = await chips(p, 1), c26 = await chips(p, 26);
  log(`${lang}_18_chips`, c18.length === 5 && !c18.includes('TikTok') && !c18.includes('LinkedIn'), c18.join(' / '));
  log(`${lang}_1_no_whatsapp`, !c1.includes('WhatsApp'), c1.join(' / '));
  log(`${lang}_26_google_reviews_only`, !c26.some(x => /Facebook/.test(x) && /review|تقييم/i.test(x)), c26.join(' / '));
  const coex = lang === 'en' ? /including group chats, broadcast lists and calls, and one number can be connected per account/ : /منها المجموعات وقوائم البث والمكالمات، ويمكن ربط رقم واحد فقط بكل حساب/;
  log(`${lang}_coexistence_limits`, (text.match(coex) || []).length >= 1 && (html.match(new RegExp(coex.source, 'g')) || []).length === 2);
  if (lang === 'en') { const bad = [...text.matchAll(/[^.?\n]*\bagreed to (hear|receive)[^.?\n]*/g)].map(x => x[0].trim()).filter(s => !/explicitly agreed|never agreed/.test(s)); log('en_consent_wording', bad.length === 0, bad.join(' || ')); }
  else { const bad = [...text.matchAll(/[^.؟\n]*وافق(?:وا|ت)? على تلقي[^.؟\n]*/g)].map(x => x[0].trim()).filter(s => !/لم يوافقوا/.test(s)); log('ar_consent_wording', bad.length === 0, bad.join(' || ')); }
  for (const n of [3, 7, 8, 9, 14, 15, 17, 19, 20, 22, 24, 25]) { const t = await p.$eval('#sys-' + n, e => e.textContent); log(`${lang}_R5_consent_card_${n}`, lang === 'en' ? /explicitly agreed/.test(t) : /وافق(?:وا|ت)? صراحةً/.test(t)); }
  for (const n of [7, 8, 9, 14, 15, 17, 22, 24, 25]) { await p.click('#sys-' + n + ' .s-open'); const v = await p.$eval('#sys-dlg', e => e.innerText); await p.keyboard.press('Escape'); log(`${lang}_R7_dialog_consent_card_${n}`, lang === 'en' ? /explicitly agreed/.test(v) : /وافق(?:وا|ت)? صراحةً/.test(v), 'text a visitor sees after clicking'); }
  { const v = await p.evaluate(() => document.querySelector('#connections') ? document.querySelector('#connections').innerText : document.body.innerText); log(`${lang}_R6_shopify_consent`, lang === 'en' ? /abandoned checkouts start a follow-up to customers who explicitly agreed/.test(v) : /قبل إتمامه، إذا وافق صراحةً/.test(v)); }
  { const t = await p.evaluate(() => document.body.innerText); const n = (t.match(/We test Arabic replies and Arabic calls|ونختبر الردود والمكالمات باللغة العربية/g) || []).length; log(`${lang}_R6_arabic_note_once`, n === 1, n + ' occurrences'); }
  { const t15 = await p.$eval('#sys-15', e => e.textContent); log(`${lang}_R2_card15_consent`, lang === 'en' ? /explicitly agreed/.test(t15) : /وافقوا صراحةً/.test(t15)); }
  { const t12 = await p.$eval('#sys-12', e => e.textContent); log(`${lang}_S4_card12_arabic_test`, lang === 'en' ? /We test Arabic calls/.test(t12) : /نختبر المكالمات باللغة العربية/.test(t12)); }
  await p.close();
  const m = await page(path, 390);
  const th = await m.evaluate(() => { const t = document.querySelector('.c-ai th'); const r = t.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), tw: Math.round(t.closest('table').getBoundingClientRect().width) }; });
  log(`${lang}_N4_ai_table_390`, th.w >= th.tw - 2, JSON.stringify(th));
  await m.evaluate(() => document.querySelector('.c-ai').scrollIntoView());
  await m.screenshot({ path: `r3_fix/${lang}_ai_table_390.png` });
  const c = await m.$('#sys-18'); await c.scrollIntoViewIfNeeded(); await c.screenshot({ path: `r3_fix/${lang}_card18_390.png` });
  await m.close();
}
log('no_page_errors', errs.length === 0, errs.join(' | '));
await browser.close();
const f = out.filter(o => !o.ok).length; console.log(JSON.stringify({ total: out.length, failed: f })); process.exit(f ? 1 : 0);
