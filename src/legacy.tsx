// Historical comparison UI from 4aefa0def76f19996101c162eefff85ecaee2dc4:src/main.tsx.
// Keep the original presets, controls and specimen; do not couple this entry to main.tsx.
import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Check, ChevronDown, Moon, Ruler, Sun, Type, Zap } from 'lucide-react';
import './styles.css';
import './phase2-fonts.css';
const fontCss = ['/fonts/inter/index.css','/fonts/instrument-sans/index.css','/fonts/schibsted-grotesk/index.css','/fonts/ibm-plex-sans/index.css','/fonts/source-serif-4/index.css','/fonts/spectral/index.css','/fonts/newsreader/index.css','/fonts/noto-sans-sc/index.css','/fonts/noto-serif-sc/index.css','/fonts/jetbrains-mono/index.css'];
type Role = 'ui'|'prose'|'chinese'|'mono';
const fonts: Record<Role, Record<string, string>> = {
  ui: { Inter: "'Inter Variable'", 'Instrument Sans': "'Instrument Sans Variable'", 'Schibsted Grotesk': "'Schibsted Grotesk Variable'", 'IBM Plex Sans': "'IBM Plex Sans Variable'", 'Geist Sans': "'Geist Sans Phase II'" },
  prose: { 'Source Serif 4': "'Source Serif 4 Variable'", Spectral: "'Spectral'", Newsreader: "'Newsreader Variable'", 'IBM Plex Sans': "'IBM Plex Sans Variable'", 'IBM Plex Serif': "'IBM Plex Serif Phase II'", 'Geist Serif': "'Geist Serif Phase II'" },
  chinese: { 'Noto Sans SC': "'Noto Sans SC Variable'", 'Noto Serif SC': "'Noto Serif SC Variable'", 'Source Han Sans SC': "'Source Han Sans SC Phase II'", 'Source Han Serif SC': "'Source Han Serif SC Phase II'", 'IBM Plex Sans SC': "'IBM Plex Sans SC Phase II'", 'LXGW WenKai': "'LXGW WenKai Phase II'" },
  mono: { 'JetBrains Mono': "'JetBrains Mono Variable'", 'Geist Mono': "'Geist Mono Phase II'" },
};
type Config = {ui:string; prose:string; chinese:string; mono:string; size:number; weight:number; leading:number; tracking:number};
const presets: Record<string, Config & {label:string; short:string; note:string}> = {
  A: {label:'Clarity', short:'澄明', note:'高 x-height 与稳定的中英文混排', ui:'Inter', prose:'Source Serif 4', chinese:'Noto Sans SC', mono:'JetBrains Mono', size:16, weight:450, leading:1.62, tracking:-0.01},
  B: {label:'Editorial', short:'编辑', note:'工具感外壳，长文转入书卷语气', ui:'Schibsted Grotesk', prose:'Spectral', chinese:'Noto Serif SC', mono:'JetBrains Mono', size:16, weight:450, leading:1.64, tracking:-0.007},
  C: {label:'Instrument', short:'仪器', note:'几何 UI 与人文标题的精确交界', ui:'Instrument Sans', prose:'Newsreader', chinese:'Noto Sans SC', mono:'JetBrains Mono', size:16, weight:450, leading:1.64, tracking:-0.006},
  D: {label:'Intelligence', short:'理性', note:'表格、代码与数值的工程化中性', ui:'IBM Plex Sans', prose:'IBM Plex Sans', chinese:'Noto Sans SC', mono:'JetBrains Mono', size:15, weight:450, leading:1.58, tracking:-0.004},
  E: {label:'Modern', short:'现代', note:'Geist Sans / Serif / Mono 的现代工具感', ui:'Geist Sans', prose:'Geist Serif', chinese:'Noto Sans SC', mono:'Geist Mono', size:16, weight:450, leading:1.6, tracking:-0.008},
  F: {label:'Jade', short:'玉色', note:'Source Han 与 LXGW 的中文排版对照', ui:'Instrument Sans', prose:'IBM Plex Serif', chinese:'Source Han Sans SC', mono:'JetBrains Mono', size:16, weight:450, leading:1.66, tracking:-0.006},
};
const latin = 'The quiet system notices the edge cases before they become noise.';
const chinese = '一个好的 Agent 不只是回答问题，也要让复杂的过程保持清晰。';
const mixed = '把工具链拆成可见的 steps，再让每一步都能被复核。';
// Probe nodes below wrap visible text only; no detached or synthetic font samples.
function primaryFamily(role:Role, value:string){ return fonts[role][value] ?? JSON.stringify(value); }
function cssFamily(role:Role, value:string, cjk='Noto Sans SC'){
  const primary=primaryFamily(role,value), chineseFamily=primaryFamily('chinese',cjk);
  const tail:Record<Role,string>={
    ui:`${chineseFamily}, 'Noto Sans SC Variable', 'Microsoft YaHei', system-ui, sans-serif`,
    prose:`${chineseFamily}, 'Noto Serif SC Variable', 'SimSun', Georgia, serif`,
    chinese:"'Noto Sans SC Variable', 'Microsoft YaHei', sans-serif",
    mono:`${chineseFamily}, 'Noto Sans SC Variable', 'Microsoft YaHei', ui-monospace, Consolas, monospace`,
  };
  return `${primary}, ${tail[role]}`;
}
// Waiting for document.fonts.ready before the link onload events is a race: fonts
// may not have been registered yet. Register every local stylesheet first.
const stylesheetsReady=Promise.all(fontCss.map(href=>new Promise<void>((resolve,reject)=>{
  const link=document.createElement('link'); link.rel='stylesheet'; link.href=href;
  link.onload=()=>resolve(); link.onerror=()=>reject(new Error(`Font CSS failed: ${href}`));
  document.head.appendChild(link);
})));
function App(){
  const initialPreset = (new URLSearchParams(window.location.search).get('preset') || 'A').toUpperCase();
  const safePreset = presets[initialPreset] ? initialPreset : 'A';
  const [preset, setPreset] = useState(safePreset); const [theme, setTheme] = useState<'light'|'dark'>('light'); const [width, setWidth] = useState('400');
  const [config, setConfig] = useState<Config>(presets[safePreset]); const [status, setStatus] = useState<Record<string,string>>({});
  const [ready,setReady]=useState(false); const [fontError,setFontError]=useState('');
  useEffect(()=>{
    let alive=true; setReady(false); setFontError('');
    const probe=async()=>{
      await stylesheetsReady;
      // Use the actual rendered text (not FontFaceSet's default single space).
      // This requests the CJK unicode-range shards used by this very page.
      const text=document.getElementById('root')!.textContent || `${latin}${chinese}${mixed}`;
      const latinText=[...text].filter(c=>c.codePointAt(0)!<=0x024f).join('');
      const cjkText=[...text].filter(c=>c.codePointAt(0)!>0x024f).join('');
      const next:Record<string,string>={};
      await Promise.all((Object.entries(fonts) as [Role,Record<string,string>][]).flatMap(([role,values])=>Object.entries(values).map(async([name,family])=>{
        try{
          const sample=role==='chinese'?cjkText:latinText;
          const faces=await document.fonts.load(`400 16px ${family}`,sample);
          next[`${role}:${name}`]=faces.length && faces.every(f=>f.status==='loaded')?'loaded':'failed';
        }catch{next[`${role}:${name}`]='failed';}
      })));
      await Promise.all((Object.keys(fonts) as Role[]).map(role=>document.fonts.load(`${config.weight} ${config.size}px ${cssFamily(role,config[role],config.chinese)}`,text)));
      await document.fonts.load(`italic 500 66px ${cssFamily('prose',config.prose,config.chinese)}`, 'before the system speaks. obvious');
      await document.fonts.ready;
      await new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
      if(alive){setStatus(next);setReady(Object.values(next).every(s=>s==='loaded'));if(Object.values(next).some(s=>s!=='loaded'))setFontError('One or more local font probes failed.');}
    };
    probe().catch(error=>{if(alive){setFontError(String(error));setReady(false);}});
    return ()=>{alive=false;};
  },[config]);
  const style = useMemo(()=>({ fontFamily:'var(--ui)', '--ui':cssFamily('ui',config.ui,config.chinese), '--prose':cssFamily('prose',config.prose,config.chinese), '--cjk':cssFamily('chinese',config.chinese,config.chinese), '--mono':cssFamily('mono',config.mono,config.chinese), '--size':`${config.size}px`, '--weight':config.weight, '--leading':config.leading, '--tracking':`${config.tracking}em`, '--agent-width':`${width}px` }) as React.CSSProperties,[config,width]);
  const update=(k:keyof Config,v:string)=>{setReady(false);setConfig(c=>({...c,[k]: k==='size'||k==='weight'||k==='leading'||k==='tracking'?Number(v):v}));};
  const pickPreset=(id:string)=>{setReady(false);setPreset(id); setConfig({...presets[id]});};
  const loaded=Object.values(status).filter(v=>v==='loaded').length; const total=Object.keys(status).length;
  return <div className={`app ${theme}`} style={style} data-legacy-ready={ready} data-preset={preset} data-font-error={fontError} data-font-status={JSON.stringify(status)}>
    <header className="topbar"><div className="brand"><span className="mark">✳</span><div><strong>IVDNI Atelier</strong><span>Typography Selection Lab</span></div></div><div className="header-actions"><span className="build-tag">TYPO-002 / legacy / local</span><button className="icon-btn" onClick={()=>setTheme(theme==='light'?'dark':'light')} aria-label="Toggle theme">{theme==='light'?<Moon size={16}/>:<Sun size={16}/>}</button></div></header>
    <div className="body"><aside className="rail"><div className="eyebrow">SELECTION LAB</div><nav><button className="active"><Type size={15}/> Compare</button><a href="/?inventory=1" style={{display:'flex',alignItems:'center',gap:9,padding:'10px 12px',color:'var(--muted)',textDecoration:'none',fontSize:12}}><Ruler size={15}/> Font inventory ↗</a></nav><div className="rail-note" role="status"><span className="status-dot"/> {fontError?'font load failed':ready?`${loaded}/${total} font families ready`:'checking fonts'}<small>Actual local files only</small></div><div className="rail-foot">Magnolia Design Language 1.0<br/>Owner calibration pending</div></aside>
      <main className="main"><section className="intro"><div><div className="eyebrow">OWNER REVIEW / 01</div><h1>Choose the voice<br/><em>before the system speaks.</em></h1><p>Six typography systems rendered against the same Agent surface. Change one role, narrow the pane, then inspect the details that screenshots hide.</p></div><div className="intro-meta"><span>14 scenarios</span><span>3 pane widths</span><span>2 themes</span></div></section>
        <section className="workspace"><div className="control-panel"><div className="control-head"><div><span className="eyebrow">LIVE CONTROLS</span><h2>Calibrate the specimen</h2></div><button className="reset" onClick={()=>pickPreset(preset)}>Reset</button></div><div className="control-group"><label>Preset system</label><div className="preset-list">{Object.entries(presets).map(([id,p])=><button key={id} className={preset===id?'selected':''} onClick={()=>pickPreset(id)}><span className="preset-key">{id}</span><span><b>{p.label}</b><small>{p.short} · {p.note}</small></span>{preset===id&&<Check size={15}/>}</button>)}</div></div><div className="controls-grid"><Field label="UI font" value={config.ui} options={Object.keys(fonts.ui)} onChange={v=>update('ui',v)}/><Field label="Prose font" value={config.prose} options={Object.keys(fonts.prose)} onChange={v=>update('prose',v)}/><Field label="Chinese font" value={config.chinese} options={Object.keys(fonts.chinese)} onChange={v=>update('chinese',v)}/><Field label="Monospace" value={config.mono} options={Object.keys(fonts.mono)} onChange={v=>update('mono',v)}/></div><div className="slider-row"><Range label="Size" value={config.size} min={13} max={19} step={1} suffix="px" onChange={v=>update('size',v)}/><Range label="Weight" value={config.weight} min={350} max={700} step={50} suffix="" onChange={v=>update('weight',v)}/><Range label="Leading" value={config.leading} min={1.35} max={1.9} step={0.01} suffix="" onChange={v=>update('leading',v)}/><Range label="Tracking" value={config.tracking} min={-0.02} max={0.03} step={0.001} suffix="em" onChange={v=>update('tracking',v)}/></div><div className="width-control"><label>Agent pane</label><div>{['320','400','480','full'].map(w=><button key={w} className={width===w?'active':''} onClick={()=>setWidth(w)}>{w==='full'?'Full':`${w}px`}</button>)}</div></div></div>
          <Specimen width={width} config={config}/></section>
          <section className="preset-strip"><div className="section-title"><span className="eyebrow">SIDE BY SIDE / SAME CONTENT</span><h2>Six systems, one conversation</h2></div><div className="cards">{Object.entries(presets).map(([id,p])=><PresetCard key={id} id={id} p={p} selected={preset===id} onClick={()=>pickPreset(id)}/>)}</div></section>
        </main></div></div>
}
function Field({label,value,options,onChange}:{label:string;value:string;options:string[];onChange:(v:string)=>void}){return <label className="field"><span>{label}</span><select value={value} onChange={e=>onChange(e.target.value)}>{options.map(o=><option key={o}>{o}</option>)}</select><ChevronDown size={14}/></label>}
function Range({label,value,min,max,step,suffix,onChange}:{label:string;value:number;min:number;max:number;step:number;suffix:string;onChange:(v:string)=>void}){return <label className="range"><span>{label}<b>{value}{suffix}</b></span><input type="range" value={value} min={min} max={max} step={step} onChange={e=>onChange(e.target.value)}/></label>}
function Specimen({width,config}:{width:string;config:Config}){return <div className="specimen-wrap"><div className="specimen-label"><span><span className="live-dot"/> LIVE SPECIMEN</span><span className="mono">{width==='full'?'100%':width+'px'} · {config.ui}</span></div><div className={`agent ${width==='full'?'wide':''}`}><div className="agent-head"><span className="agent-logo">✳</span><div><b>Agent</b><small>Ready when you are</small></div><span className="model-chip">Astra / 4.2 <ChevronDown size={12}/></span></div><div className="conversation"><div className="user-msg" data-font-probe="ui-latin">Compare the quietest option for a mixed-script workspace.</div><div className="assistant-msg"><div className="assistant-label">IVDNI Agent <span>just now</span></div><h3 className="display">A system should feel <em>obvious</em> before it feels impressive.</h3><p className="body-copy" data-font-probe="prose-latin">{latin}</p><p className="cjk"><span data-font-probe="cjk-han">一个好的 </span><span data-font-probe="cjk-latin">Agent</span><span data-font-probe="cjk-rest"> 不只是回答问题，也要让复杂的过程保持清晰。</span></p><p className="mixed"><span data-font-probe="mixed-han">把工具链拆成可见的 </span><span data-font-probe="mixed-latin">steps</span><span data-font-probe="mixed-rest">，再让每一步都能被复核。</span></p><div className="tool-row"><span className="tool-icon"><Zap size={13}/></span><span className="mono" data-font-probe="mono-latin">font.coverage.check</span><span className="tool-state">complete</span></div><pre data-font-probe="code"><code style={{fontFamily:'inherit'}}><span className="syntax-key">const</span> balance = <span className="syntax-num">0.68</span>;<br/><span className="syntax-key">return</span> <span className="syntax-str">"quietly precise"</span>;</code></pre><div className="table-wrap"><table aria-label="Illustrative typography metrics — example values, not measured coverage"><caption style={{captionSide:'top',textAlign:'left',padding:'6px 10px',fontSize:10,color:'var(--muted)'}}>Example values only · 示例数值，非实测覆盖率</caption><thead><tr><th>Metric</th><th>Latin</th><th data-font-probe="table-han">中文</th></tr></thead><tbody><tr><td>Density</td><td>0.92</td><td>0.88</td></tr><tr><td>Coverage</td><td>100%</td><td>100%</td></tr></tbody></table></div></div></div><div className="composer"><span>Ask the Agent anything…</span><button className="send">↗</button></div></div></div>}
function PresetCard({id,p,selected,onClick}:{id:string;p:Config & {label:string;short:string;note:string};selected:boolean;onClick:()=>void}){return <button className={`system-card ${selected?'selected':''}`} onClick={onClick}><div className="card-top"><span className="preset-key">{id}</span><span>{selected?'Active':'Preview'} {selected&&<Check size={13}/>}</span></div><h3>{p.label}</h3><p>{p.ui} <i>/</i> {p.prose}</p><div className="card-sample" style={{fontFamily:cssFamily('prose',p.prose,p.chinese)}}><span data-font-probe={`card-${id}-latin`}>Aa</span> <span data-font-probe={`card-${id}-han`}>你好</span></div><small>{p.note}</small></button>}
createRoot(document.getElementById('root')!).render(<App/>);
