"""Build the /services landing page (EN) and /services/ar/ (Arabic) into ../../site/services/.
Usage: python3 build_services.py [en] [ar]
Reuses the home page stylesheet, header and footer so both pages look and behave the same."""
import html, json, re, sys, hashlib, pathlib

# Call list "Send my list to our team" (placeholder, owner 1 Dec): empty keeps the button hidden.
# When the connection is ready, set the HTTPS address that receives the list (e.g. a HighLevel inbound webhook)
# and run one real test send before release. Recorded as an open owner item in status.md.
SEND_URL = ''

S = pathlib.Path(__file__).parent          # build/services
B = S.parent                               # build
SITE = B.parent / 'site'
BASE = 'https://gotyamena.com'
sys.path.insert(0, str(B))

F_EN = 'https://fonts.googleapis.com/css2?family=Red+Hat+Display:wght@600;700;800&family=Red+Hat+Text:wght@400;500;600&display=swap'
F_AR = 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=Alexandria:wght@500;600;700&display=swap'
LANG = {
    'en': dict(font=F_EN, fd='"Red Hat Display"', ft='"Red Hat Text"', out='services/index.html', prefix='/',
               self_url=BASE + '/services/', other='/services/ar/', other_lang='ar', home='/', strings='strings_en.json', systems='systems_en.json'),
    'ar': dict(font=F_AR, fd='"Alexandria"', ft='"IBM Plex Sans Arabic"', out='services/ar/index.html', prefix='/',
               self_url=BASE + '/services/ar/', other='/services/', other_lang='en', home='/', strings='strings_ar.json', systems='systems_ar.json'),
}
e = html.escape

SHY = {'Qualification': 'Qualifi|cation', 'Appointment': 'Appoint|ment', 'Prevention': 'Preven|tion',
       'Cancellation': 'Cancel|lation', 'Rescheduling': 'Re|schedul|ing', 'Reactivation': 'Re|activ|ation',
       'Reputation': 'Repu|tation', 'Conversation': 'Conver|sation', 'Assistant': 'Assis|tant',
       'Receptionist': 'Recep|tionist', 'Reporting': 'Report|ing', 'Membership': 'Member|ship',
       'Management': 'Manage|ment', 'Automation': 'Auto|mation', 'Retention': 'Reten|tion',
       'Onboarding': 'On|boarding', 'Marketing': 'Market|ing'}

def box_name(name):
    """Escaped name with soft hyphens at natural breaks, so long English words never split mid-syllable."""
    out = html.escape(name)
    for w, h in SHY.items():
        out = re.sub(r'\b' + w + r'\b', h.replace('|', '&shy;'), out)
    return out

def pairs(s, sep='||'):
    return [x.split('|') for x in s.split(sep)]

def emit_js():
    src = (S / 'services.js').read_text()
    h = hashlib.sha1(src.encode()).hexdigest()[:10]
    out = SITE / 'assets' / f'services.{h}.js'
    out.parent.mkdir(parents=True, exist_ok=True)
    for old in (SITE / 'assets').glob('services.*.js'):
        if old != out: old.unlink()
    out.write_text(src)
    return out.name

def logo_svg():
    d = (B.parent / 'logo' / 'wordmark_d.txt').read_text().strip()
    dm = (B.parent / 'logo' / 'mena_d.txt').read_text().strip()
    vb = (B.parent / 'logo' / 'viewbox_mena.txt').read_text().strip()
    return (f'<svg viewBox="{vb}" role="img" aria-label="Gotya MENA"><path fill="#fff" fill-rule="evenodd" d="{d}"/>'
            f'<path fill="#fff" d="{dm}"/></svg>')

def head_css(cfg):
    t = (B / 'template.html').read_text()
    i = t.index('<link rel="icon"'); j = t.index('</style>')
    span = t[i:j].replace('{{FONT_URL}}', cfg['font']).replace('{{FONT_D}}', cfg['fd']).replace('{{FONT_T}}', cfg['ft'])
    assert '{{' not in span
    # home-page rules this page never uses (round-13 review C2)
    for x in ('.plan-actions{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:6px}\n',
              '.plan-actions .btn.ghost{color:#05365C}\n', '#book-missing{font-size:14px}\n', '/* mobile book bar */\n'):
        assert span.count(x) == 1, x
        span = span.replace(x, '')
    return span + (S / 'services.css').read_text() + '</style>'

