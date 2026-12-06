"""Package only verified System B inputs. Python standard library; no network, no installer."""
from pathlib import Path, PurePosixPath
from hashlib import sha256
from io import BytesIO
import json, re, sys, zipfile, posixpath

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'distribution'
OUT = DIST / 'system-b'
TARGET = 'public/typography/system-b/'
BASE = 'a28fd90143e8f7413cfb0a8e83dcd7af0f61d8e6'
CHECK = '--check' in sys.argv

def digest(data): return sha256(data).hexdigest()
def dump(data): return (json.dumps(data,ensure_ascii=False,indent=2)+'\n').encode()
def read(path): return (ROOT/path).read_bytes()
def text(path): return (ROOT/path).read_text(encoding='utf-8')
def emit(name,data):
    path=OUT/name
    if CHECK:
        if not path.is_file() or path.read_bytes()!=data: raise ValueError(f'Stale output: {path}')
    else: path.write_bytes(data)

def zipped(contents):
    # WOFF2 already compressed. STORE + fixed metadata makes archive hashes reproducible.
    out=BytesIO()
    with zipfile.ZipFile(out,'w',zipfile.ZIP_STORED) as z:
        for path in sorted(contents):
            info=zipfile.ZipInfo(path,(1980,1,1,0,0,0));info.create_system=3;info.external_attr=0o100644<<16
            z.writestr(info,contents[path])
    data=out.getvalue()
    with zipfile.ZipFile(BytesIO(data)) as z:
        assert z.testzip() is None and set(z.namelist())==set(contents)
        assert all(z.read(k)==v for k,v in contents.items())
    return data

m=json.loads(text('distribution/manifest.json')); b=m['profiles']['B']; baseids=b['productionPackage']['assetIds'];assert set(baseids)=={'instrument-sans','spectral','noto-sans-sc','jetbrains-mono'} and b['dispatchable']
opt=next(x for x in m['optionalPackages'] if x['family']=='noto-serif-sc');assert not opt['includedByDefault'] and opt['status']=='ready-local-evidence' and opt['productionPackage']['assetIds']==['noto-serif-sc']
assets={x['id']:x for x in m['sharedAssets']}; btoken=json.loads(text('distribution/tokens.json'))['profiles']['B']; tokens=dump({'system':'B','decision':'owner-approved production candidate; integration not performed',**btoken});css_source=text('distribution/tokens.css');rules=re.findall(r'(?m)^\[data-system="B"\][^{]*\{[^}]*\}',css_source);assert len(rules)==2;tokens_css=('/* System B only. Source: verified TYPO-003 profile. */\n'+'\n'.join(rules)+'\n').encode()
assert btoken['sizes']['bodyPx']==16 and btoken['roles']['prose'][0]=='Spectral'
OUT.mkdir(exist_ok=True,parents=True);artifact_hashes={};total_families=set()
for variant,ids,cssname,manifestname in [('core',baseids,'faces.css','core-manifest.json'),('editorial-addon',['noto-serif-sc'],'editorial-faces.css','editorial-manifest.json')]:
    entries={}; records=[];decls=[];refs=[];seen_sources=set();font_bytes=0;source_set=set()
    def add(target,data,role,source=None):
        assert not PurePosixPath(target).is_absolute() and '..' not in PurePosixPath(target).parts and target not in entries
        entries[target]=data;records.append({'kind':role,'source':source,'packagePath':target,'servedPath':'/'+target.removeprefix('public/') if target.startswith('public/') else None,'bytes':len(data),'sha256':digest(data)})
    for fid in ids:
        assert fid not in total_families;total_families.add(fid);a=assets[fid]
        for role,arr in [('font',a['binaryFiles']),('license-or-copyright-notice',a['licenseFiles'])]:
            for f in arr:
                source=f['source'];assert source.startswith('public/fonts/'+fid+'/');buf=read(source);assert len(buf)==f['bytes'] and digest(buf)==f['sha256'],source
                add(TARGET+source.removeprefix('public/'),buf,role,source);source_set.add(source)
                if role=='font':font_bytes+=len(buf)
        for face in a['cssFaces']:
            urls=[]
            for s in face['sources']:
                assert s['path'] in source_set and s['format']=='woff2';rel=s['path'].removeprefix('public/');urls.append(f'url("./{rel}") format("woff2")');seen_sources.add(s['path'])
            decls.append('@font-face {\n'+f"  font-family: '{face['cssFamily']}';\n  font-style: {face['style']};\n  font-weight: {face['weight']};\n  font-stretch: {face['stretch']};\n  font-display: {face['display']};\n  src: "+', '.join(urls)+';\n'+(f"  unicode-range: {face['unicodeRange']};\n" if face['unicodeRange'] else '')+'}');refs.append(face['sourceDeclaration'])
    assert seen_sources=={r['source'] for r in records if r['kind']=='font'}
    if variant=='core':assert source_set==set(b['productionPackage']['files']) and font_bytes==b['productionPackage']['binaryBytes']
    faces=('/* Generated from the verified CSS descriptors, including the original Unicode ranges. */\n'+'\n\n'.join(decls)+'\n').encode();emit(cssname,faces);add(TARGET+cssname,faces,'font-face-stylesheet','distribution/manifest.json#sharedAssets.cssFaces')
    for url in re.findall(r'url\("([^"\n]+)"\)',faces.decode()):assert posixpath.normpath(posixpath.join(TARGET,url)) in entries
    if variant=='core':
        for name,buf,src in [('tokens.css',tokens_css,'distribution/tokens.css#B'),('tokens.json',tokens,'distribution/tokens.json#/profiles/B')]:emit(name,buf);add(TARGET+name,buf,'typography-tokens',src)
    add('HANDOFF.md',(OUT/'HANDOFF.md').read_bytes(),'integration-guide','distribution/system-b/HANDOFF.md')
    manifest=dump({'system':'B','variant':variant,'verifiedResearchCommit':BASE,'families':ids,'fontFileCount':len(seen_sources),'fontBytes':font_bytes,'fontFaceCount':len(decls),'license':'OFL-1.1; retain family license files and supplied notices','deployRoot':TARGET,'cssSourceDescriptors':refs,'payload':records,'manifestSelfHash':'Excluded from payload to avoid a circular hash. Archive digest in SHA256SUMS.txt.'});emit(manifestname,manifest);entries[manifestname]=manifest
    name='ivdni-system-b-'+variant+'.zip';data=zipped(entries);emit(name,data);artifact_hashes[name]=digest(data);print(f'{variant}: {len(ids)} families, {len(seen_sources)} WOFF2, {font_bytes} font bytes, {len(decls)} faces, ZIP SHA-256 {digest(data)}')
emit('SHA256SUMS.txt',''.join(f'{s}  {n}\n' for n,s in artifact_hashes.items()).encode());print('OK: exact allowlist, hashes, local CSS URLs, ZIP CRCs and round-trip bytes'+('; checked against committed outputs' if CHECK else ''))
