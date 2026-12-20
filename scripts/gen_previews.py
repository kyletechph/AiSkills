"""Regenerate: python3 web/scripts/gen_previews.py"""
"""Animated SVG preview art for skills and plugins (320x180, dark, matches the Figma previews)."""
import os
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'previews')
W,H=320,180
V='#8B5CF6'; V2='#A78BFA'; V3='#C4B5FD'; P='#FF9FFC'; B='#60A5FA'; G='#4ADE80'; Y='#FBBF24'; R='#F87171'
PANEL='#17171A'; INNER='#211F29'

STYLE='''<style>
.f{animation:float 6s ease-in-out infinite}
.f2{animation:float 7s ease-in-out -2s infinite}
.pulse{transform-box:fill-box;transform-origin:center;animation:pulse 2.4s ease-in-out infinite}
.blink{animation:blink 1s steps(1) infinite}
.grow{transform-box:fill-box;transform-origin:left center;animation:grow 4s cubic-bezier(.16,1,.3,1) infinite}
.growy{transform-box:fill-box;transform-origin:center bottom;animation:growy 3.2s ease-in-out infinite}
.draw{stroke-dasharray:var(--len,400);stroke-dashoffset:var(--len,400);animation:draw 4.5s ease-in-out infinite}
.pop{transform-box:fill-box;transform-origin:center;animation:pop 4s cubic-bezier(.34,1.56,.64,1) infinite}
.spin{transform-box:fill-box;transform-origin:center;animation:spin 14s linear infinite}
.slide{animation:slide 5s ease-in-out infinite}
.fade{animation:fade 4s ease-in-out infinite}
@keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-5px)}}
@keyframes pulse{0%,100%{transform:scale(1);opacity:.85}50%{transform:scale(1.18);opacity:1}}
@keyframes blink{50%{opacity:0}}
@keyframes grow{0%{transform:scaleX(0)}45%,85%{transform:scaleX(1)}100%{transform:scaleX(0)}}
@keyframes growy{0%,100%{transform:scaleY(.35)}50%{transform:scaleY(1)}}
@keyframes draw{0%{stroke-dashoffset:var(--len,400)}50%,80%{stroke-dashoffset:0}100%{stroke-dashoffset:var(--len,400)}}
@keyframes pop{0%,10%{transform:scale(0);opacity:0}25%,85%{transform:scale(1);opacity:1}100%{transform:scale(0);opacity:0}}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes slide{0%,100%{transform:translateX(0)}50%{transform:translateX(var(--dx,40px))}}
@keyframes fade{0%,100%{opacity:.25}50%{opacity:1}}
@media (prefers-reduced-motion:reduce){*{animation:none!important;stroke-dashoffset:0!important}}
</style>'''

def d(ms): return f' style="animation-delay:{ms}ms"'
def panel(x,y,w,h,r=8,fill=PANEL,cls=''):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" fill="{fill}" fill-opacity=".9" stroke="#fff" stroke-opacity=".09" class="{cls}"/>'
def line(x,y,w,op=.35,color='#fff',h=3,cls='',delay=0):
    return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{h/2}" fill="{color}" fill-opacity="{op}" class="{cls}"{d(delay) if delay else ""}/>'
def dots(x,y):
    return ''.join(f'<circle cx="{x+i*7}" cy="{y}" r="2" fill="#fff" fill-opacity=".18"/>' for i in range(3))
def window(x,y,w,h,cls=''):
    return f'<g class="{cls}">{panel(x,y,w,h)}{dots(x+9,y+8)}<line x1="{x}" y1="{y+15}" x2="{x+w}" y2="{y+15}" stroke="#fff" stroke-opacity=".07"/></g>'
def text(x,y,s,size=9,color='#fff',op=.85,weight=600,mono=False,anchor='start',cls=''):
    fam='ui-monospace,SFMono-Regular,Menlo,monospace' if mono else 'Inter,ui-sans-serif,system-ui,sans-serif'
    return f'<text x="{x}" y="{y}" font-family="{fam}" font-size="{size}" font-weight="{weight}" fill="{color}" fill-opacity="{op}" text-anchor="{anchor}" class="{cls}">{s}</text>'
def check(cx,cy,color=G,cls='pop',delay=0,r=6):
    return f'<g class="{cls}"{d(delay)}><circle cx="{cx}" cy="{cy}" r="{r}" fill="{color}" fill-opacity=".18" stroke="{color}" stroke-opacity=".7"/><path d="M{cx-2.6} {cy} l1.8 1.9 l3.4 -3.8" stroke="{color}" stroke-width="1.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>'
