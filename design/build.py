import re,sys,os
D=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,D); from assets import A
SRC=D+'/src'; OUT=D+'/out/project'
inc={f[:-5]:open(f'{SRC}/inc/{f}').read() for f in os.listdir(f'{SRC}/inc')} if os.path.isdir(f'{SRC}/inc') else {}
D_ZDATA=D+'/zdata.js'; D_PHOTOS=D+'/photos.json'

# Onderschrift per foto: waar in het huis hij is gemaakt (in plaats van een beschrijvende titel)
LOC={'omgeving':'Keizersgracht','gevel':'Voorgevel aan de Keizersgracht','v0':'Kantoor · begane grond voorhuis','v1':'Kantoor · eerste verdieping voorhuis',
 'v2':'Kantoor · tweede verdieping voorhuis','v3':'Kantoor · derde verdieping voorhuis','v4':'Kantoor · vierde verdieping voorhuis','vs':'Souterrain voorhuis',
 'tro':'Hal en trappenhuis · begane grond','tr':'Overloop · trappenhuis','ad':'Dakterras','a0':'Zalen · belétage achterhuis',
 'as':'Keuken en woonkamer · souterrain achterhuis','a1':'Slaapkamers · eerste verdieping achterhuis','a2':'Tweede verdieping achterhuis',
 'a3':'Derde verdieping achterhuis','tuin':'Tuin','th':'Tuinhuis'}
CATLOC={'buiten':'Keizersgracht','voorhuis':'Voorhuis','trappenhuis':'Trappenhuis','achterhuis':'Achterhuis','tuin':'Tuin'}
def photos_with_loc():
    import json as _j, re as _re
    z=open(D_ZDATA).read()
    ph=_j.loads(_re.search(r'const PH = (\{.*?\});\n',z,_re.S).group(1))
    zone={}
    for k,lst in ph.items():
        for it in lst:
            zone.setdefault(it['src'],k)
            if it.get('src2'): zone.setdefault(it['src2'],k)
    P=_j.load(open(D_PHOTOS))
    for p in P:
        p['loc']=p['cap'] if p.get('cat')=='archief' else LOC.get(zone.get(p['src']),'') or CATLOC.get(p.get('cat'),'')
    return _j.dumps(P,ensure_ascii=False)

