// Round 15: headline instead of the welcome line/lede/filters/search; AI agents section; R1/R2/R3. Usage: node r15_page.mjs [baseURL]
import { chromium } from 'playwright';
import fs from 'node:fs';
const B = process.argv[2] || 'http://127.0.0.1:8099';
const proxy = B.startsWith('https') ? { server: process.env.HTTPS_PROXY } : undefined;
const axeSrc = fs.readFileSync(new URL('../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const log = (k, ok, d = '') => console.log((ok ? 'PASS ' : 'FAIL ') + k + (d ? ' — ' + d : ''));
const b = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, proxy });
fs.mkdirSync('r15_shots', { recursive: true });
const STR = { en: JSON.parse(fs.readFileSync(new URL('../source/build/services/strings_en.json', import.meta.url), 'utf8')),
              ar: JSON.parse(fs.readFileSync(new URL('../source/build/services/strings_ar.json', import.meta.url), 'utf8')) };
const lum = c => { const m = c.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
const ratio = (a, c) => { const x = lum(a), y = lum(c); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const axe = async (p, tag, sel) => { await p.addScriptTag({ content: axeSrc });
  const v = await p.evaluate(async s => (await axe.run(s ? document.querySelector(s) : document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] })).violations.map(x => x.id + ':' + x.nodes.length), sel);
  log(tag, v.length === 0, v.join(',')); };
const soon = () => new Date(Date.now() + (2 * 24 * 60 + 190) * 60000).toISOString();