def code(x,y,rows,gap=9):
    out=''
    for i,row in enumerate(rows):
        cx=x
        for w,c in row:
            out+=line(cx,y+i*gap,w,.8 if c!='#fff' else .3,c,3)
            cx+=w+4
    return out

def svg(name, body, g1=V, g2=P, g1o=.5, g2o=.22):
    s=f'''<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360" viewBox="0 0 {W} {H}" fill="none">
<defs>
<radialGradient id="g1" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(160 95) rotate(90) scale(110 170)"><stop stop-color="{g1}" stop-opacity="{g1o}"/><stop offset="1" stop-color="{g1}" stop-opacity="0"/></radialGradient>
<radialGradient id="g2" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="translate(250 30) rotate(90) scale(90 120)"><stop stop-color="{g2}" stop-opacity="{g2o}"/><stop offset="1" stop-color="{g2}" stop-opacity="0"/></radialGradient>
</defs>
{STYLE}
<rect width="{W}" height="{H}" fill="#0B0B0C"/><rect width="{W}" height="{H}" fill="url(#g1)"/><rect width="{W}" height="{H}" fill="url(#g2)"/>
{body}
</svg>
'''
    open(os.path.join(OUT,name+'.svg'),'w').write(s)

# ---------------- Coding ----------------
svg('react-component-builder', window(22,30,150,120,'f') + code(34,58,[[(18,V2),(40,'#fff'),(16,P)],[(10,'#fff'),(30,B),(22,'#fff')],[(10,'#fff'),(26,V3),(40,'#fff')],[(18,V2),(34,'#fff')],[(30,'#fff'),(20,P)],[(14,V2)]],11)
 + f'<line x1="65" y1="122" x2="65" y2="128" stroke="{V3}" class="blink"/>'
 + window(188,48,110,90,'f2') + f'<rect x="210" y="80" width="66" height="22" rx="11" fill="{V}" class="pulse"/>' + line(222,89.5,42,.9,'#fff',3) + line(206,116,78,.2))
svg('code-review-coach', window(20,24,200,132) + ''.join(
    f'<rect x="30" y="{48+i*14}" width="180" height="11" rx="2" fill="{c}" fill-opacity=".10"/>'+text(34,56+i*14,s,8,c,.9,700,True)+line(44,52+i*14,w,.35)
    for i,(s,c,w) in enumerate([('-',R,120),('+',G,140),('+',G,96),(' ','#fff',130),('-',R,70),('+',G,150)]))
 + f'<g class="pop">{panel(196,60,104,46,10,INNER)}{line(208,74,70,.6)}{line(208,84,52,.35)}{line(208,94,62,.35)}</g>' + check(282,52,G,'pop',600,8), V, G, .45, .14)
svg('api-docs-writer', window(22,26,276,128) + f'<rect x="36" y="50" width="30" height="14" rx="4" fill="{G}" fill-opacity=".18"/>'+text(51,60,'GET',8,G,1,700,True,'middle')+line(74,55,90,.6)
 + panel(36,74,248,66,6,INNER) + code(48,86,[[(6,'#fff'),(30,V3),(40,P)],[(14,'#fff'),(26,V3),(22,B)],[(14,'#fff'),(30,V3),(50,G)],[(6,'#fff')]],12)
 + line(48,86,220,.12,'#fff',36,'grow'), B, V, .45, .25)
svg('git-commit-writer', f'<path d="M40 120 H280" stroke="{V2}" stroke-width="2" class="draw" style="--len:240"/><path d="M110 120 C130 120 130 80 150 80 H220 C240 80 240 120 260 120" stroke="{P}" stroke-width="2" class="draw" style="--len:220;animation-delay:400ms"/>'
 + ''.join(f'<circle cx="{x}" cy="{y}" r="6" fill="#0B0B0C" stroke="{c}" stroke-width="2" class="pop"{d(i*300)}/>' for i,(x,y,c) in enumerate([(60,120,V2),(110,120,V2),(170,80,P),(210,80,P),(260,120,V2)]))
 + f'<g class="f">{panel(80,26,170,36,8)}{text(92,48,"feat:",9,V3,1,700,True)}{line(124,44,92,.5)}<line x1="222" y1="38" x2="222" y2="50" stroke="{V3}" class="blink"/></g>')
