from random import Random
from pathlib import Path
r=Random(72)
parts=[]
def add(s):parts.append(s)
def p(d,f,more=''):add(f'<path d="{d}" fill="{f}" {more}/>')
add('''<svg class="land" viewBox="0 0 1000 570" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs>
<linearGradient id="o" x2="0" y2="1"><stop stop-color="#213e48"/><stop offset="1" stop-color="#437a79"/></linearGradient>
<linearGradient id="g" x2=".75" y2="1"><stop stop-color="#6b8751"/><stop offset=".52" stop-color="#7e8d50"/><stop offset="1" stop-color="#4f673d"/></linearGradient>
<radialGradient id="shade"><stop offset=".4" stop-color="#172a27" stop-opacity="0"/><stop offset="1" stop-color="#131e29" stop-opacity=".58"/></radialGradient>
<pattern id="waves" width="50" height="22" patternUnits="userSpaceOnUse"><path d="M4 13q6 -4 13 0m18 5q3 -2 9 0" fill="none" stroke="#a2c6ae" opacity=".19" stroke-width="1"/></pattern>
</defs><rect width="1000" height="570" fill="url(#o)"/><rect width="1000" height="570" fill="url(#waves)"/>''')
coast='M-10 112 Q39 108 88 71T189 52 Q221 32 279 49T353 73 Q386 59 432 30T526 2 Q569 25 604 31T661 63 Q706 54 753 79T831 80 Q890 48 927 83T1010 100 L1010 475 Q956 492 904 455T829 452 Q790 490 738 489T650 511 Q596 553 546 525T463 532 Q391 571 330 536T263 528 Q203 546 176 515T117 500 Q86 467 38 478T-10 464Z'
p(coast,'#243c30','transform="translate(0 11)" stroke="#486e67" stroke-width="12"')
p(coast,'url(#g)','stroke="#bac088" stroke-width="3"')
for d,f in [('M10 158Q130 91 260 155T505 166T790 153T1010 170L1010 280Q832 202 648 256T376 247T-18 280Z','#597240'),('M4 334Q83 302 190 342T387 363Q535 305 647 357T1000 329L1000 416Q770 405 650 448T390 423Q244 391 111 434T0 409Z','#889052'),('M650 84Q698 64 745 119T922 153Q870 206 830 268T795 351Q703 298 685 232T650 84Z','#8a8862')]:
 p(d,f,'opacity=".68"')
for i in range(2550):
 x,y=r.randrange(1000),r.randrange(115,456)
 if r.random()<.54: p(f'M{x} {y}h{r.randrange(1,5)}','none',f'stroke="{r.choice(["#c7c78a","#203e35","#e0ca8b"])}" opacity="{r.uniform(.08,.26):.2f}"')
river='M359 48C349 109 432 130 415 185S421 256 487 286S528 339 489 387S484 475 553 538'
p(river,'none','stroke="#b0ad73" stroke-width="29"')
p(river,'none','stroke="#376560" stroke-width="22"')
p(river,'none','stroke="#78a69a" stroke-width="10"')
p(river,'none','stroke="#b7c8a9" stroke-width="1.7" opacity=".6"')
for i in range(58):
 x=r.randrange(596,989); y=r.randrange(87,257)
 if (x-788)**2/200**2+(y-162)**2/83**2>1:continue
 h=r.randrange(22,65);w=h*.64
 p(f'M{x-w} {y} L{x} {y-h} L{x+w} {y}Z','#646f5d')
 p(f'M{x-w} {y} L{x} {y-h} L{x+3} {y-4}Z','#99a088')
 p(f'M{x-h*.22} {y-h*.65} L{x} {y-h} L{x+h*.22} {y-h*.65}l{-h*.14} {h*.11}l{-h*.1} {-h*.09}Z','#cfceb1')
for cx,cy,sx,sy in [(121,200,125,85),(233,344,120,87),(360,119,70,42),(601,399,93,61),(918,303,85,110),(729,465,88,41),(46,378,49,60)]:
 trees=[]
 for i in range(62):
  x=round(r.gauss(cx,sx/2.5));y=round(r.gauss(cy,sy/2.5))
  if 0<x<1000 and 104<y<488 and ((x-cx)/sx)**2+((y-cy)/sy)**2<1:trees.append((y,x,r.randrange(9,24)))
 for y,x,h in sorted(trees):
  add(f'<ellipse cx="{x+3}" cy="{y}" rx="{h*.45}" ry="{h*.17}" fill="#243f30" opacity=".35"/>')
  p(f'M{x-h*.35} {y-2}l{h*.35} {-h}l{h*.4} {h}Z',r.choice(['#2e503b','#365a3e','#496445','#3c5a3b']))
  p(f'M{x-h*.35} {y-2}l{h*.35} {-h}v{h*.84}Z',r.choice(['#527650','#638055','#74905a']))
p('M260 328Q302 274 354 294T508 327Q643 365 686 309T823 267M260 328Q270 232 340 226T495 197Q595 180 649 240T823 267','none','stroke="#3a4836" stroke-width="11" opacity=".51" stroke-linecap="round"')
for d,cl in [('M260 328Q302 274 354 294T508 327Q643 365 686 309T823 267','forge'),('M260 328Q270 232 340 226T495 197Q595 180 649 240T823 267','study')]:
 p(d,'none',f'class="route {cl}" stroke="#d6b97b" stroke-width="4" stroke-dasharray="2 8" stroke-linecap="round"')
add('<g class="crossing forge" transform="translate(504 318) rotate(34)"><rect x="-18" y="-8" width="36" height="16" rx="2" fill="#604937" stroke="#382f31" stroke-width="2"/><path d="M-15 -6v12m5 -12v12m5 -12v12m5 -12v12m5 -12v12m5 -12v12m5 -12v12" fill="none" stroke="#c49b64" stroke-width="3"/><path d="M-19 -9h38m-38 18h38" stroke="#dbba7e" stroke-width="2"/></g><g class="crossing study" transform="translate(639 229)"><circle r="13" fill="#294947" stroke="#bcead3" stroke-width="2"/><path d="M0 -9 2 -2 9 0 2 2 0 9 -2 2 -9 0 -2 -2Z" fill="#eaffce"/></g>')
add('<rect width="1000" height="570" fill="url(#shade)"/></svg>')
out=Path(__file__).resolve().parent
template=(out/'template.html').read_text()
(out/'../../first-pass.html').write_text(template.replace('<!--LAND-->', ''.join(parts)))
