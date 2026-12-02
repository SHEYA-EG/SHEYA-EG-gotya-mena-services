// Round 14: +/check button on every box, and the hidden "Send my list" placeholder. Usage: node r14_box.mjs [baseURL]
import { chromium } from 'playwright';
import fs from 'node:fs';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const axeSrc = fs.readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const log = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
fs.mkdirSync('r14_shots', { recursive: true });
const SHY = String.fromCharCode(173);
const S = {
  en: { lede: 'Beyond the 27 systems: AI agents that post, research, write and build for you. Press + to add any of them to your call list.', label: n => `Add ${n} to my call list`,
        add: 'Add to my call list', rm: 'Remove from my call list', send: 'Send my list to our team', sending: 'Sending your list…',
        sent: 'Sent to our team.', fail: "Couldn't send your list. Use Copy list and send it to us." },
  ar: { lede: 'إلى جانب الأنظمة الـ27: وكلاء ذكاء اصطناعي ينشرون ويبحثون ويكتبون ويبنون لك. اضغط + لإضافة أي منهم إلى قائمة مكالمتك.', label: n => `أضف ${n} إلى قائمة مكالمتي`,
        add: 'أضف إلى قائمة مكالمتي', rm: 'احذفه من قائمة مكالمتي', send: 'أرسل قائمتي إلى فريقنا', sending: 'جارٍ إرسال القائمة…',
        sent: 'أُرسلت القائمة إلى فريقنا.', fail: 'تعذّر إرسال القائمة. انسخها وأرسلها إلينا.' } };
