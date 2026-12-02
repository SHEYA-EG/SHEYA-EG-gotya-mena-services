import { chromium } from 'playwright';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const log = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const p = await b.newPage(); await p.goto(B + path, { waitUntil: 'networkidle' });
  const t = await p.evaluate(() => ({ ai: document.getElementById('ai').innerText, ag: document.getElementById('agents').innerText, cl: document.querySelector('#call-list .cl-box .lede').textContent }));
  const S1 = lang === 'en' ? /Review replies wait for your approval before they are posted, unless you choose automatic replies for some reviews\./ : /تنتظر الردود على التقييمات موافقتك قبل نشرها، إلا إذا اخترت الرد التلقائي على بعض التقييمات\./;
  log(`${lang}_S1_review_rule_matches_agents`, S1.test(t.ai));
  log(`${lang}_S2_email_example_has_unsubscribe`, lang === 'en' ? /explicitly agreed to receive it, with this month's new pieces and an unsubscribe link/.test(t.ag) : /وافقوا صراحةً على تلقيها، مع القطع الجديدة لهذا الشهر ورابط لإلغاء الاشتراك/.test(t.ag));
  if (lang === 'ar') log('ar_N1_days', /كل يوم أحد/.test(t.ag) && /كل يوم اثنين/.test(t.ag) && !/كل أحد |كل اثنين /.test(t.ag));
  if (lang === 'ar') log('ar_N2_wording', /فيجيب عن سؤال عن أيام عمل طبيب الأطفال/.test(t.ag) && /ويردّ كل وكيل/.test(t.ag) && /تعبئة نموذج/.test(t.ag) && !/يردّان/.test(t.ag));
  if (lang === 'en') log('en_N10_N2_wording', /pediatrician's working days/.test(t.ag) && /form submission/.test(t.ag) && !/paediatrician/.test(t.ag));
  log(`${lang}_N6_call_list_lede_names_agents`, lang === 'en' ? /systems and AI agents/.test(t.cl) : /أنظمة ووكلاء ذكاء اصطناعي/.test(t.cl), t.cl);
  const js = await p.evaluate(async () => { const s = [...document.scripts].find(x => /services\.[0-9a-f]{10}\.js/.test(x.src)); return (await fetch(s.src)).text(); });
  log(`${lang}_N11_js_comments_no_highlevel_or_filter`, !/HighLevel|filter and search/.test(js));
  await p.close();
}
await b.close();