svg('test-writer', window(40,22,240,136) + ''.join(
    check(62,52+i*20,G,'pop',i*450)+line(76,50+i*20,[150,120,170,96,140][i],.45) for i in range(5))
 + f'<rect x="56" y="148" width="208" height="4" rx="2" fill="#fff" fill-opacity=".08"/><rect x="56" y="148" width="208" height="4" rx="2" fill="{G}" class="grow"/>', G, V, .3, .25)
svg('bug-hunter', window(22,24,276,132) + ''.join(line(40,48+i*12,w,.3) for i,w in enumerate([150,120,180,90,160,130,110,170]))
 + f'<rect x="34" y="81" width="252" height="10" rx="2" fill="{R}" fill-opacity=".18" class="fade"/>'
 + f'<g class="slide" style="--dx:120px"><circle cx="90" cy="86" r="22" stroke="{V3}" stroke-width="3" fill="{V}" fill-opacity=".12"/><path d="M106 102 L122 118" stroke="{V3}" stroke-width="5" stroke-linecap="round"/></g>', R, V, .25, .3)
svg('sql-query-helper', window(20,22,130,136) + code(32,48,[[(40,B),(16,'#fff')],[(26,B),(40,'#fff')],[(30,B),(30,'#fff'),(20,P)],[(40,B),(36,'#fff')],[(24,B),(20,'#fff')]],13)
 + panel(166,38,136,104,8) + ''.join(f'<line x1="166" y1="{58+i*21}" x2="302" y2="{58+i*21}" stroke="#fff" stroke-opacity=".08"/>' for i in range(4)) + f'<line x1="212" y1="38" x2="212" y2="142" stroke="#fff" stroke-opacity=".08"/><line x1="258" y1="38" x2="258" y2="142" stroke="#fff" stroke-opacity=".08"/>'
 + ''.join(line(176+c*46,46+r*21,26,.5 if r else .8,V3 if r==0 else '#fff') for r in range(5) for c in range(3))
 + f'<rect x="167" y="80" width="134" height="20" fill="{V}" fill-opacity=".22" class="fade"/>', B, V, .4, .25)
svg('regex-explainer', f'<g class="f">{panel(30,38,260,34,8)}{text(44,60,"^[a-z0-9]+(-[a-z0-9]+)*$",12,V3,1,600,True)}</g>'
 + ''.join(f'<g class="pop"{d(i*350)}><rect x="{x}" y="98" width="{w}" height="22" rx="11" fill="{c}" fill-opacity=".16" stroke="{c}" stroke-opacity=".6"/>{line(x+10,107.5,w-20,.7,c)}</g>' for i,(x,w,c) in enumerate([(30,70,G),(108,92,G),(208,82,R)]))
 + ''.join(f'<g class="pop"{d(400+i*350)}>{check(x,138,G if ok else R)}</g>' for i,(x,ok) in enumerate([(65,1),(154,1),(249,0)])), V, G, .45, .15)

# ---------------- UI/UX ----------------
svg('ux-audit-checklist', window(22,24,170,132) + panel(36,48,142,22,5,INNER) + ''.join(panel(36+i*49,78,44,36,5,INNER) for i in range(3)) + f'<rect x="36" y="124" width="60" height="16" rx="8" fill="{V}"/>'
 + ''.join(f'<g class="pulse"{d(i*500)}><circle cx="{x}" cy="{y}" r="8" fill="{P}"/>{text(x,y+3.2,str(i+1),9,"#0B0B0C",1,800,False,"middle")}</g>' for i,(x,y) in enumerate([(176,52),(132,76),(100,128)]))
 + panel(206,40,94,100,8) + ''.join(check(220,60+i*20,G if i<2 else Y,'pop',i*400)+line(232,58+i*20,52,.4) for i in range(4)))
svg('wireframe-generator', panel(46,20,228,140,8) + ''.join(
    f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="4" stroke="{V3}" stroke-opacity=".7" stroke-dasharray="4 3" fill="#fff" fill-opacity=".02" class="fade"{d(i*300)}/>'
    for i,(x,y,w,h) in enumerate([(58,30,204,14),(58,52,124,46),(190,52,72,46),(58,106,64,42),(128,106,64,42),(198,106,64,42)]))
 + f'<path d="M58 52 L182 98 M182 52 L58 98" stroke="{V3}" stroke-opacity=".25"/>')