def build(lang):
    cfg = LANG[lang]
    T = json.loads((S / cfg['strings']).read_text())
    systems = json.loads((S / cfg['systems']).read_text())
    chmap = json.loads((S / 'channels.json').read_text())
    assert [s['n'] for s in systems] == list(range(1, 28))
    js_file = emit_js()
    ch = T['ch']

    # ---------- systems: compact boxes; each holds its full detail, shown in one shared dialog ----------
    gname = {'core': T['g_core'], 'ai': T['g_ai'], 'growth': T['g_growth']}
    who = {'c': T['ai_customer'], 'cf': T['who_cf'], 'a': T['ai_assistant'], 'b': T['who_b'], 't': T['who_t'], 'n': T['who_n']}

    def nb(t):
        """Keep a title with its name: 'Dr. Laila' and 'د. ليلى' never split across lines."""
        t = t.replace('Dr. ', 'Dr.\u00a0').replace('Eng. ', 'Eng.\u00a0')
        return re.sub(r'(?<![\u0600-\u06FF])د\. ', 'د.\u00a0', t)   # the title only, not a word ending in د

    def bubbles(lines):
        out = []
        for k, txt in pairs(lines):
            base, _, chan = k.partition('@')
            label = T['who_on'].format(w=who[base], c=chan) if chan else who[base]
            out.append(f'<li class="b-{"c" if base == "cf" else base}"><span class="who">{e(label)}</span>{e(nb(txt))}</li>\n')   # cf = female customer, styled as a customer
        return ''.join(out)

    ai_note = f'<p class="ex-note">{e(T["ex_ai_note"])}</p>'
    cards = []
    for s in systems:
        chips = ''.join(f'<li>{e(ch[k])}</li>' for k in chmap[str(s['n'])])
        how = ''.join(f'<li>{e(x)}</li>' for x in s['how'])
        inc = ''.join(f'<li>{e(x)}</li>' for x in s['inc'])
        ex = s.get('ex') or T['ai_ex'][str(s['n'])]
        cards.append(f'''<li id="sys-{s['n']}" data-g="{s['g']}" class="s-card g-{s['g']}">
<p class="s-meta"><span class="s-num">{s['n']:02d}</span><span class="s-grp">{e(gname[s['g']])}</span></p>
<h2 class="s-name"><a class="s-open" href="#sys-{s['n']}" aria-haspopup="dialog">{box_name(s['name'])}</a></h2>
<p class="s-tag">{e(s['tag'])}</p>
<p class="s-more" aria-hidden="true">{e(T['details'])}</p>
<div class="s-full">
<p class="s-what">{e(s['what'])}</p>
<div class="s-cols"><div><h3>{e(T['how'])}</h3><ol>{how}</ol></div><div><h3>{e(T['inc'])}</h3><ul class="ticks">{inc}</ul></div></div>
<div class="s-cols"><div><h3>{e(T['best'])}</h3><p>{e(s['best'])}</p></div><div><h3>{e(T['result'])}</h3><p>{e(s['result'])}</p></div></div>
<h3>{e(T['works'])}</h3><ul class="s-chips">{chips}</ul>
<div class="s-ex"><h3>{e(T['ai_example'])}</h3>
<p class="ex-ctx">{e(nb(ex['ctx']))}</p>{ai_note if s['g'] == 'ai' else ''}
<ul class="chat">
{bubbles(ex['lines'])}</ul>
<p class="ai-res"><b>{e(T['ai_result'])}:</b> {e(nb(ex['res']))}</p></div>
</div>
</li>''')
    dialog = f'''<dialog id="sys-dlg" class="s-dlg" aria-labelledby="sys-dlg-h">
<div class="dlg-in">
<div class="dlg-bar"><button type="button" data-step="-1" aria-label="{e(T['prev_label'])}">{e(T['prev'])}</button><button type="button" data-step="1" aria-label="{e(T['next_label'])}">{e(T['next'])}</button><button type="button" class="dlg-x" data-dlg-close>{e(T['close'])}</button></div>
<div class="dlg-body">
<p class="s-meta"><span class="s-num" data-f="num"></span><span class="s-grp" data-f="grp"></span></p>
<h2 id="sys-dlg-h" tabindex="-1" data-f="name">{e(T['sys_h'])}</h2>
<p class="dlg-tag" data-f="tag"></p>
<div class="s-full" data-f="full"></div>
</div>
<div class="dlg-foot"><button type="button" class="btn primary" id="cl-toggle">{e(T['cl_add'])}</button><p class="dlg-status" role="status"></p></div>
</div>
</dialog>'''
    cdu = ''.join(f'<span class="cd-u"><b data-cd="{k}">0</b><span data-cdl="{k}">{e(T['cd_' + k])}</span></span>' for k in 'dhm')
    welcome = f'''<div class="s-welcome" id="welcome" hidden>
<div class="w-main"><p class="w-hi" data-w="hi">{e(T['w_hi'])}</p><p class="cd-when" data-w="when" hidden></p></div>
<div class="cd" hidden>
<p class="cd-label">{e(T['cd_label'])}</p>
<p class="cd-grid">{cdu}</p>
<p class="cd-now" hidden>{e(T['cd_now'])}</p>
</div>
<details class="cd-set" hidden><summary data-w="set">{e(T['set_add'])}</summary>
<form class="cd-form"><label for="cd-in">{e(T['set_label'])}</label><input id="cd-in" type="datetime-local"><button type="submit" class="btn primary">{e(T['set_save'])}</button><button type="button" class="cd-clear" hidden>{e(T['set_clear'])}</button>
<p class="cd-msg" role="status"></p><p class="cd-note">{e(T['set_note'])}</p></form>
</details>
</div>'''
    systems_html = f'''<section class="band s-sys" id="systems" aria-labelledby="h-sys">
  <div class="wrap">
    <div class="head">{welcome}<h1 id="h-sys" tabindex="-1">{e(T['wait_h'])}</h1></div>
    <h2 class="sr-only" id="h-grid">{e(T['sys_h'])}</h2>
    <ul class="s-grid" id="sys-grid">
{chr(10).join(cards)}
    </ul>
    <p class="note">{e(T['channels_note'])}</p>
  </div>
{dialog}
</section>'''

    # ---------- AI agents we can add (round 15; sources in CONNECTIONS_SOURCES.md) ----------
    ags = ''.join(f'''
<li id="ag-{i}" class="ag-card" data-num="{e(T['ag_num'])}"><p class="s-meta"><span class="s-grp">{e(T['ag_tag'])}</span></p>
<h3 class="ag-name" tabindex="-1">{e(a['name'])}</h3>
<p class="ag-what">{e(a['what'])}</p>
<p class="ag-ex"><span class="ag-ex-l">{e(T['ag_ex'])}</span> {e(a['ex'])}</p></li>''' for i, a in enumerate(T['agents'], 1))
    agents_html = f'''<section class="band s-agents" id="agents" aria-labelledby="h-ag">
  <div class="wrap">
    <div class="head"><h2 id="h-ag">{e(T['ag_h'])}</h2><p class="lede">{e(T['ag_lede'])}</p></div>
    <ul class="ag-grid" id="ag-grid">{ags}
    </ul>
    <p class="note">{e(T['ag_note'])}</p>
  </div>
</section>'''

    # ---------- AI ----------
    rules = ''.join(f'<li>{e(r)}</li>' for r in T['ai_rules'].split('|'))
    exs = []
    for s in [x for x in systems if x['g'] == 'ai']:
        ex = T['ai_ex'][str(s['n'])]
        exs.append(f'''<li class="ai-card">
<h3>{e(s['name'])}</h3>
<p class="ai-what">{e(s['tag'])}</p>
<p class="ai-ctx"><span>{e(T['ai_example'])}</span> {e(nb(ex['ctx']))}</p>
<ul class="chat">
{bubbles(ex['lines'])}</ul>
<p class="ai-res"><b>{e(T['ai_result'])}:</b> {e(nb(ex['res']))}</p>
</li>''')
    ai_html = f'''<section class="band s-ai" id="ai" aria-labelledby="h-ai">
  <div class="wrap">
    <div class="head"><h2 id="h-ai">{e(T['ai_h'])}</h2><p class="lede">{e(T['ai_lede'])}</p></div>
    <div class="ai-rules"><h3>{e(T['ai_rules_h'])}</h3><ul class="ticks">{rules}</ul></div>
    <p class="note ai-note">{e(T['ai_example_note'])}</p>
    <ul class="ai-grid">
{chr(10).join(exs)}
    </ul>
  </div>
</section>'''

    # ---------- connections ----------
    groups = []
    for h, items in T['conn_groups']:
        dl = ''.join(f'<div><dt>{e(a)}</dt><dd>{e(b)}</dd></div>\n' for a, b in pairs(items))
        groups.append(f'<li class="c-card"><h3>{e(h)}</h3>\n<dl>\n{dl}</dl></li>')
    rows = ''.join(f'<tr><th scope="row">{e(a)}</th><td>{e(b)}</td></tr>\n' for a, b in pairs(T['conn_ai_rows']))
    conn_html = f'''<section class="band s-conn" id="connections" aria-labelledby="h-conn">
  <div class="wrap">
    <div class="head"><h2 id="h-conn">{e(T['conn_h'])}</h2><p class="lede">{e(T['conn_lede'])}</p></div>
    <ul class="c-grid">
{chr(10).join(groups)}
    </ul>
    <div class="c-ai"><h3>{e(T['conn_ai_h'])}</h3><table><tbody>
{rows}</tbody></table></div>
    <p class="note">{e(T['conn_note'])}</p>
  </div>
</section>'''

    faq = '\n'.join(f'<details><summary><span>{e(q)}</span></summary><p>{e(a)}</p></details>' for q, a in T['faq'])
    rest = f'''<section class="band" id="faq" aria-labelledby="h-faq">
  <div class="wrap">
    <div class="head"><h2 id="h-faq">{e(T['faq_h'])}</h2></div>
    <div class="faq">
{faq}
    </div>
  </div>
</section>'''

    steps_ = ''.join(f'<li><h3>{e(t)}</h3><p>{e(d)}</p></li>' for t, d in T['call_steps'])
    ready_ = ''.join(f'<li>{e(x)}</li>' for x in T['ready_items'])
    plan_html = f'''<section class="band s-plan" id="call-list" aria-labelledby="h-oncall">
  <div class="wrap plan-cols">
    <div class="cl-box" hidden>
      <h2 id="h-cl" tabindex="-1">{e(T['cl_h'])}</h2>
      <p class="lede">{e(T['cl_lede'])}</p>
      <p class="cl-empty" id="cl-empty">{e(T['cl_empty'])}</p>
      <ol class="cl-items" id="cl-items" hidden></ol>
      <div class="cl-tools" hidden><button type="button" class="btn primary" id="cl-copy">{e(T['cl_copy'])}</button><button type="button" class="btn" id="cl-send" hidden>{e(T['cl_send'])}</button><p id="cl-status" role="status"></p></div>
    </div>
    <div class="oncall">
      <h2 id="h-oncall">{e(T['call_h'])}</h2>
      <ol class="oc-steps">{steps_}</ol>
      <h3 class="oc-ready">{e(T['ready_h'])}</h3>
      <ul class="ticks">{ready_}</ul>
    </div>
  </div>
</section>'''
    i18n = {k: T[k] for k in ('ag_lede_js', 'cd_two_alone', 'w_hi', 'w_hi_name', 'cd_when', 'cd_forms', 'set_add', 'set_change', 'set_bad', 'cl_add', 'cl_rm_btn',
                              'cl_added', 'cl_removed', 'cl_remove', 'cl_remove_label', 'cl_box_label', 'cl_copied', 'cl_copy_fail', 'cl_copy_title',
                              'cl_sending', 'cl_sent', 'cl_send_fail')}
    config_json = json.dumps({'send_url': SEND_URL}, ensure_ascii=True).replace('</', '<\\/')
    i18n_json = json.dumps(i18n, ensure_ascii=False).replace('</', '<\\/')
    logo = logo_svg()
    other_url = BASE + ('/services/ar/' if lang == 'en' else '/services/')
    page = f'''<!DOCTYPE html>
<html lang="{'ar' if lang == 'ar' else 'en'}" dir="{T['dir']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(T['title'])}</title>
<meta name="description" content="{e(T['meta_desc'])}">
<meta property="og:title" content="{e(T['title'])}">
<meta property="og:description" content="{e(T['og_desc'])}">
<meta property="og:type" content="website">
<meta name="twitter:card" content="summary">
<meta name="robots" content="noindex">
<link rel="alternate" hreflang="{lang}" href="{cfg['self_url']}">
<link rel="alternate" hreflang="{cfg['other_lang']}" href="{other_url}">
<link rel="alternate" hreflang="x-default" href="{BASE}/services/">
<meta property="og:url" content="{cfg['self_url']}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{head_css(cfg)}
</head>
<body class="svc">
<a class="skip" href="#main">{e(T['skip'])}</a>
<header class="top">
  <div class="wrap">
    <a class="logo" href="{cfg['home']}" aria-label="{e(T['logo_home'])}">{logo}</a>
    <nav id="site-nav" aria-label="{e(T['nav_main'])}">
      <a href="#systems">{e(T['nav_systems'])}</a>
      <a href="#ai">{e(T['nav_ai'])}</a>
      <a href="#connections">{e(T['nav_conn'])}</a>
      <a href="#faq">{e(T['nav_faq'])}</a>
      <a class="lang" href="{cfg['other']}" lang="{cfg['other_lang']}" hreflang="{cfg['other_lang']}">{e(T['switch_label'])}</a>
      <a class="btn light cl-link" href="#call-list" hidden>{e(T['cl_h'])} <span class="cl-n"></span></a>
    </nav>
    <button type="button" id="menu-btn" aria-expanded="false" aria-controls="site-nav" data-menu="{e(T['menu'])}" data-close="{e(T['close'])}">{e(T['menu'])}</button>
  </div>
</header>
<main id="main">
{systems_html}
{agents_html}
{plan_html}
{ai_html}
{conn_html}
{rest}
</main>
<footer>
  <div class="wrap">
    <div>{logo}<p class="tagline">{e(T['tagline'])}</p><p style="color:#C9DAEA;max-width:40ch">{e(T['foot_desc'])}</p></div>
    <div><h3>{e(T['foot_explore'])}</h3><ul><li><a href="{cfg['home']}">{e(T['foot_home'])}</a></li><li><a href="#systems">{e(T['nav_systems'])}</a></li><li><a href="#ai">{e(T['nav_ai'])}</a></li><li><a href="#connections">{e(T['nav_conn'])}</a></li><li><a href="#faq">{e(T['nav_faq'])}</a></li></ul></div>
    <div class="sources"><p>{e(T['copyright'])}</p></div>
  </div>
</footer>
<aside id="mbar" aria-label="{e(T['cl_h'])}" hidden><a class="btn primary cl-link" href="#call-list">{e(T['cl_h'])} <span class="cl-n"></span></a></aside>
<script type="application/json" id="gx-i18n">{i18n_json}</script>
<script type="application/json" id="gx-config">{config_json}</script>
<script src="{cfg['prefix']}assets/{js_file}" defer></script>
</body>
</html>
'''
    # keep every line short enough for the upload path (bytes); wrap long logo path data at spaces
    def wrap_d(m):
        parts, lines, line = m.group(1).split(' '), [], ''
        for p_ in parts:
            if len(line) + len(p_) > 900: lines.append(line); line = p_
            else: line = (line + ' ' + p_) if line else p_
        return ' d="' + '\n'.join(lines + [line]) + '"'
    page = re.sub(r' d="([^"]{1000,})"', wrap_d, page)
    page = re.sub(r'(?<!\n)(<button |<li[ >]|<details>|<p class="s-|<h3>|<h4>)', r'\n\1', page)
    longest = max(len(l.encode()) for l in page.split('\n'))
    assert longest < 1800, f'line too long: {longest} bytes'
    out = SITE / cfg['out']
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(page)
    print('built', lang, out.relative_to(SITE), len(page.encode()), 'bytes; longest line', longest)

if __name__ == '__main__':
    for lang in (sys.argv[1:] or ['en', 'ar']):
        build(lang)