for (const [lang, path] of [['en', '/services/'], ['ar', '/services/ar/']]) {
  const T = STR[lang], errs = [];
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto(B + path, { waitUntil: 'networkidle' });
  const top = await p.evaluate(() => { const h = document.getElementById('h-sys'), cs = getComputedStyle(h);
    return { tag: h.tagName, text: h.textContent, size: parseFloat(cs.fontSize), h1s: document.querySelectorAll('h1').length, welcome: document.getElementById('welcome').hidden,
      gone: ['#sys-q', '[data-filter]', '#sys-count', '#sys-empty', '#sys-tools', '#h-sys + .lede'].filter(s => document.querySelector(s)),
      grid: document.querySelector('#h-grid') && document.querySelector('#h-grid').textContent, gridSr: document.querySelector('#h-grid').className,
      firstAfterHead: document.querySelector('#systems .head').nextElementSibling.id, boxes: [...document.querySelectorAll('#sys-grid > li')].filter(x => !x.hidden).length,
      secText: document.getElementById('systems').innerText.slice(0, 200) }; });
  log(`${lang}_headline_big`, top.tag === 'H1' && top.text === T.wait_h && top.size >= 60 && top.h1s === 1, JSON.stringify({ text: top.text, size: top.size }));
  log(`${lang}_removed_welcome_lede_filters_search`, top.welcome && top.gone.length === 0 && !/Booked a call|Search the systems|Showing 27|الكل \(27\)|هل حجزت|البحث في الأنظمة/.test(top.secText), JSON.stringify({ gone: top.gone, text: top.secText.slice(0, 80) }));
  log(`${lang}_grid_has_hidden_heading_and_27_boxes`, top.grid === T.sys_h && top.gridSr === 'sr-only' && top.firstAfterHead === 'h-grid' && top.boxes === 27, JSON.stringify({ grid: top.grid, boxes: top.boxes }));

  // agents section
  const ag = await p.evaluate(() => { const s = document.getElementById('agents');
    return { prev: s.previousElementSibling.id, next: s.nextElementSibling.id, h2: s.querySelector('h2').textContent, lede: s.querySelector('.lede').textContent, note: s.querySelector('.note').textContent,
      cards: [...s.querySelectorAll('#ag-grid > li')].map(li => ({ id: li.id, name: li.querySelector('.ag-name').textContent, what: li.querySelector('.ag-what').textContent,
        ex: li.querySelector('.ag-ex').textContent, tag: li.querySelector('.s-grp').textContent, add: li.querySelector('.s-add') && li.querySelector('.s-add').getAttribute('aria-label'),
        pressed: li.querySelector('.s-add') && li.querySelector('.s-add').getAttribute('aria-pressed'), h: li.querySelector('.ag-name').tagName })) }; });
  log(`${lang}_agents_after_systems_before_call_list`, ag.prev === 'systems' && ag.next === 'call-list', ag.prev + ' > agents > ' + ag.next);
  log(`${lang}_agents_heading_lede_note`, ag.h2 === T.ag_h && ag.lede === T.ag_lede_js && ag.note === T.ag_note, ag.lede);
  log(`${lang}_8_agents_text_as_written`, ag.cards.length === 8 && ag.cards.every((c, i) => c.id === 'ag-' + (i + 1) && c.name === T.agents[i].name && c.what === T.agents[i].what
    && c.ex === T.ag_ex + ' ' + T.agents[i].ex && c.tag === T.ag_tag && c.h === 'H3'), ag.cards.map(c => c.name).join(' | '));
  log(`${lang}_agents_plus_buttons_labelled`, ag.cards.every(c => c.add === T.cl_box_label.replace('{name}', c.name) && c.pressed === 'false'), ag.cards[0].add);
  // add an agent and a system; list labels; panel stays closed; counts; stored keys
  await p.click('#ag-3 .s-add'); await p.click('#sys-5 .s-add'); await p.click('#ag-8 .s-add');
  let st = await p.evaluate(() => ({ stored: localStorage.getItem('gx_list'), items: [...document.querySelectorAll('#cl-items .cl-open')].map(x => x.textContent),
    n: document.querySelector('header .cl-n').textContent, on: [...document.querySelectorAll('.ag-card.on-list')].map(x => x.id), dlg: document.getElementById('sys-dlg').open,
    pressed: document.querySelector('#ag-3 .s-add').getAttribute('aria-pressed'), title: document.querySelector('#ag-3 .s-add').title }));
  log(`${lang}_agent_added_to_call_list`, st.stored === '["a3",5,"a8"]' && st.n === '(3)' && st.on.join() === 'ag-3,ag-8' && !st.dlg && st.pressed === 'true'
    && st.items[0] === T.ag_num + T.agents[2].name && st.items[2] === T.ag_num + T.agents[7].name && st.title === T.cl_rm_btn, JSON.stringify(st));
  // list item of an agent goes to its card (no panel)
  await p.locator('#cl-items .cl-open').first().click(); await p.waitForTimeout(400);
  const go = await p.evaluate(() => { const r = document.getElementById('ag-3').getBoundingClientRect();
    return { focus: document.activeElement === document.querySelector('#ag-3 .ag-name'), inView: r.top >= 0 && r.bottom <= innerHeight, dlg: document.getElementById('sys-dlg').open,
      cue: getComputedStyle(document.getElementById('ag-3')).outlineStyle }; });
  log(`${lang}_agent_list_item_goes_to_card`, go.focus && go.inView && !go.dlg && go.cue === 'solid', JSON.stringify(go));
  // the system list item still opens the panel
  await p.locator('#cl-items .cl-open').nth(1).click(); await p.waitForTimeout(250);
  log(`${lang}_system_list_item_opens_panel`, await p.evaluate(() => document.getElementById('sys-dlg').open && location.hash === '#sys-5'));
  await p.keyboard.press('Escape'); await p.waitForTimeout(150);
  // copy list includes agents
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(B).origin });
  await p.click('#cl-copy'); const clip = await p.evaluate(() => navigator.clipboard.readText().catch(() => ''));
  log(`${lang}_copy_list_includes_agents`, clip.includes('1. ' + T.agents[2].name) && clip.includes('3. ' + T.agents[7].name), clip.replace(/\n/g, ' / '));
  // remove an agent from the list section
  await p.locator('#cl-items .cl-rm').first().click();
  st = await p.evaluate(() => ({ stored: localStorage.getItem('gx_list'), pressed: document.querySelector('#ag-3 .s-add').getAttribute('aria-pressed'), on: document.getElementById('ag-3').classList.contains('on-list') }));
  log(`${lang}_agent_removed_from_list_section`, st.stored === '[5,"a8"]' && st.pressed === 'false' && !st.on, JSON.stringify(st));
  // persistence and invalid stored keys
  await p.evaluate(() => localStorage.setItem('gx_list', JSON.stringify(['a8', 'a9', 'a0', 'x1', 'a8', 99, 4, 'A2', 'a2', 3.5, ['a1'], ['a3'], '3'])));
  await p.reload({ waitUntil: 'networkidle' });
  st = await p.evaluate(() => ({ items: [...document.querySelectorAll('#cl-items .cl-open')].length, n: document.querySelector('header .cl-n').textContent,
    pressed: [...document.querySelectorAll('.s-add[aria-pressed="true"]')].map(x => x.closest('li').id) }));
  log(`${lang}_stored_list_keeps_only_valid_keys`, st.items === 3 && st.n === '(3)' && st.pressed.sort().join() === 'ag-2,ag-8,sys-4', JSON.stringify(st));
  // keyboard on an agent +
  await p.focus('#ag-1 .s-add'); await p.keyboard.press('Space');
  const kb = await p.evaluate(() => ({ pr: document.querySelector('#ag-1 .s-add').getAttribute('aria-pressed'), f: document.activeElement === document.querySelector('#ag-1 .s-add') }));
  log(`${lang}_agent_plus_keyboard`, kb.pr === 'true' && kb.f, JSON.stringify(kb));
  // R2: larger tap area: 4 px outside the visible circle still hits the + (the tap area is 6 px wider on each side)
  const hit = await p.evaluate(() => { const out = [];
    for (const s of ['#sys-2 .s-add', '#ag-2 .s-add']) { const a = document.querySelector(s); a.scrollIntoView({ block: 'center', behavior: 'instant' }); const r = a.getBoundingClientRect();
      for (const [x, y] of [[r.left - 4, r.top + r.height / 2], [r.right + 4, r.top + r.height / 2], [r.left + r.width / 2, r.top - 4], [r.left + r.width / 2, r.bottom + 4]]) {
        const e = document.elementFromPoint(x, y); out.push(e === a || a.contains(e)); } }
    return out; });
  log(`${lang}_R2_plus_tap_area_wider_than_circle`, hit.every(Boolean), JSON.stringify(hit));
  // contrast of agent card text and border
  const cc = await p.evaluate(() => { const g = (s, k) => getComputedStyle(document.querySelector(s))[k];
    return { bg: g('#ag-1', 'backgroundColor'), what: g('#ag-1 .ag-what', 'color'), exbg: g('#ag-1 .ag-ex', 'backgroundColor'), ex: g('#ag-1 .ag-ex', 'color'), exl: g('#ag-1 .ag-ex-l', 'color'), tag: g('#ag-1 .s-grp', 'color'), tagbg: g('#ag-1 .s-grp', 'backgroundColor') }; });
  const cr = { what: ratio(cc.what, cc.bg), ex: ratio(cc.ex, cc.exbg), exl: ratio(cc.exl, cc.exbg), tag: ratio(cc.tag, cc.tagbg) };
  log(`${lang}_agent_text_contrast`, Object.values(cr).every(v => v >= 4.5), Object.entries(cr).map(([k, v]) => k + ' ' + v.toFixed(2)).join(', '));
  await axe(p, `${lang}_axe_1440_light`);
  await p.emulateMedia({ colorScheme: 'dark' }); await axe(p, `${lang}_axe_1440_dark`); await p.emulateMedia({ colorScheme: 'light' });
  await p.evaluate(() => document.getElementById('agents').scrollIntoView()); await p.screenshot({ path: `r15_shots/t_${lang}_agents_1440.png` });
  log(`${lang}_no_console_errors`, errs.length === 0, errs.join(' | '));
  await ctx.close();

  // welcome: hidden without data, shown with a name or a coming call; clear hides it and focuses the headline
  { const c = await b.newContext(); const q = await c.newPage();
    await q.goto(B + path + '?name=Ahmed', { waitUntil: 'networkidle' });
    const n = await q.evaluate(() => ({ hidden: document.getElementById('welcome').hidden, hi: document.querySelector('[data-w="hi"]').textContent, set: document.querySelector('[data-w="set"]').textContent, cd: document.querySelector('#welcome .cd').hidden }));
    log(`${lang}_welcome_with_name_only`, !n.hidden && n.hi.includes('Ahmed') && n.set === T.set_add && n.cd, JSON.stringify(n));
    await q.evaluate(() => localStorage.clear());
    await q.goto(B + path + '?call=' + encodeURIComponent(soon()), { waitUntil: 'networkidle' });
    const t = await q.evaluate(() => ({ hidden: document.getElementById('welcome').hidden, hi: document.querySelector('[data-w="hi"]').textContent, cd: !document.querySelector('#welcome .cd').hidden }));
    log(`${lang}_welcome_with_call_only`, !t.hidden && t.hi === T.w_hi && t.cd, JSON.stringify(t));
    await q.goto(B + path + '?name=Ahmed&call=' + encodeURIComponent(soon()), { waitUntil: 'networkidle' });
    await q.click('#welcome summary'); await q.click('.cd-clear');
    const cl = await q.evaluate(() => ({ hidden: document.getElementById('welcome').hidden, focus: document.activeElement.id, ls: localStorage.getItem('gx_call'), q: location.search }));
    log(`${lang}_clear_hides_welcome_and_focuses_headline`, cl.hidden && cl.focus === 'h-sys' && cl.ls === null && cl.q === '', JSON.stringify(cl));
    await q.goto(B + path + '?call=' + encodeURIComponent(new Date(Date.now() - 5 * 864e5).toISOString()), { waitUntil: 'networkidle' });
    log(`${lang}_welcome_hidden_for_past_call_only`, await q.evaluate(() => document.getElementById('welcome').hidden));
    await c.close(); }

  // R1: Arabic genitive dual after «بعد»; English unchanged
  { const c = await b.newContext(); const q = await c.newPage();
    const NOW = new Date('2026-12-10T08:00:00Z'); await q.clock.setFixedTime(NOW);
    await q.goto(B + path + '?call=' + encodeURIComponent(new Date(NOW.getTime() + ((2 * 24 + 2) * 60 + 2) * 60000).toISOString()), { waitUntil: 'networkidle' });
    const r = await q.evaluate(() => ({ label: document.querySelector('#welcome .cd-label').textContent, chips: [...document.querySelectorAll('#welcome .cd-u')].map(x => x.textContent) }));
    const want = lang === 'ar' ? ['يومين', 'ساعتين', 'دقيقتين'] : ['2days', '2hours', '2minutes'];
    log(`${lang}_R1_dual_after_label`, JSON.stringify(r.chips) === JSON.stringify(want), r.label + ' ' + r.chips.join(' | '));
    await c.close(); }

  // phone: agents one per row, + tap target, no overflow; first view with and without a link
  for (const w of [320, 390, 768]) {
    const c = await b.newContext({ viewport: { width: w, height: 800 }, isMobile: w < 800, hasTouch: w < 800 }); const q = await c.newPage();
    await q.goto(B + path, { waitUntil: 'networkidle' });
    const r = await q.evaluate(() => { const cards = [...document.querySelectorAll('#ag-grid > li')].map(x => x.getBoundingClientRect());
      const add = document.querySelector('#ag-1 .s-add').getBoundingClientRect(), name = document.querySelector('#ag-1 .ag-name').getBoundingClientRect();
      return { cols: new Set(cards.map(x => Math.round(x.left))).size, ow: document.documentElement.scrollWidth - innerWidth, add: [Math.round(add.width), Math.round(add.height)],
        overlapName: !(add.bottom <= name.top || add.top >= name.bottom || add.right <= name.left || add.left >= name.right), box: Math.round(document.getElementById('sys-1').getBoundingClientRect().bottom) }; });
    log(`${lang}_${w}_agents_layout`, r.ow <= 0 && (w < 600 ? r.cols === 1 : r.cols >= 2) && r.add[0] >= 24 && !r.overlapName, JSON.stringify(r));
    log(`${lang}_${w}_first_box_in_first_view_no_link`, r.box <= 800, r.box + ' <= 800');
    await q.goto(B + path + '?name=Ahmed&call=' + encodeURIComponent(soon()), { waitUntil: 'networkidle' });
    const lb = await q.evaluate(() => Math.round(document.getElementById('sys-1').getBoundingClientRect().top));
    log(`${lang}_${w}_first_box_starts_in_first_view_with_link`, lb < 732, lb + ' < 732 (phone bar top)');
    if (w === 390) {
      await q.evaluate(() => localStorage.setItem('gx_list', '["a5"]')); await q.reload({ waitUntil: 'networkidle' });
      await q.locator('#cl-items .cl-open').first().click(); await q.waitForTimeout(1500);
      const v = await q.evaluate(() => { const r = document.getElementById('ag-5').getBoundingClientRect(), bar = document.getElementById('mbar').getBoundingClientRect().top;
        return { top: Math.round(r.top), bottom: Math.round(r.bottom), bar: Math.round(bar), focus: document.activeElement === document.querySelector('#ag-5 .ag-name') }; });
      log(`${lang}_390_R15b_agent_card_in_view_above_bar`, v.focus && v.top >= 60 && v.bottom <= v.bar, JSON.stringify(v));
      await q.evaluate(() => localStorage.removeItem('gx_list'));
    }
    if (w === 390) { await q.evaluate(() => document.getElementById('agents').scrollIntoView()); await q.screenshot({ path: `r15_shots/t_${lang}_agents_390.png` }); await axe(q, `${lang}_axe_390_with_link`); }
    await c.close();
  }

  // no JavaScript: no + anywhere, agents lede without the + hint, no welcome
  { const c = await b.newContext({ javaScriptEnabled: false }); const q = await c.newPage(); await q.goto(B + path);
    const r = await q.evaluate(() => ({ plus: document.querySelectorAll('.s-add').length, lede: document.querySelector('#agents .lede').textContent, w: document.getElementById('welcome').hidden, cards: document.querySelectorAll('#ag-grid > li').length }));
    log(`${lang}_no_js_agents_readable_no_plus`, r.plus === 0 && r.lede === T.ag_lede && r.w && r.cards === 8, JSON.stringify(r));
    await c.close(); }

  // R3: send button styled (only reachable when switched on: rewrite the config in a route, mock the endpoint)
  { const c = await b.newContext(); const HOOK = 'https://hooks.example.test/gx-list'; const reqs = [];
    await c.route(u => u.pathname === path, async r => { const res = await r.fetch(); let body = await res.text();
      body = body.replace('{"send_url": ""}', '{"send_url": "' + HOOK + '"}'); await r.fulfill({ response: res, body }); });
    await c.route(HOOK, r => { if (r.request().method() !== 'OPTIONS') reqs.push(r.request().postData());
      return r.fulfill({ status: r.request().method() === 'OPTIONS' ? 204 : 200, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type' }, body: '' }); });
    const q = await c.newPage(); await q.goto(B + path, { waitUntil: 'networkidle' });
    await q.click('#ag-4 .s-add'); await q.click('#sys-1 .s-add');
    const s = await q.evaluate(() => { const g = getComputedStyle(document.getElementById('cl-send')), box = getComputedStyle(document.querySelector('.cl-box'));
      return { color: g.color, bg: g.backgroundColor, border: g.borderTopColor, boxbg: box.backgroundColor }; });
    const sr = { text: ratio(s.color, s.bg), border: ratio(s.border, s.boxbg) };
    log(`${lang}_R3_send_button_styled`, sr.text >= 4.5 && sr.border >= 3 && !/239, 239, 239/.test(s.bg), JSON.stringify(s) + ' ' + JSON.stringify(sr));
    await q.click('#cl-send'); await q.waitForFunction(() => document.getElementById('cl-status').textContent.length > 0);
    const body = reqs[0] ? JSON.parse(reqs[0]) : {};
    log(`${lang}_send_payload_includes_agent`, JSON.stringify(body.list) === JSON.stringify([{ n: 'a4', name: T.agents[3].name }, { n: 1, name: body.list && body.list[1] && body.list[1].name }]) && reqs.length === 1, JSON.stringify(body.list));
    await c.close(); }
}
await b.close();
