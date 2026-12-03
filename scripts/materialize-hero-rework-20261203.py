#!/usr/bin/env python3
"""Materialize only the approved uploaded frames at the canonical hero paths.
No per-frame recentering, pose interpolation, mirror regeneration or ID changes."""
import pathlib, json, zipfile, io, hashlib, sys, statistics
from PIL import Image, ImageDraw
ROOT=pathlib.Path('assets/exploration/actors/official')
D=('N','NE','E','SE','S','SW','W','NW')
PACKS={
1:'heros_bleu_complet_test_jeu.zip',3:'heroine_turquoise_complet_test_jeu.zip',
4:'heroine_violette_complet_test_jeu.zip',5:'heros_casquette_rouge_complet_test_jeu.zip',
6:'heroine_casquette_queue_haute_complet_test_jeu.zip',7:'heros_rouge_sans_casquette_complet_test_jeu.zip',
8:'heroine_rouge_ponytail_complet_test_jeu.zip',10:'heros_10_rouge_sac_noir_complet.zip',
11:'heroine_11_violette_casquette_complet_test_jeu.zip'}
OUT=pathlib.Path('artifacts/hero-rework-20261203')
OUT.mkdir(parents=True,exist_ok=True)
cat=json.loads((ROOT/'catalog.json').read_text())
report=[]
def sha(data): return hashlib.sha256(data).hexdigest()
def bounds(im,threshold=0): return im.getchannel('A').point(lambda x:255 if x>threshold else 0).getbbox()
for n,pack in PACKS.items():
    hero=cat['heroes'][n-1]
    row={'hero':hero['id'],'archive':pack,'archiveSHA256':sha(pathlib.Path(pack).read_bytes()),'frames':[]}
    frames={}
    with zipfile.ZipFile(pack) as z:
        m=json.loads(z.read('manifest.json'))
        assert m['frameSize']==[512,512]
        assert set(m['directions'])==set(D)
        for d in D:
            spec=m['directions'][d]
            if isinstance(spec,list):
                assert len(spec)==6
                raw=[z.read(p) for p in spec]
            else:
                candidates=[spec,'imports/'+d+'.zip',d+'.zip']
                path=next(p for p in candidates if p in z.namelist())
                with zipfile.ZipFile(io.BytesIO(z.read(path))) as sub:
                    assert set(sub.namelist())=={f'{i:02}.png' for i in range(6)}
                    raw=[sub.read(f'{i:02}.png') for i in range(6)]
            for i,data in enumerate(raw):
                expected=m.get('sha256',{}).get(f'{d}/{i:02}.png') or m.get('frames',{}).get(d,{}).get(f'{i:02}.png')
                if isinstance(expected,str): assert sha(data)==expected,(n,d,i)
                im=Image.open(io.BytesIO(data)); im.load()
                assert im.mode=='RGBA' and im.size==(512,512)
                b=bounds(im); strong=bounds(im,32)
                assert b and strong and im.getchannel('A').getextrema()[0]==0
                scaled=im.resize((156,156),Image.Resampling.LANCZOS)
                sb=bounds(scaled)
                out=Image.new('RGBA',(128,160)); out.paste(scaled,(-14,2))
                # Compare alpha sums to prove the fixed green-reference transform
                # did not discard any nontransparent pixels.
                safe=(sum(scaled.getchannel('A').histogram()[k]*k for k in range(256))==
                      sum(out.getchannel('A').histogram()[k]*k for k in range(256)))
                ob=bounds(out)
                row['frames'].append({'direction':d,'index':i,'sourceSHA256':sha(data),'sourceBounds':b,
                  'visibleBounds':strong,'outputBounds':ob,'noAlphaClipped':safe,
                  'sourceVisibleAtEdge':strong[0]==0 or strong[1]==0 or strong[2]==512 or strong[3]==512})
                frames[d,i]=out
    assert len(frames)==48
    unsafe=any(not f['noAlphaClipped'] or f['sourceVisibleAtEdge'] or
      not f['outputBounds'] or f['outputBounds'][0]<=0 or f['outputBounds'][2]>=128 for f in row['frames'])
    row['status']='held-for-review' if unsafe else 'materialized'
    # Actual frames in sequence, no image generation or motion simulation.
    sheet=Image.new('RGB',(6*128+48,8*178),(53,62,73))
    draw=ImageDraw.Draw(sheet)
    dest=OUT/hero['id']; dest.mkdir(exist_ok=True)
    for j,d in enumerate(D):
        previews=[]
        for i in range(6):
            im=frames[d,i]
            bg=Image.new('RGBA',im.size,(53,62,73,255)); bg.alpha_composite(im)
            rgb=bg.convert('RGB'); previews.append(rgb)
            sheet.paste(rgb,(48+i*128,j*178))
            draw.text((48+i*128,j*178+160),str(i),fill='white')
        draw.text((5,j*178+75),d,fill='white')
        previews[0].save(dest/(d+'.gif'),save_all=True,append_images=previews[1:],duration=63,loop=0,disposal=2)
    sheet.save(dest/'sheet.png')
    if not unsafe:
        for (d,i),im in frames.items():
            path=pathlib.Path(hero['directions'][d][i])
            assert path.is_file() and path.parent.parent.parent.name==hero['id'].split('.')[-1]
            im.save(path,format='PNG',optimize=True)
    report.append(row)
    print('HERO_RESULT',n,row['status'],'visible edge',sum(f['sourceVisibleAtEdge'] for f in row['frames']),
       'clipped',sum(not f['noAlphaClipped'] for f in row['frames']),flush=True)
(OUT/'report.json').write_text(json.dumps(report,indent=2))
# No previews or original ZIPs are copied to the runtime library.
assert any(r['status']=='materialized' for r in report)
print('MATERIALIZED',sum(r['status']=='materialized' for r in report),'heroes')
