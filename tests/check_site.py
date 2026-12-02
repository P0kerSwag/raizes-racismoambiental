"""Validação estática, sem dependências: python3 tests/check_site.py."""
from pathlib import Path
from html.parser import HTMLParser
import json
root=Path(__file__).resolve().parents[1]
class Document(HTMLParser):
    def __init__(self,text):
        super().__init__();self.ids=[];self.refs=[];self.main=False;self.main_text=[];self.feed(text)
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.append(a['id'])
        if tag=='main':self.main=True
        if tag in ('a','link','script','img'):
            u=a.get('href',a.get('src'))
            if u:self.refs.append(u)
    def handle_endtag(self,tag):
        if tag=='main':self.main=False
    def handle_data(self,data):
        if self.main:self.main_text.append(data)
docs={f.name:Document(f.read_text()) for f in root.glob('*.html')}
errors=[]
for name,doc in docs.items():
    if len(doc.ids)!=len(set(doc.ids)):errors.append(f'{name}: ID duplicado')
    if len(' '.join(doc.main_text).strip())<100:errors.append(f'{name}: falta texto principal estático')
    for u in doc.refs:
        if u.startswith(('https:','http:','data:','mailto:')):continue
        filename,_,anchor=u.partition('#');filename=filename or name
        if not (root/filename).is_file():errors.append(f'{name}: arquivo ausente {u}')
        elif anchor and filename in docs and anchor not in docs[filename].ids:errors.append(f'{name}: âncora ausente {u}')
for f in (root/'data').glob('*.json'):
    items=json.loads(f.read_text())
    if not isinstance(items,list):errors.append(f'{f.name}: não é lista')
    for i,item in enumerate(items):
        if not item.get('fonte') or not item.get('url'):errors.append(f'{f.name}, {i}: falta fonte/URL')
print(f'{len(docs)} páginas verificadas; {len(errors)} erro(s).')
for err in errors:print(err)
raise SystemExit(bool(errors))
