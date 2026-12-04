#!/usr/bin/env python3
"""Create a source-backed Sketch spec, without running Flutter or Sketch."""
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT.parent / 'Fundfolk' / 'frontend'
WIDGETS = FRONTEND / 'lib/features/onboarding/presentation/widgets'
design = (FRONTEND/'lib/core/presentation/design/onboarding_design.dart').read_text()
tour = (WIDGETS/'onboarding_tour.dart').read_text()

def constant(name):
    match = re.search(r'static const '+re.escape(name)+r' = ([.\d]+);', design)
    if not match:
        raise ValueError('Design constant needs review: '+name)
    return float(match.group(1))

slides = re.findall(r"\(\s*'(intro[^']+)',\s*'([^']+)',\s*'([^']+)',\s*\)",tour)
assert len(slides)==5, 'Review changed introduction slide definitions'
W,H,SAFE_BOTTOM = 390,844,34
spec = {'version':1,'project':'fundfolk-opening','page':'Fundfolk · Opening from Flutter source','start':'intro-1',
 'fonts':['../../Fundfolk/frontend/assets/fonts/'+name for name in ['PxGrotesk-Regular.otf','PxGrotesk-Bold.otf','HelveticaNowDisplay-CnBd.otf']],
 'assets':{'community-bars':{'path':'assets/community-bars-framed.svg'}},
 'styles':{
  'display':{'fontFamily':'Helvetica Now Display','fontWeight':9,'fontStretch':'condensed','fontSize':24,'lineHeight':27.6,'textColor':'#000000','alignment':'center'},
  'body':{'fontFamily':'Px Grotesk','fontWeight':5,'fontSize':16,'lineHeight':20.8,'textColor':'#000000','alignment':'center'},
  'button':{'fontFamily':'Px Grotesk','fontWeight':9,'fontSize':15,'textColor':'#F5F5F5','alignment':'center'}},
 'nodes':[]}
nodes = spec['nodes']
def node(id,type,parent,x,y,width,height,**kwargs):
    nodes.append(dict(id=id,type=type,parent=parent,frame=dict(x=x,y=y,width=width,height=height),**kwargs))
def text(id,parent,value,x,y,w,h,ref='body',**style):
    node(id,'text',parent,x,y,w,h,text=value,styleRef=ref,style=style)
def shape(id,parent,x,y,w,h,color,radius=0,**kwargs):
    node(id,'shape',parent,x,y,w,h,style={'fills':[color],'borders':[]},radius=radius,**kwargs)
def button(id,parent,label,x,y,w,h,target=None,outlined=False,size=15):
    extra={'flow':target} if target else {}
    node(id,'group',parent,x,y,w,h,**extra)
    node(id+'.background','shape',id,0,0,w,h,radius=h/2,style={'fills':[] if outlined else ['#000000'],'borders':[{'color':'#000000','thickness':1}] if outlined else []})
    text(id+'.label',id,label,16,(h-size*1.3)/2,w-32,size*1.3,'button',fontSize=size,textColor='#000000' if outlined else '#F5F5F5')

for i,(asset,title,description) in enumerate(slides):
    id='intro-'+str(i+1)
    spec['assets'][asset]={'path':'../../Fundfolk/frontend/assets/images/'+asset+'.webp','monochrome':True}
    node(id,'artboard','$page',i*440,0,W,H,name=f'{i+1:02d} · '+title.replace('\\n',' '),background='#F5F5F5')
    artwork_width=min(W,H/constant('tourMinimumAspect'))
    node(id+'.artwork','image',id,(W-artwork_width)/2,H*constant('tourArtworkTopFraction'),artwork_width,artwork_width*1748/804,asset=asset,fit='stretch',name='Source WebP · embedded monochrome PNG')
    y=H*constant('tourCopyTopFraction')
    text(id+'.title',id,title.replace('\\n','\n'),40,y,W-80,55.2,'display')
    text(id+'.description',id,description,40,y+55.2+12,W-80,62.4)
    sizes=[22 if j==i else 7 for j in range(5)]
    x=(W-sum(sizes)-5*8)/2
    for j,width in enumerate(sizes):
        shape(id+'.indicator-'+str(j+1),id,x+4,H*constant('tourIndicatorFraction')-2.5,width,5,'#7C3AED' if j==i else '#9E9E9E73',2.5)
        x+=width+8
    target='intro-'+str(i+2) if i<4 else 'welcome'
    button(id+'.continue',id,'Continue' if i<4 else 'Get Started',16,H-SAFE_BOTTOM-56,W-32,56,target)
    shape(id+'.home-indicator',id,(W-134)/2,H-13,134,5,'#000000',2.5)

node('welcome','artboard','$page',5*440,0,W,H,name='06 · Welcome · current asset-free layout',background='#F5F5F5')
# Source anchors for the 844pt small reference. Text metrics across Flutter/Sketch
# differ; these are source-derived composition anchors, not a rendered pixel match.
text('welcome.greeting','welcome','Welcome to Fundfolk',40,392,310,28,fontSize=20,fontWeight=9)
text('welcome.slogan','welcome','BIG THINGS.\nTOGETHER.',24,428,342,125,'display',fontSize=60,lineHeight=62.4,kerning=-.6)
text('welcome.supporting','welcome','Save together. Plan together. Grow together.',24,600.05,342,40,fontSize=14,lineHeight=19.6)
text('welcome.project-a','welcome','a ',132,636,14,18,fontSize=12,lineHeight=15.6,textColor='#777777',alignment='left')
text('welcome.project-c','welcome','C',145,634,14,20,fontSize=14.16,lineHeight=18.4,fontWeight=9,alignment='left')
node('welcome.project-bars-framed','svg','welcome',144,634,10,18,asset='community-bars',fit='stretch',name='Community C · editable vector currency strokes')
text('welcome.project-word','welcome','ommunity',156,636,66,18,fontSize=12,lineHeight=15.6,fontWeight=9,alignment='left')
text('welcome.project-suffix','welcome',' project',220,636,50,18,fontSize=12,lineHeight=15.6,textColor='#777777',alignment='left')
button('welcome.create','welcome','Create account',24,690,342,54,size=18)
button('welcome.signin','welcome','I already have an account',24,756,342,54,outlined=True,size=18)
shape('welcome.home-indicator','welcome',128,831,134,5,'#000000',2.5)

destination=ROOT/'examples/fundfolk-opening.json'
destination.write_text(json.dumps(spec,indent=2)+'\n')
source_paths=[FRONTEND/'lib/core/presentation/design/onboarding_design.dart',WIDGETS/'onboarding_tour.dart',WIDGETS/'onboarding_tour_slide.dart',WIDGETS/'onboarding_tour_artwork.dart',WIDGETS/'onboarding_welcome.dart',WIDGETS/'onboarding_welcome_details.dart',FRONTEND/'lib/core/presentation/design/theme.dart']
provenance={'screenSize':[W,H],'sourceRoot':str(FRONTEND),'files':{str(p.relative_to(FRONTEND)):hashlib.sha256(p.read_bytes()).hexdigest() for p in source_paths},'limits':['Static light-mode composition, not a Flutter render or pixel-equivalence proof.','Six opening screens end at welcome; account buttons are drawn but not connected yet.','Existing third-party reference artwork is reproduced because the current Flutter UI uses it; do not publish it as original Fundfolk artwork.','No live gestures, timing, form input or authentication.']}
(ROOT/'examples/fundfolk-opening.sources.json').write_text(json.dumps(provenance,indent=2)+'\n')
print(f'Wrote {destination}; {len(nodes)} nodes, 6 artboards, no apps launched.')