const lum = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
const ratio = (a, c) => { const x = lum(a), y = lum(c); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const axe = async (p, tag) => { await p.addScriptTag({ content: axeSrc });
  const v = await p.evaluate(async () => (await axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(x => x.id + ':' + x.nodes.length));
  log(tag, v.length === 0, v.join(',')); };
const state = p => p.evaluate(() => ({
  pressed: [...document.querySelectorAll('.s-add')].filter(x => x.getAttribute('aria-pressed') === 'true').map(x => +x.closest('li').id.slice(4)),
  onList: [...document.querySelectorAll('#sys-grid > li.on-list')].map(x => +x.id.slice(4)),
  items: [...document.querySelectorAll('#cl-items .cl-open')].map(x => x.textContent),
  head: document.querySelector('header .cl-n').textContent, bar: (document.querySelector('#mbar .cl-n') || {}).textContent,
  dlg: document.getElementById('sys-dlg').open, hash: location.hash, stored: localStorage.getItem('gx_list') }));

for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const T = S[lang], errs = [];
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(B + path, { waitUntil: 'networkidle' });
  // structure
  const st = await p.evaluate(SHY => [...document.querySelectorAll('#sys-grid > li')].map(li => { const a = li.querySelector('.s-add');
    return { id: li.id, has: !!a, type: a && a.type, pressed: a && a.getAttribute('aria-pressed'), label: a && a.getAttribute('aria-label'),
      name: li.querySelector('.s-open').textContent.split(SHY).join(''), afterName: a && a.previousElementSibling === li.querySelector('.s-name'), n: li.querySelectorAll('.s-add').length }; }), SHY);
  log(`${lang}_27_box_buttons`, st.length === 27 && st.every(x => x.has && x.n === 1 && x.type === 'button' && x.pressed === 'false' && x.afterName), st.filter(x => !x.has).map(x => x.id).join(','));
  log(`${lang}_box_button_labels_name_the_system`, st.every(x => x.label === T.label(x.name)) && new Set(st.map(x => x.label)).size === 27, st[0].label + ' | ' + st[26].label);
  log(`${lang}_no_old_marker`, await p.evaluate(() => !document.querySelector('.cl-mark') && !document.querySelector('[aria-describedby^="clm-"]')));
  const lede = await p.evaluate(() => document.querySelector('#agents .lede') && document.querySelector('#agents .lede').textContent.trim());
  log(`${lang}_lede_explains_plus`, lede === T.lede, lede);
  // click adds without opening the panel
  const h0 = await p.evaluate(() => location.hash);
  await p.click('#sys-3 .s-add');
  let s1 = await state(p);
  log(`${lang}_plus_adds_without_opening`, s1.pressed.join() === '3' && s1.onList.join() === '3' && s1.items.length === 1 && s1.head === '(1)' && !s1.dlg && s1.hash === h0 && s1.stored === '[3]', JSON.stringify(s1));
  log(`${lang}_title_follows_state`, await p.evaluate(([a, r]) => document.querySelector('#sys-3 .s-add').title === r && document.querySelector('#sys-4 .s-add').title === a, [T.add, T.rm]));
  await p.click('#sys-3 .s-add');
  s1 = await state(p);
  log(`${lang}_plus_again_removes`, s1.pressed.length === 0 && s1.onList.length === 0 && s1.items.length === 0 && s1.head === '(0)' && !s1.dlg && s1.stored === '[]', JSON.stringify(s1));
  // keyboard: Enter and Space, focus stays on the button
  await p.focus('#sys-4 .s-add'); await p.keyboard.press('Enter');
  let k = await p.evaluate(() => ({ pr: document.querySelector('#sys-4 .s-add').getAttribute('aria-pressed'), f: document.activeElement === document.querySelector('#sys-4 .s-add'), dlg: document.getElementById('sys-dlg').open }));
  await p.keyboard.press('Space');
  const k2 = await p.evaluate(() => ({ pr: document.querySelector('#sys-4 .s-add').getAttribute('aria-pressed'), f: document.activeElement === document.querySelector('#sys-4 .s-add'), dlg: document.getElementById('sys-dlg').open }));
  log(`${lang}_keyboard_enter_space_toggle_focus_stays`, k.pr === 'true' && k.f && !k.dlg && k2.pr === 'false' && k2.f && !k2.dlg, JSON.stringify([k, k2]));
  // tab order: link, then its button
  await p.focus('#sys-5 .s-open'); await p.keyboard.press('Tab');
  log(`${lang}_tab_from_name_reaches_its_button`, await p.evaluate(() => document.activeElement === document.querySelector('#sys-5 .s-add')));
  // sync with the panel both ways
  await p.click('#sys-6 .s-add');
  await p.click('#sys-6 .s-open'); await p.waitForTimeout(200);
  const pt = await p.textContent('#cl-toggle');
  await p.click('#cl-toggle');
  const afterPanel = await state(p);
  await p.click('#cl-toggle');
  const afterPanel2 = await state(p);
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  log(`${lang}_panel_and_box_stay_in_sync`, pt === T.rm && afterPanel.pressed.length === 0 && afterPanel2.pressed.join() === '6' && afterPanel2.head === '(1)', JSON.stringify({ pt, a: afterPanel.pressed, b: afterPanel2.pressed }));
  // remove from the list section clears the box
  await p.click('#cl-items .cl-rm');
  const afterRm = await state(p);
  log(`${lang}_remove_in_list_clears_box`, afterRm.pressed.length === 0 && afterRm.onList.length === 0, JSON.stringify(afterRm.pressed));
  // persistence
  for (const n of [9, 2, 14]) await p.click(`#sys-${n} .s-add`);
  await p.reload({ waitUntil: 'networkidle' });
  const re = await state(p);
  log(`${lang}_saved_after_reload_in_order`, re.pressed.sort((a, c) => a - c).join() === '2,9,14' && re.stored === '[9,2,14]' && re.items.length === 3, JSON.stringify(re));
  await axe(p, `${lang}_axe_1280_with_buttons_light`);
  await p.emulateMedia({ colorScheme: 'dark' });
  await axe(p, `${lang}_axe_1280_with_buttons_dark`);
  // contrast of the button against the box, light and dark
  for (const scheme of ['light', 'dark']) {
    await p.emulateMedia({ colorScheme: scheme });
    const c = await p.evaluate(() => { const g = (s, pr) => getComputedStyle(document.querySelector(s), pr);
      return { bg: g('#sys-1').backgroundColor, offB: g('#sys-1 .s-add').borderTopColor, offG: g('#sys-1 .s-add', '::before').color, offF: g('#sys-1 .s-add').backgroundColor,
        bgOn: g('#sys-2').backgroundColor, onF: g('#sys-2 .s-add').backgroundColor, onG: g('#sys-2 .s-add', '::before').color }; });
    const r = { border: ratio(c.offB, c.bg), plus: ratio(c.offG, c.offF), fill: ratio(c.onF, c.bgOn), check: ratio(c.onG, c.onF) };
    log(`${lang}_button_contrast_${scheme}`, r.border >= 3 && r.plus >= 3 && r.fill >= 3 && r.check >= 3, Object.entries(r).map(([k2, v]) => k2 + ' ' + v.toFixed(2)).join(', '));
  }
  await p.emulateMedia({ colorScheme: 'light' });
  log(`${lang}_no_console_errors`, errs.length === 0, errs.join(' | '));
  await ctx.close();

  // size, hit target, no overlap with number, group or name, at four widths
  for (const w of [320, 390, 768, 1440]) {
    const c2 = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 800, hasTouch: w < 800 });
    const q = await c2.newPage();
    await q.goto(B + path, { waitUntil: 'networkidle' });
    const r = await q.evaluate(() => {
      const hit = (a, x, y) => { const e = document.elementFromPoint(x, y); return e === a || a.contains(e); };
      const ov = (a, c) => !(a.right <= c.left || c.right <= a.left || a.bottom <= c.top || c.bottom <= a.top);
      const bad = [], small = [], miss = [];
      for (const li of document.querySelectorAll('#sys-grid > li')) {
        li.scrollIntoView({ block: 'center', behavior: 'instant' });
        const a = li.querySelector('.s-add'), ar = a.getBoundingClientRect();
        if (ar.width < 24 || ar.height < 24) small.push(li.id + ' ' + ar.width + 'x' + ar.height);
        if (!hit(a, ar.left + ar.width / 2, ar.top + ar.height / 2)) miss.push(li.id);
        for (const s of ['.s-num', '.s-grp', '.s-name']) { const e = li.querySelector(s); if (getComputedStyle(e).display === 'none') continue;
          const er = e.firstChild && e.firstChild.nodeType === 1 ? e.firstChild.getBoundingClientRect() : (() => { const rg = document.createRange(); rg.selectNodeContents(e); return rg.getBoundingClientRect(); })();
          if (ov(ar, er)) bad.push(li.id + s); }
        if (!li.contains(a) || ar.right > li.getBoundingClientRect().right + 0.5 || ar.left < li.getBoundingClientRect().left - 0.5) bad.push(li.id + ' outside');
      }
      return { bad, small, miss };
    });
    log(`${lang}_${w}_buttons_24px_hit_no_overlap`, !r.bad.length && !r.small.length && !r.miss.length, JSON.stringify(r).slice(0, 300));
    if (w === 320 || w === 768) { await q.evaluate(() => window.scrollTo(0, document.getElementById('sys-grid').getBoundingClientRect().top + scrollY - 20)); await q.screenshot({ path: `r14_shots/${lang}_grid_${w}.png` }); }
    if (w === 390) { await q.click('#sys-1 .s-add'); const s2 = await state(q); log(`${lang}_390_tap_adds_and_phone_bar_counts`, s2.pressed.join() === '1' && s2.bar === '(1)' && !s2.dlg, JSON.stringify({ p: s2.pressed, bar: s2.bar })); }
    await c2.close();
  }

  // no JavaScript: no buttons, nothing to send
  const nj = await b.newContext({ javaScriptEnabled: false });
  const np = await nj.newPage(); await np.goto(B + path);
  const n = await np.evaluate(() => ({ btn: document.querySelectorAll('.s-add').length, send: document.getElementById('cl-send').hidden }));
  log(`${lang}_no_js_no_buttons_send_hidden`, n.btn === 0 && n.send, JSON.stringify(n));
  await nj.close();

  // send placeholder: off by default
  const d0 = await b.newContext(); const dp = await d0.newPage();
  await dp.goto(B + path, { waitUntil: 'networkidle' });
  await dp.click('#sys-1 .s-add');
  const off = await dp.evaluate(() => ({ cfg: document.getElementById('gx-config').textContent, hidden: document.getElementById('cl-send').hidden, vis: document.getElementById('cl-send').offsetParent !== null }));
  log(`${lang}_send_hidden_while_no_address`, JSON.parse(off.cfg).send_url === '' && off.hidden && !off.vis, JSON.stringify(off));
  await d0.close();

  // send placeholder: with an address set (mocked; nothing leaves this machine)
  const HOOK = 'https://hooks.example.test/gx-list';
  const withCfg = async (ctx2, url) => ctx2.route(u => u.pathname === path, async r => { const res = await r.fetch(); let body = await res.text();
    body = body.replace('{"send_url": ""}', JSON.stringify({ send_url: url }).replace(':', ': ')); await r.fulfill({ response: res, body }); });
  for (const bad of ['http://hooks.example.test/x', 'javascript:alert(1)', 'https://a b']) {
    const cx = await b.newContext(); await withCfg(cx, bad); const px = await cx.newPage();
    await px.goto(B + path, { waitUntil: 'networkidle' }); await px.click('#sys-1 .s-add');
    log(`${lang}_send_stays_hidden_for_bad_address ${bad}`, await px.evaluate(() => document.getElementById('cl-send').hidden));
    await cx.close();
  }
  const runSend = async (mode, query = '') => {
    const cx = await b.newContext(); await withCfg(cx, HOOK);
    const reqs = []; let release;
    const gate = new Promise(r => { release = r; });
    await cx.route(HOOK, async r => {
      const h = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' };
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: h });
      reqs.push({ method: r.request().method(), ct: r.request().headers()['content-type'], body: r.request().postData() });
      if (mode === 'abort') return r.abort();
      if (mode === 'slow') await gate;
      return r.fulfill({ status: mode === 'fail' ? 500 : 200, headers: h, body: '{}' });
    });
    const px = await cx.newPage();
    await px.goto(B + path + query, { waitUntil: 'networkidle' });
    for (const n2 of [7, 3]) await px.click(`#sys-${n2} .s-add`);
    const vis = await px.evaluate(() => ({ hidden: document.getElementById('cl-send').hidden, text: document.getElementById('cl-send').textContent }));
    await px.click('#cl-send');
    let mid = null;
    if (mode === 'slow') { await px.waitForTimeout(150); mid = await px.evaluate(() => ({ st: document.getElementById('cl-status').textContent, dis: document.getElementById('cl-send').getAttribute('aria-disabled') }));
      await px.evaluate(() => document.getElementById('cl-send').click()); await px.waitForTimeout(100); release(); }
    await px.waitForFunction(() => !document.getElementById('cl-send').hasAttribute('aria-disabled'), null, { timeout: 5000 });
    await px.waitForTimeout(100);
    const end = await px.evaluate(() => ({ st: document.getElementById('cl-status').textContent, focus: document.activeElement && document.activeElement.id }));
    await cx.close();
    return { vis, mid, end, reqs };
  };
  const call = new Date(Date.now() + 3 * 864e5); call.setSeconds(0, 0);
  const ok = await runSend('ok', `?name=Layla&call=${encodeURIComponent(call.toISOString())}&cid=AbC_12-x`);
  const body = ok.reqs[0] ? JSON.parse(ok.reqs[0].body) : {};
  const names = await (async () => { const cx = await b.newContext(); const px = await cx.newPage(); await px.goto(B + path);
    const r = await px.evaluate(SHY => [7, 3].map(n => document.querySelector('#sys-' + n + ' .s-open').textContent.split(SHY).join('')), SHY); await cx.close(); return r; })();
  log(`${lang}_send_visible_with_address`, !ok.vis.hidden && ok.vis.text === T.send, JSON.stringify(ok.vis));
  log(`${lang}_send_posts_json_once`, ok.reqs.length === 1 && ok.reqs[0].method === 'POST' && /application\/json/.test(ok.reqs[0].ct), JSON.stringify(ok.reqs.map(r => r.method + ' ' + r.ct)));
  log(`${lang}_send_payload`, JSON.stringify(body.list) === JSON.stringify([{ n: 7, name: names[0] }, { n: 3, name: names[1] }]) && body.name === 'Layla'
    && body.call === call.toISOString() && body.contact_id === 'AbC_12-x' && body.lang === lang && body.page === B + path && Object.keys(body).length === 6, JSON.stringify(body));
  log(`${lang}_send_success_message_focus_kept`, ok.end.st === T.sent && ok.end.focus === 'cl-send', JSON.stringify(ok.end));
  const bad = await runSend('ok', '?cid=%3Cscript%3E');
  const bb = bad.reqs[0] ? JSON.parse(bad.reqs[0].body) : {};
  log(`${lang}_send_bad_contact_id_dropped`, bb.contact_id === null && bb.name === null && bb.call === null, JSON.stringify(bb));
  const fail = await runSend('fail');
  log(`${lang}_send_server_error_message`, fail.reqs.length === 1 && fail.end.st === T.fail, JSON.stringify(fail.end));
  const ab = await runSend('abort');
  log(`${lang}_send_network_error_message`, ab.end.st === T.fail, JSON.stringify(ab.end));
  const slow = await runSend('slow');
  log(`${lang}_send_busy_state_no_double_send`, slow.mid && slow.mid.st === T.sending && slow.mid.dis === 'true' && slow.reqs.length === 1 && slow.end.st === T.sent, JSON.stringify({ mid: slow.mid, n: slow.reqs.length, end: slow.end }));
  // "Clear saved details" also removes the contact id
  { const cx = await b.newContext(); await withCfg(cx, HOOK); const reqs = [];
    await cx.route(HOOK, r => { if (r.request().method() !== 'OPTIONS') reqs.push(r.request().postData());
      return r.fulfill({ status: r.request().method() === 'OPTIONS' ? 204 : 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: '' }); });
    const px = await cx.newPage();
    await px.goto(B + path + '?name=Omar&cid=Z9', { waitUntil: 'networkidle' });
    const before = await px.evaluate(() => JSON.parse(localStorage.getItem('gx_call')));
    await px.click('#welcome summary'); await px.click('#welcome .cd-clear');
    await px.click('#sys-1 .s-add'); await px.click('#cl-send');
    await px.waitForFunction(() => document.getElementById('cl-status').textContent.length > 0 && !document.getElementById('cl-send').hasAttribute('aria-disabled'));
    const sent = reqs[0] ? JSON.parse(reqs[0]) : {};
    log(`${lang}_clear_saved_details_removes_contact_id`, before.cid === 'Z9' && sent.contact_id === null && sent.name === null && !(await px.evaluate(() => location.search)), JSON.stringify({ before, sent }));
    await cx.close(); }
}
await b.close();