MOPEN=''
NAV=[('Overzicht','Main.dc.html'),('Geschiedenis','Geschiedenis-vlucht.dc.html'),('Rondleiding','Rondleiding-paneel.dc.html'),('Foto&#39;s','Fotos-per-ruimte.dc.html')]
def nav(m):
    active,tone=m.group(1),m.group(2)
    fg,mut,bd=('#F5F2EB','#E4E0D4','rgba(245,242,235,.28)') if tone=='dark' else ('#2E4034','#4A5047','#DCD6C8')
    links=''.join(f'<a href="{h}" style="color: {fg if n.startswith(active) else mut}; text-decoration: none; padding: 10px 0; border-bottom: 1px solid {"#A68A5B" if n.startswith(active) else "transparent"}">{n.replace("&#39;","’")}</a>' for n,h in NAV)
    btn=('background: #F5F2EB; color: #2E4034' if tone=='dark' else 'background: #2E4034; color: #F5F2EB')
    mlinks=''.join(f'<a href="{h}" style="color: #F5F2EB; text-decoration: none; font-family: \'Cormorant Garamond\', serif; font-size: 32px; line-height: 1.1; min-height: 56px; display: flex; align-items: center; justify-content: space-between; border-bottom: 1px solid rgba(245,242,235,.16)"{" aria-current=\"page\"" if n.startswith(active) else ""}>{n.replace("&#39;","’")}<span aria-hidden="true" style="width: 7px; height: 7px; border-radius: 50%; background: {"#CDB88E" if n.startswith(active) else "transparent"}"></span></a>' for n,h in NAV)
    mnav=f'''<details class="r-mob"{MOPEN} style="margin-left: auto">
<summary aria-label="Menu" style="display: flex; align-items: center; gap: 10px; min-height: 44px; padding: 0 4px; color: {fg}; font: 500 14px 'Inter Tight', sans-serif">Menu<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><path d="M4 8h16M4 16h16"></path></svg></summary>
<div style="position: absolute; left: 0; right: 0; top: 100%; z-index: 20; background: #2E4034; color: #F5F2EB; padding: 16px 20px 28px; display: flex; flex-direction: column; box-shadow: 0 18px 40px rgba(20,28,22,.28)">
<nav aria-label="Hoofdmenu">{mlinks}</nav>
<a href="#contact" style="margin-top: 28px; background: #F5F2EB; color: #2E4034; text-decoration: none; font: 500 15px 'Inter Tight', sans-serif; min-height: 52px; border-radius: 6px; display: flex; align-items: center; justify-content: center">Bezichtiging plannen</a>
<div style="margin-top: 20px; display: flex; justify-content: center; gap: 8px; font-size: 13px; letter-spacing: .08em; color: #C9CEC4"><a href="#" style="color: #F5F2EB; text-decoration: none; font-weight: 600; padding: 8px">NL</a>/<a href="#" style="color: #C9CEC4; text-decoration: none; padding: 8px">EN</a></div>
</div>
</details>'''

    stick=('position: relative' if tone=='dark' else 'position: sticky; top: 0; background: #F5F2EB')
    return f'''<header style="border-bottom: 1px solid {bd}; {stick}; z-index: 30">
<div class="r-hdr" style="max-width: 1312px; margin: 0 auto; padding: 14px clamp(20px, 4vw, 48px); display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px 32px">
<a href="Main.dc.html" style="font-family: 'Cormorant Garamond', serif; font-size: 22px; letter-spacing: .3em; color: {fg}; text-decoration: none; white-space: nowrap">DE WILDEMAN</a>
<nav class="r-desk" aria-label="Hoofdmenu" style="display: flex; flex-wrap: wrap; gap: 4px 28px; font-size: 14px; font-weight: 500">{links}</nav>
{mnav}
<div class="r-desk" style="display: flex; align-items: center; gap: 18px; font-size: 13px">
<span style="color: {mut}; letter-spacing: .08em"><a href="#" style="color: {fg}; text-decoration: none; font-weight: 600">NL</a> / <a href="#" style="color: {mut}; text-decoration: none">EN</a></span>
<a href="#contact" style="{btn}; text-decoration: none; font-weight: 500; font-size: 14px; padding: 12px 20px; border-radius: 6px; min-height: 44px; box-sizing: border-box; display: inline-flex; align-items: center">Bezichtiging plannen</a>
</div></div></header>'''
MIX=open(D+'/gen/contact_mix.js').read()
for f in sorted(os.listdir(SRC)):
    if not f.endswith('.dc.html'): continue
    s=open(f'{SRC}/{f}').read()
    s=re.sub(r'%%NAV:([^:]+):(\w+)%%',nav,s)
    s=s.replace('%%ZDATA%%',open(D_ZDATA).read())
    s=s.replace('%%PHOTOS%%',photos_with_loc())
    s=re.sub(r'%%INC:(\w+)%%',lambda m:inc[m.group(1)],s)
    s=re.sub(r'%%HEAD:([^%]+)%%',lambda m:inc['head'].replace('TITLE',m.group(1)),s)
    def img(m):
        k=m.group(1)
        if k not in A: raise SystemExit('missing '+k)
        return '/_blob/'+A[k]
    s=re.sub(r'@@(\w+)',img,s)
    if '{{ kcOn }}' in s:
        assert s.count('class Component extends DCLogic {')==1, f
        s=s.replace('class Component extends DCLogic {','class Component extends DCLogic {'+MIX,1)
        s=re.sub(r'(\n[ \t]*)renderVals\(\)(\s*)\{',lambda m:m.group(1)+'_rv()'+m.group(2)+'{',s,count=2)
        # de eerste match is de nieuwe renderVals uit MIX: die terugzetten
        s=s.replace('_rv() {\n    const v = this._rv()','renderVals() {\n    const v = this._rv()',1)
    assert '%%' not in s, f
    open(f'{OUT}/{f}','w').write(s); print(f,len(s))

# Mobiele borden: dezelfde pagina's, als telefoonbreedte op het canvas
MOB=['Main.dc.html','Rondleiding-paneel.dc.html','Geschiedenis-vlucht.dc.html','Fotos-per-ruimte.dc.html','Fotos-lightbox.dc.html']
for f in MOB:
    s=open(f'{OUT}/{f}').read()
    for g in MOB: s=s.replace(f'href="{g}"',f'href="M-{g}"')
    s=re.sub(r'"\$preview":\{"width":\d+','"$preview":{"width":390',s)
    open(f'{OUT}/M-{f}','w').write(s); print('M-'+f,len(s))
    if f=='Main.dc.html':
        t=s.replace('<details class="r-mob"','<details class="r-mob" open',1)
        assert t!=s
        open(f'{OUT}/M-Menu.dc.html','w').write(t)
