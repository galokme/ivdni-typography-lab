import fs from 'node:fs';
const systems=JSON.parse(fs.readFileSync('src/systems.json','utf8')); const q=x=>`'${x}'`;
const profiles={}; let css='/* TYPO-003 | candidate only. Load the selected licensed font faces first. */\n';
for(const [id,s] of Object.entries(systems)){
 const roles={ui:[s.ui,s.cjk,'sans-serif'],prose:[s.prose,s.cjk,'serif'],chinese:[s.cjk,s.ui,'sans-serif'],chineseSerif:[s.optionalSerif,s.prose,s.cjk,'serif'],mono:[s.mono,s.cjk,'monospace']};
 const vars={}; for(const [r,f] of Object.entries(roles)) vars['--type-'+r]=f.map((x,i)=>i===f.length-1?x:q(x)).join(', ');
 const sizes={bodyPx:16,lineHeight:1.65,displayPx:42,codePx:13,regular:400,uiStrong:600};
 profiles[id]={...s,roles,sizes,syntheticFaces:'disabled',chineseSerif:'opt-in; not in controlled matrix'};
 css+=`[data-system="${id}"] {\n`+Object.entries({...vars,'--body-size':sizes.bodyPx+'px','--body-leading':sizes.lineHeight,'--display-size':sizes.displayPx+'px','--code-size':sizes.codePx+'px','--regular':sizes.regular,'--ui-strong':sizes.uiStrong}).map(([k,v])=>`  ${k}: ${v};`).join('\n')+'\n  font-synthesis: none;\n}\n';
 css+=`[data-system="${id}"][data-serif="on"] { --type-prose: ${q(s.prose)}, ${q(s.optionalSerif)}, ${q(s.cjk)}, serif; }\n`;
}
fs.mkdirSync('distribution',{recursive:true});fs.writeFileSync('distribution/tokens.json',JSON.stringify({phase:'TYPO-003',status:'candidate / owner approval pending',profiles},null,2)+'\n');fs.writeFileSync('distribution/tokens.css',css);