svg('design-tokens-builder', ''.join(f'<rect x="{30+i*30}" y="30" width="24" height="42" rx="6" fill="{c}" class="pop"{d(i*150)}/>' for i,c in enumerate(['#0B0B0C','#27272A',V,V3,P,B]))
 + text(230,62,'Aa',34,'#fff',.95,700) + ''.join(text(230+i*20,84,'Aa',[14,11,9][i],V3,.7,600) for i in range(3))
 + ''.join(f'<rect x="30" y="{100+i*12}" width="{[16,32,48,72,104,150][i]}" height="7" rx="2" fill="{V2}" fill-opacity=".7" class="grow"{d(i*200)}/>' for i in range(6))
 + ''.join(f'<rect x="{214+i*22}" y="{116}" width="18" height="18" rx="{[0,3,6,9][i]}" stroke="{P}" stroke-opacity=".8"/>' for i in range(4)))

# ---------------- Graphic design ----------------
svg('brand-poster-designer', f'<g class="f">{panel(104,14,112,152,4,"#151319")}'
 + ''.join(f'<line x1="{104+i*18.7}" y1="14" x2="{104+i*18.7}" y2="166" stroke="{V3}" stroke-opacity=".10"/>' for i in range(1,6))
 + f'<circle cx="190" cy="54" r="26" fill="{P}" fill-opacity=".85" class="pulse"/><rect x="118" y="40" width="44" height="44" fill="{V}" class="spin"/>'
 + line(118,104,84,.95,'#fff',9)+line(118,118,60,.95,'#fff',9)+line(118,138,70,.4)+line(118,146,50,.4)+f'<rect x="186" y="146" width="18" height="10" rx="2" fill="{V3}" fill-opacity=".7"/></g>', V, P)
svg('social-post-layouts', ''.join(f'<g class="{c}">{panel(x,y,w,h,8)}<rect x="{x+6}" y="{y+6}" width="{w-12}" height="{h*0.55}" rx="5" fill="{col}" fill-opacity=".55"/>{line(x+8,y+h*0.55+14,w*0.6,.7)}{line(x+8,y+h*0.55+22,w*0.4,.35)}</g>'
    for x,y,w,h,col,c in [(28,20,78,140,V,'f'),(118,44,92,92,P,'f2'),(222,58,76,62,B,'f')]))
svg('color-palette-generator', ''.join(
    f'<g class="pop"{d(i*180)}><rect x="{24+i*46}" y="32" width="40" height="96" rx="8" fill="{c}"/>{text(44+i*46,120,"AA",7,"#fff" if i<3 else "#0B0B0C",.9,800,False,"middle")}</g>'
    for i,c in enumerate(['#2E1065','#5B21B6',V,V2,V3,'#EDE9FE']))
 + ''.join(f'<rect x="{24+i*23}" y="140" width="19" height="12" rx="3" fill="{c}" class="fade"{d(i*160)}/>' for i,c in enumerate(['#831843','#BE185D','#EC4899',P,'#FBCFE8','#172554','#1D4ED8',B,'#BFDBFE','#14532D','#16A34A',G])), V, P, .35, .3)

# ---------------- Writing ----------------
svg('blog-post-outliner', window(40,20,240,140) + line(56,44,120,.9,'#fff',7) + ''.join(
    f'<g class="pop"{d(i*350)}><rect x="{56+ind*14}" y="{62+i*15}" width="6" height="6" rx="{3 if ind else 1}" fill="{V3 if not ind else P}"/>{line(68+ind*14,63.5+i*15,w,.55 if not ind else .3)}</g>'
    for i,(ind,w) in enumerate([(0,110),(1,90),(1,120),(0,96),(1,80),(0,130)])))
svg('email-rewriter', f'<g>{panel(18,30,124,120,8)}' + ''.join(line(30,48+i*9,w,.28) for i,w in enumerate([100,96,104,80,100,90,98,60,100,70,84])) + '</g>'
 + f'<path d="M150 90 H172" stroke="{V3}" stroke-width="2" class="draw" style="--len:30"/><path d="M166 84 L173 90 L166 96" stroke="{V3}" stroke-width="2" fill="none"/>'
 + f'<g class="f">{panel(180,46,122,88,8)}{line(192,64,90,.9,"#fff",4)}{line(192,78,80,.45)}{line(192,88,60,.45)}<rect x="192" y="104" width="46" height="16" rx="8" fill="{V}"/></g>')
