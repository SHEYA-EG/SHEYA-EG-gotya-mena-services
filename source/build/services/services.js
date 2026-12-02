/* Services page: mobile menu, welcome strip with the call countdown, the system detail dialog, the AI agent cards
   and 'My call list'. ASCII only; page text comes from the HTML (#gx-i18n holds the strings the script writes). */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

  /* ---------- mobile menu (same behaviour as the home page) ---------- */
  const mb = $('#menu-btn'), nav = $('#site-nav'), bar = $('#mbar');
  if (mb && nav) {
    const setMenu = o => {
      mb.setAttribute('aria-expanded', String(o));
      mb.textContent = o ? mb.dataset.close : mb.dataset.menu;
      nav.classList.toggle('open', o);
      if (bar) bar.classList.toggle('off', o);
      if (o) nav.querySelector('a').focus();
    };
    mb.addEventListener('click', () => setMenu(mb.getAttribute('aria-expanded') !== 'true'));
    nav.addEventListener('click', e => { if (e.target.closest('a') && nav.classList.contains('open')) setMenu(false); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); mb.focus(); }
    });
    document.addEventListener('keydown', e => {   /* keep focus inside the open full-screen menu */
      if (e.key !== 'Tab' || !nav.classList.contains('open')) return;
      const f = [...nav.querySelectorAll('a'), mb], i = f.indexOf(document.activeElement), n = f.length;
      e.preventDefault();
      f[i === -1 ? (e.shiftKey ? n - 1 : 0) : (i + (e.shiftKey ? -1 : 1) + n) % n].focus();
    });
  }

  /* ---------- page strings and per-device storage (light conveniences only; any failure is ignored) ---------- */
  let I = null;
  try { I = JSON.parse($('#gx-i18n').textContent); } catch (_) { I = null; }
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
    set: (k, v) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };

  /* control and direction-override characters are dropped; the name is only ever written as text */
  const clean = v => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001F\u007F<>\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  /* ---------- welcome strip: name and countdown to the onboarding call ----------
     From the link we share (?name=Ahmed&call=...), or a call time the visitor enters once. Kept on this device. */
  const W = $('#welcome');
  if (W && I) {
    const P = new URLSearchParams(location.search);
    const okDay = (y, mo, d) => { const x = new Date(Date.UTC(y, mo - 1, d)); return x.getUTCMonth() === mo - 1 && x.getUTCDate() === d; };
    const MON = 'jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
    /* ISO 8601 (2026-12-03T14:00+02:00; a '+' in a link can arrive as a space), a datetime-local value,
       or the text form of the booking calendar's {{appointment.start_time}} ("Wed, Nov 5, 2025 3:30 PM", read as local time) */
    const when = v => {
      v = String(v || '').trim();
      let m = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(Z|[+\- ]\d{2}:?\d{2})?$/.exec(v);
      if (m) {
        if (!okDay(+m[1], +m[2], +m[3]) || +m[4] > 23 || +m[5] > 59) return NaN;
        if (!m[6]) return new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5]).getTime();
        const z = m[6] === 'Z' ? 'Z' : (m[6][0] === '-' ? '-' : '+') + m[6].slice(1).replace(/^(\d{2}):?(\d{2})$/, '$1:$2');
        return Date.parse(m[1] + '-' + m[2] + '-' + m[3] + 'T' + m[4] + ':' + m[5] + ':00' + z);
      }
      m = /^(?:[a-z]+\.?,?\s+)?([a-z]{3})[a-z]*\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*([ap])\.?m\.?$/i.exec(v);
      if (m) {
        const mo = MON.indexOf(m[1].toLowerCase()), hr = +m[4];
        if (mo > -1 && hr >= 1 && hr <= 12 && +m[5] <= 59 && okDay(+m[3], mo + 1, +m[2])) return new Date(+m[3], mo, +m[2], hr % 12 + (/p/i.test(m[6]) ? 12 : 0), +m[5]).getTime();
      }
      return NaN;
    };
    /* show a countdown for a call up to 120 days ahead, and "it's time" until 2 hours after it starts */
    const live = t => isFinite(t) && t > Date.now() - 2 * 36e5 && t < Date.now() + 120 * 864e5;
    let saved = store.get('gx_call');
    if (!saved || typeof saved !== 'object') saved = {};
    const ln = clean(P.get('name')), lt = when(P.get('call'));
    if (ln) saved.name = ln;
    /* a past or far-off time in the link does not replace a coming call saved earlier */
    if (isFinite(lt) && (live(lt) || !live(Number(saved.t)))) saved.t = lt;
    /* CRM contact id (&cid={{contact.id}}), only for the send placeholder; removed by "Clear saved details" */
    const lc = String(P.get('cid') || '').trim(), okc = /^[A-Za-z0-9_-]{1,64}$/.test(lc);
    if (okc) saved.cid = lc;
    if (ln || isFinite(lt) || okc) store.set('gx_call', saved);
    const w = s_ => W.querySelector(s_);
    const hi = w('[data-w="hi"]'), cd = w('.cd'), cdLabel = w('.cd-label'), cdGrid = w('.cd-grid'), cdNow = w('.cd-now'), whenEl = w('[data-w="when"]');
    /* forms: [0, 1, 2, few (n mod 100 = 3-10), many (11-99), other (100-102)] (CLDR Arabic; English uses the plural for all but 1) */
    const unit = (k, n) => { const f = (I.cd_forms || {})[k] || [], r = n % 100;
      return f[n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : r >= 3 && r <= 10 ? 3 : r >= 11 ? 4 : 5] || ''; };
    const setBox = w('.cd-set'), setSum = w('[data-w="set"]'), form = w('.cd-form'), inp = w('#cd-in'), clr = w('.cd-clear'), msg = w('.cd-msg');
    const fmt = new Intl.DateTimeFormat(document.documentElement.lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB',
      { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit', hour12: true });
    const render = () => {
      const name = clean(saved.name), t = Number(saved.t), on = live(t);
      W.hidden = !(name || on);   /* only for a visitor whose link (or earlier visit) gave a name or a coming call */
      hi.textContent = name ? I.w_hi_name.replace('{name}', () => name) : I.w_hi;
      cd.hidden = !on; whenEl.hidden = !on;
      setSum.textContent = on ? I.set_change : I.set_add;
      clr.hidden = !(on || name);
      if (!on) return;
      const left = t - Date.now();
      cdGrid.hidden = left <= 0; cdLabel.hidden = left <= 0; cdNow.hidden = left > 0;
      if (left > 0) {
        const mins = Math.ceil(left / 6e4), v = { d: Math.floor(mins / 1440), h: Math.floor(mins % 1440 / 60), m: mins % 60 };
        Object.keys(v).forEach(k => { w('[data-cd="' + k + '"]').textContent = v[k] === 2 && I.cd_two_alone ? '' : String(v[k]); w('[data-cdl="' + k + '"]').textContent = unit(k, v[k]); });
      }
      const ws = fmt.format(new Date(t));
      whenEl.textContent = I.cd_when.replace('{when}', () => ws);
    };
    setBox.hidden = false;
    form.addEventListener('submit', e => {
      e.preventDefault();
      const t = when(inp.value);
      if (!isFinite(t) || t <= Date.now() || t > Date.now() + 120 * 864e5) { msg.textContent = I.set_bad; inp.focus(); return; }
      msg.textContent = '';
      saved.t = t; store.set('gx_call', saved); render();
      setBox.open = false; setSum.focus();
    });
    /* clears the name and call time kept on this device, and drops them from the address bar */
    clr.addEventListener('click', () => {
      saved = {}; store.set('gx_call', null);
      history.replaceState(null, '', location.pathname + location.hash);
      render(); setBox.open = false; (W.hidden ? $('#h-sys') : setSum).focus();
    });
    render();
    setInterval(render, 30000);
  }

  /* ---------- the 27 boxes and the AI agent cards ---------- */
  const cards = $$('#sys-grid > li'), agents = $$('#ag-grid > li');
  if (!cards.length) return;

  /* ---------- boxes and the detail dialog ---------- */
  const grid = $('#sys-grid'), dlg = $('#sys-dlg');
  if (!grid || !dlg || typeof dlg.showModal !== 'function') return;   /* no dialog support: boxes keep their full detail */
  grid.classList.add('tiles');
  const root = document.documentElement, body = dlg.querySelector('.dlg-body');
  const f = k => dlg.querySelector('[data-f="' + k + '"]');
  const steps = [...dlg.querySelectorAll('[data-step]')];
  const shown = () => cards.filter(c => !c.hidden);
  let cur = null;
  /* ---------- my call list: systems to talk about on the call, kept on this device ---------- */
  const tog = $('#cl-toggle'), dStat = $('.dlg-status'), clBox = $('.cl-box'), clItems = $('#cl-items'), clEmpty = $('#cl-empty'),
    clTools = $('.cl-tools'), clStat = $('#cl-status'), clH = $('#h-cl'), clCopy = $('#cl-copy');
  const byN = k => document.getElementById(typeof k === 'number' ? 'sys-' + k : 'ag-' + String(k).slice(1));
  const numOf = li => li.id.indexOf('sys-') === 0 ? Number(li.id.slice(4)) : 'a' + li.id.slice(3);   /* systems 1-27, agents 'a1'... */
  const nameOf = li => (li.querySelector('.s-open') || li.querySelector('.ag-name')).textContent.replace(/\u00AD/g, '');
  let list = store.get('gx_list');
  list = Array.isArray(list) ? list.filter((n, i, a) => (Number.isInteger(n) || (typeof n === 'string' && /^a[0-9]{1,2}$/.test(n))) && byN(n) && a.indexOf(n) === i) : [];
  let opener = null, openerInList = false, openerN = null;
  const save = () => { store.set('gx_list', list); renderList(); };
  function renderList() {
    $$('.cl-n').forEach(x => { x.textContent = '(' + list.length + ')'; });
    cards.concat(agents).forEach(c => {
      const on = list.includes(numOf(c)), ab = c.querySelector('.s-add');
      c.classList.toggle('on-list', on);
      if (ab) { ab.setAttribute('aria-pressed', String(on)); ab.title = on ? I.cl_rm_btn : I.cl_add; }
    });
    clItems.textContent = '';
    list.forEach(n => {
      const li = byN(n), item = document.createElement('li'), b = document.createElement('button'), r = document.createElement('button'),
        num = document.createElement('span');
      b.type = 'button'; r.type = 'button'; b.className = 'cl-open'; r.className = 'cl-rm'; num.className = 'cl-num';
      num.textContent = li.dataset.num || li.querySelector('.s-num').textContent;
      b.append(num, document.createTextNode(nameOf(li)));
      b.addEventListener('click', () => {
        if (typeof n === 'number') { open(li, b); return; }
        li.querySelector('.ag-name').focus({ preventScroll: true }); li.scrollIntoView({ block: 'center' });   /* an agent card has no panel */
      });
      r.textContent = I.cl_remove;
      r.setAttribute('aria-label', I.cl_remove_label.replace('{name}', () => nameOf(li)));
      r.addEventListener('click', () => {
        const i = list.indexOf(n);
        list = list.filter(x => x !== n); save();
        const bs = clItems.querySelectorAll('.cl-open');
        (bs[Math.min(i, bs.length - 1)] || clH).focus();
        clStat.textContent = I.cl_removed;
      });
      item.append(b, r); clItems.appendChild(item);
    });
    clItems.hidden = !list.length; clTools.hidden = !list.length; clEmpty.hidden = !!list.length;
  }
  function syncTog() {
    if (!I || !tog || !cur) return;
    const on = list.includes(numOf(cur));
    tog.textContent = on ? I.cl_rm_btn : I.cl_add;
    tog.classList.toggle('on', on);
  }
  if (I && tog && clBox) {
    clBox.hidden = false;
    $('#call-list').setAttribute('aria-labelledby', 'h-cl');
    $$('.cl-link').forEach(a => { a.hidden = false; });
    if (bar) bar.hidden = false;
    { const al = $('#h-ag + .lede'); if (al && I.ag_lede_js) al.textContent = I.ag_lede_js; }   /* the + hint only where the + buttons exist */
    /* a +/check button on every box adds or removes it without opening the panel */
    cards.concat(agents).forEach(c => {
      const ab = document.createElement('button');
      ab.type = 'button'; ab.className = 's-add'; ab.setAttribute('aria-pressed', 'false');
      ab.setAttribute('aria-label', I.cl_box_label.replace('{name}', () => nameOf(c)));
      (c.querySelector('.s-name') || c.querySelector('.ag-name')).after(ab);
    });
    const onAdd = e => {
      const ab = e.target.closest('.s-add');
      if (!ab) return;
      const n = numOf(ab.closest('li'));
      list = list.includes(n) ? list.filter(x => x !== n) : list.concat(n);
      save(); syncTog();
    };
    [grid, $('#ag-grid')].forEach(g => { if (g) { g.classList.add('cl-on'); g.addEventListener('click', onAdd); } });
    tog.addEventListener('click', () => {
      const n = numOf(cur), on = list.includes(n);
      list = on ? list.filter(x => x !== n) : list.concat(n);
      save(); syncTog();
      dStat.textContent = (on ? I.cl_removed : I.cl_added) + ' (' + list.length + ')';
    });
    clCopy.addEventListener('click', async () => {
      const text = I.cl_copy_title + '\n' + list.map((n, i) => (i + 1) + '. ' + nameOf(byN(n))).join('\n');
      let ok = false;
      try { await navigator.clipboard.writeText(text); ok = true; } catch (_) {
        const ta = document.createElement('textarea');
        ta.value = text; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;top:0;opacity:0';
        document.body.appendChild(ta); ta.select();
        try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
        ta.remove(); clCopy.focus();
      }
      clStat.textContent = ok ? I.cl_copied : I.cl_copy_fail;
    });
    /* placeholder: "Send my list to our team" stays hidden until SEND_URL is set in the build (#gx-config) */
    let cfg = null;
    try { cfg = JSON.parse($('#gx-config').textContent); } catch (_) { cfg = null; }
    const sendUrl = cfg && typeof cfg.send_url === 'string' && /^https:\/\/[^\s"'<>]+$/.test(cfg.send_url) ? cfg.send_url : '';
    const clSend = $('#cl-send');
    let sending = false;
    if (clSend && sendUrl) {
      clSend.hidden = false;
      clSend.addEventListener('click', async () => {
        if (sending || !list.length) return;
        sending = true; clSend.setAttribute('aria-disabled', 'true'); clStat.textContent = I.cl_sending;
        let c = store.get('gx_call');
        if (!c || typeof c !== 'object') c = {};
        const t = Number(c.t);
        const data = { list: list.map(n => ({ n, name: nameOf(byN(n)) })), name: clean(c.name) || null,
          call: Number.isFinite(t) && t > 0 ? new Date(t).toISOString() : null,
          contact_id: typeof c.cid === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(c.cid) ? c.cid : null,
          lang: document.documentElement.lang, page: location.origin + location.pathname };
        let ok = false;
        try {
          const r = await fetch(sendUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
          ok = r.ok;
        } catch (_) { ok = false; }
        sending = false; clSend.removeAttribute('aria-disabled');
        clStat.textContent = ok ? I.cl_sent : I.cl_send_fail;
      });
    }
    renderList();
  }
  function show(li) {
    cur = li;
    f('num').textContent = li.querySelector('.s-num').textContent;
    f('grp').textContent = li.querySelector('.s-grp').textContent;
    f('name').textContent = li.querySelector('.s-open').textContent;
    f('tag').textContent = li.querySelector('.s-tag').textContent;
    f('full').innerHTML = li.querySelector('.s-full').innerHTML;
    const list = shown(), i = list.indexOf(li);
    steps[0].disabled = i <= 0;
    steps[1].disabled = i === -1 || i === list.length - 1;
    body.scrollTop = 0;
    history.replaceState(null, '', '#' + li.id);
    syncTog();
    if (dStat) dStat.textContent = '';
  }
  function open(li, from) {
    if (!dlg.open) { opener = from || null; openerInList = !!(from && clItems && clItems.contains(from)); openerN = openerInList ? numOf(li) : null; }
    show(li);
    if (!dlg.open) { dlg.showModal(); root.classList.add('dlg-open'); }
    f('name').focus();
  }
  grid.addEventListener('click', e => {
    const a = e.target.closest('.s-open');
    if (!a) return;
    e.preventDefault();
    open(a.closest('li'));
  });
  steps.forEach(b => b.addEventListener('click', () => {
    const list = shown(), i = list.indexOf(cur), next = list[i + Number(b.dataset.step)];
    if (!next) return;
    show(next);
    if (b.disabled) f('name').focus();   /* reached the first or last: keep focus inside the dialog */
  }));
  dlg.querySelector('[data-dlg-close]').addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });   /* click on the backdrop */
  dlg.addEventListener('close', () => {
    root.classList.remove('dlg-open');
    history.replaceState(null, '', location.pathname + location.search);
    /* back to what opened the panel; if that list item was removed meanwhile, to the list */
    const back = opener && opener.isConnected ? opener
      : openerInList ? (clItems.querySelectorAll('.cl-open')[list.indexOf(openerN)] || clItems.querySelector('.cl-open') || clH) : cur && cur.querySelector('.s-open');
    opener = null;
    if (back) back.focus();
  });
  /* a shared link such as /services/#sys-8 opens that system */
  const fromHash = () => {
    const m = /^#sys-(\d+)$/.exec(location.hash), li = m && document.getElementById('sys-' + m[1]);
    if (li && !li.hidden) open(li);
  };
  /* after load, so the browser's own jump to the anchor does not take focus away from the dialog */
  if (document.readyState === 'complete') fromHash(); else window.addEventListener('load', fromHash, { once: true });
  window.addEventListener('hashchange', fromHash);
})();
