"""Mechanical checks for strings_ar.json / systems_ar.json against the English sources."""
import json, re, sys
from pathlib import Path
S = Path(__file__).parent
en, ar = json.loads((S / 'strings_en.json').read_text()), json.loads((S / 'strings_ar.json').read_text())
se, sa = json.loads((S / 'systems_en.json').read_text()), json.loads((S / 'systems_ar.json').read_text())
errs, warns = [], []
DIALECT = ['مش ', 'عايز', 'إزاي', 'ازاي', 'دلوقتي', 'ليه ', 'كده', 'بتاع', ' شو ', 'إيش', 'علشان', 'عشان', 'بدّي', 'بدي ', 'وش ', 'زي ', 'هيك', 'لسه', 'برضه']
STIFF = ['يتم ', 'قام ب', 'حيث إن', 'حيث أن']
def walk(e, a, path):
    if isinstance(e, dict):
        if not isinstance(a, dict): errs.append(f'{path}: not an object'); return
        for k in e:
            if k not in a: errs.append(f'{path}.{k}: missing')
            else: walk(e[k], a[k], f'{path}.{k}')
        for k in a:
            if k not in e: errs.append(f'{path}.{k}: extra key')
    elif isinstance(e, list):
        if not isinstance(a, list) or len(a) != len(e): errs.append(f'{path}: list length {len(e)} vs {len(a) if isinstance(a, list) else "?"}'); return
        for i, (x, y) in enumerate(zip(e, a)): walk(x, y, f'{path}[{i}]')
    elif isinstance(e, str):
        if not isinstance(a, str): errs.append(f'{path}: not text'); return
        if e.count('||') != a.count('||') or e.count('|') != a.count('|'): errs.append(f'{path}: separator count differs')
        if sorted(re.findall(r'\{[a-z]+\}', e)) != sorted(re.findall(r'\{[a-z]+\}', a)): errs.append(f'{path}: placeholder differs')
        if re.search(r'<[a-zA-Z/]', a): errs.append(f'{path}: HTML tag')
        if re.search('[٠-٩۰-۹]', a): errs.append(f'{path}: Arabic-Indic digit')
        if '!' in a or '!' in a: errs.append(f'{path}: exclamation mark')
        for w in DIALECT:
            if w in f' {a} ': errs.append(f'{path}: dialect word «{w.strip()}»')
        for w in STIFF:
            if w in a: warns.append(f'{path}: stiff form «{w.strip()}»')
        latin_only = not re.search('[؀-ۿ]', a)
        if latin_only and path not in ('.lang', '.dir', '.switch_label') and re.search('[A-Za-z]{4}', e) and len(e) > 12:
            warns.append(f'{path}: no Arabic text')
for k in ('lang', 'dir', 'switch_label'):
    pass
walk({k: v for k, v in en.items() if k != 'search_syn'}, {k: v for k, v in ar.items() if k != 'search_syn'}, '')
if ar.get('lang') != 'ar' or ar.get('dir') != 'rtl' or ar.get('switch_label') != 'English': errs.append('lang/dir/switch_label values')
if len(sa) != 27: errs.append('systems_ar: need 27')
for x, y in zip(se, sa):
    if x['n'] != y.get('n') or x['g'] != y.get('g'): errs.append(f"system {x['n']}: n/g changed")
    walk({k: x[k] for k in x if k not in ('n', 'g')}, {k: y.get(k) for k in x if k not in ('n', 'g')}, f"sys{x['n']}")
# the same Arabic system name must be used wherever the AI examples / AI rows refer to it
names = [y.get('name', '') for y in sa]
if len(set(names)) != 27: errs.append('systems_ar: names not unique')
print('ERRORS', len(errs)); print('\n'.join(errs[:80]))
print('WARNINGS', len(warns)); print('\n'.join(warns[:40]))
sys.exit(1 if errs else 0)