svg('seo-meta-writer', f'<g class="f">{panel(26,30,268,94,10)}<circle cx="44" cy="50" r="7" fill="{V}"/>{line(58,47,90,.4)}'
 + line(40,66,200,.95,B,6,'grow') + line(40,82,236,.45) + line(40,92,210,.45) + line(40,102,120,.45) + '</g>'
 + f'{panel(26,136,268,20,6)}<rect x="34" y="143" width="200" height="6" rx="3" fill="{G}" class="grow"/>{text(286,149,"58/60",7,G,.9,700,True,"end")}', B, V, .4, .25)
svg('readme-writer', window(52,16,216,148) + text(66,46,'#',14,V3,1,800,True) + line(80,38,110,.9,'#fff',7)
 + ''.join(f'<rect x="{66+i*40}" y="54" width="34" height="9" rx="4.5" fill="{c}" fill-opacity=".7"/>' for i,c in enumerate([G,B,V2]))
 + line(66,74,170,.35)+line(66,82,150,.35) + panel(66,94,186,30,5,'#0B0B0C') + text(76,112,'$ npm install',8,G,.9,600,True,'start','')
 + f'<line x1="140" y1="104" x2="140" y2="115" stroke="{G}" class="blink"/>' + line(66,134,160,.35)+line(66,142,120,.35))

# ---------------- Productivity ----------------
svg('meeting-notes-summarizer', ''.join(f'<rect x="{24+i*6}" y="{90-h/2}" width="3" height="{h}" rx="1.5" fill="{V2}" class="growy"{d((i*137)%1200)}/>' for i,h in enumerate([10,22,36,18,44,30,14,40,26,12,34,20,8,28,38,16])) 
 + f'<path d="M128 90 H150" stroke="{V3}" stroke-width="2"/><path d="M145 84 L151 90 L145 96" stroke="{V3}" stroke-width="2" fill="none"/>'
 + f'<g class="f">{panel(160,26,140,128,8)}{line(172,42,70,.9,"#fff",5)}' + ''.join(check(178,64+i*20,[G,G,Y,B][i],'pop',i*350,5)+line(190,62+i*20,[80,70,90,60][i],.45) for i in range(4)) + '</g>')
svg('spreadsheet-formula-helper', panel(22,22,276,136,8) + f'<rect x="32" y="32" width="256" height="16" rx="4" fill="{INNER}"/>' + text(40,43,'fx',8,V3,1,800,True) + line(56,38.5,150,.55,G,3,'grow')
 + ''.join(f'<line x1="32" y1="{58+i*16}" x2="288" y2="{58+i*16}" stroke="#fff" stroke-opacity=".07"/>' for i in range(7)) + ''.join(f'<line x1="{32+i*64}" y1="58" x2="{32+i*64}" y2="154" stroke="#fff" stroke-opacity=".07"/>' for i in range(5))
 + ''.join(line(40+c*64,63+r*16,30+((r*7+c*13)%20),.35) for r in range(5) for c in range(4))
 + f'<rect x="224" y="138" width="64" height="16" fill="{G}" fill-opacity=".18" stroke="{G}" stroke-opacity=".8" class="pulse"/>' + line(232,144.5,36,.9,G), G, V, .25, .25)
svg('study-flashcards', ''.join(f'<g transform="rotate({r} 160 92)">{panel(96+o,40+o,128,80,10,"#1B1A20")}</g>' for r,o in [(-10,0),(-4,0)])
 + f'<g class="f">{panel(96,40,128,80,10,"#211F29")}{text(160,74,"Q",18,V3,1,800,False,"middle")}{line(126,88,68,.5)}{line(136,96,48,.3)}</g>'
 + f'<g class="pop">{panel(214,98,86,52,10,V)}{text(257,129,"A",16,"#fff",1,800,False,"middle")}</g>', V, B, .45, .25)

# ---------------- Video (draft) ----------------
svg('kinetic-type-guide', ''.join(f'<g class="pop"{d(i*450)}>{text(x,y,s,sz,c,1,800,False,"middle")}</g>' for i,(x,y,s,sz,c) in enumerate([(100,80,'MOVE',30,'#fff'),(210,80,'WITH',22,V3),(160,128,'RHYTHM',36,P)])))

# ---------------- Plugins ----------------
def pkg(x,y,s=1):
    return f'<g transform="translate({x} {y}) scale({s})"><g class="f"><rect x="-17" y="-17" width="34" height="34" rx="9" fill="{V}" fill-opacity=".25" stroke="{V3}" stroke-opacity=".7"/><path d="M-8 -3 L0 -8 L8 -3 L8 6 L0 10 L-8 6 Z M-8 -3 L0 1 L8 -3 M0 1 V10" stroke="{V3}" stroke-width="1.5" fill="none" stroke-linejoin="round"/></g></g>'
