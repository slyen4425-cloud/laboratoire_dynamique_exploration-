import io, json, pathlib, hashlib, zipfile, subprocess
from PIL import Image
PACKS={
1:'heros_bleu_complet_test_jeu.zip',
3:'heroine_turquoise_complet_test_jeu.zip',
4:'heroine_violette_complet_test_jeu.zip',
5:'heros_casquette_rouge_complet_test_jeu.zip',
6:'heroine_casquette_queue_haute_complet_test_jeu.zip',
7:'heros_rouge_sans_casquette_complet_test_jeu.zip',
8:'heroine_rouge_ponytail_complet_test_jeu.zip',
10:'heros_10_rouge_sac_noir_complet.zip',
11:'heroine_11_violette_casquette_complet_test_jeu.zip'}
EXPECTED=['fc5c535a1c00b457cce819abc1fa81d0d91a3c0a','b50399b84705de3f850b615bfe62402a9fbfb774','1af03321671ca1a527446773bd02a9b2cc00c6a1','280b25ff2867eeb2438e5a29259fa724c1ad84a2','47a22cf695c6edd3cb9406cb938361ab84c96d5a','0c3ea13ebaf5c3960cebbad4b45905ea25a71cdc','70024e4ed7314fe51ba1c0c2bfb20147e5083392','a47936077067d9b60e34b83986871b32b5101dc1','12e396c31750729e5d5a1976b5bd45dee5f6148c']
def audit(z, depth=0):
    assert depth<=2
    infos=z.infolist()
    assert len(infos)<=2000 and sum(i.file_size for i in infos)<=500_000_000
    assert len(set(i.filename for i in infos))==len(infos)
    result=[]
    for i in infos:
        p=pathlib.PurePosixPath(i.filename)
        assert not p.is_absolute() and '..' not in p.parts and '\\' not in i.filename
        assert i.file_size<=100_000_000
        if i.is_dir(): continue
        data=z.read(i)
        item={'path':i.filename,'bytes':len(data)}
        if p.suffix.lower()=='.zip':
            with zipfile.ZipFile(io.BytesIO(data)) as sub: item['entries']=audit(sub,depth+1)
        elif p.suffix.lower()=='.png':
            with Image.open(io.BytesIO(data)) as im:
                im.load()
                item.update(size=im.size,mode=im.mode)
                if im.mode=='RGBA':
                    a=im.getchannel('A')
                    item.update(bounds=a.getbbox(),alpha=a.getextrema())
        elif p.suffix.lower()=='.json' and len(data)<100000:
            item['metadata']=json.loads(data)
        result.append(item)
    return result
report=[]
for (n,name),expected in zip(PACKS.items(),EXPECTED):
    data=pathlib.Path(name).read_bytes()
    assert hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()==expected
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        entries=audit(z)
    row={'hero':n,'archive':name,'sha256':hashlib.sha256(data).hexdigest(),'entries':entries}
    report.append(row)
    print('HERO',n,name,'OK',len(entries),'top-level files')
    for e in entries:
        if 'metadata' in e: print('METADATA',e['path'],json.dumps(e['metadata'],ensure_ascii=False)[:5000])
        elif 'entries' in e: print('NESTED',e['path'],json.dumps([{k:v for k,v in x.items() if k!='metadata'} for x in e['entries']],ensure_ascii=False)[:4000])
        else: print('ENTRY',json.dumps(e,ensure_ascii=False)[:500])
pathlib.Path('hero-rework-audit.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
print('AUDIT COMPLETE: 9 source packages; no runtime writes')