svg('motion-studio-kit', window(22,40,276,112) + ''.join(f'<rect x="{40+o}" y="{70+i*16}" width="{w}" height="9" rx="4.5" fill="{c}" fill-opacity=".75"/>' for i,(o,w,c) in enumerate([(0,120,V),(40,150,P),(90,110,B),(20,190,V2)]))
 + f'<g class="slide" style="--dx:200px"><line x1="52" y1="60" x2="52" y2="140" stroke="#fff" stroke-width="1.5"/><path d="M47 58 H57 L52 64 Z" fill="#fff"/></g>' + pkg(278,150))
svg('design-review-kit', window(22,22,196,136) + panel(36,46,168,24,5,INNER) + panel(36,78,80,64,5,INNER) + panel(124,78,80,64,5,INNER)
 + ''.join(f'<g class="pop"{d(i*500)}>{panel(x,y,64,22,6,"#2A1F3D")}{line(x+8,y+9.5,44,.7,V3)}</g><circle cx="{x-6}" cy="{y+11}" r="4" fill="{P}" class="pulse"/>' for i,(x,y) in enumerate([(150,40),(98,96),(214,110)]))
 + pkg(278,150))
svg('frontend-starter-kit', f'{panel(22,26,180,128,8,"#0F0F12")}{dots(31,34)}' + ''.join(
    f'<g class="fade"{d(i*450)}>{text(34,60+i*16,"$" if i%2==0 else "✓",8,G if i%2 else V3,1,700,True)}{line(46,56+i*16,[120,90,110,70,130,60][i],.5 if i%2==0 else .3)}</g>' for i in range(6))
 + f'{panel(212,58,90,96,8)}' + ''.join(f'<rect x="{224+ind*10}" y="{70+i*13}" width="7" height="7" rx="1.5" fill="{c}" fill-opacity=".8"/>{line(236+ind*10,71.5+i*13,w,.45)}' for i,(ind,w,c) in enumerate([(0,40,Y),(1,30,Y),(2,40,B),(2,34,B),(1,26,Y),(0,44,G)]))
 + pkg(278,150), V, B, .4, .25)
svg('brand-toolkit', f'<g class="f">{panel(26,34,118,112,10)}<circle cx="85" cy="78" r="22" fill="url(#g1)"/><path d="M85 60 L103 92 H67 Z" fill="{V}" class="pulse"/>{line(56,112,58,.9,"#fff",6)}{line(66,124,38,.4)}</g>'
 + ''.join(f'<rect x="{158+i*28}" y="40" width="24" height="44" rx="6" fill="{c}" class="pop"{d(i*200)}/>' for i,c in enumerate([V,P,'#0B0B0C',"#FAFAFA"]))
 + text(158,124,'Aa',28,'#fff',.95,800) + text(206,124,'Aa',20,V3,.8,400) + line(158,136,110,.35) + pkg(276,150), V, P)
svg('git-workflow-kit', f'<path d="M30 130 H290" stroke="{V2}" stroke-width="2"/><path d="M90 130 C110 130 110 96 130 96 H190 C210 96 210 130 230 130" stroke="{P}" stroke-width="2" class="draw" style="--len:200"/>'
 + ''.join(f'<circle cx="{x}" cy="{y}" r="5.5" fill="#0B0B0C" stroke="{c}" stroke-width="2"/>' for x,y,c in [(50,130,V2),(90,130,V2),(150,96,P),(190,96,P),(230,130,V2),(270,130,V2)])
 + f'<g class="pop">{panel(40,28,180,50,8)}<rect x="52" y="40" width="30" height="12" rx="6" fill="{G}" fill-opacity=".2"/>{text(67,49,"PR",7,G,1,800,False,"middle")}{line(90,44,110,.8)}{line(52,62,150,.35)}</g>' + pkg(278,150))
svg('writing-studio-kit', window(40,20,200,140) + line(56,46,120,.9,'#fff',6) + ''.join(line(56,62+i*11,w,.35) for i,w in enumerate([160,150,168,120,156,140,100]))
 + f'<rect x="56" y="72.5" width="96" height="2" fill="{R}" class="grow"/><rect x="130" y="82" width="56" height="7" rx="2" fill="{G}" fill-opacity=".3" class="fade"/>'
 + f'<line x1="188" y1="80" x2="188" y2="92" stroke="{V3}" class="blink"/>' + pkg(278,150))
print('ok')
