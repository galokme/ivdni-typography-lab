import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const fontkit = require('fontkit');

const root = process.cwd();
const fontRoot = path.join(root, 'public', 'fonts');
const output = path.join(root, 'font-metrics.json');
const samples = {
  latin: 'The quick brown fox jumps over the lazy dog.',
  chinese: '汉字字体测试：一个好的 Agent 不只是回答问题。',
  punctuation: '，。！？：；“”‘’（）【】—…· / + = %',
  numeric: '0123456789 1,024.50 −3.14159 2026-12-06',
  code: 'const balance = 0.68; return "quietly precise";'
};

function files(dir){
  if(!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
}
function sampleCoverage(font, text){
  const glyphs = font.glyphsForString(text);
  const covered = glyphs.filter(g=>g.id !== 0).length;
  return {covered,total:[...text].length,ratio:Number((covered / Math.max(1,[...text].length)).toFixed(4))};
}
function inspect(file){
  const font = fontkit.openSync(file);
  const chars = font.characterSet || [];
  const axes = font.variationAxes || {};
  const features = font.availableFeatures || [];
  return {
    file:path.relative(root,file).replaceAll('\\','/'),
    bytes:fs.statSync(file).size,
    familyName:font.familyName,
    subfamilyName:font.subfamilyName,
    postscriptName:font.postscriptName,
    numGlyphs:font.numGlyphs,
    unitsPerEm:font.unitsPerEm,
    ascent:font.ascent,
    descent:font.descent,
    capHeight:font.capHeight ?? null,
    xHeight:font.xHeight ?? null,
    lineGap:font.lineGap ?? null,
    italicAngle:font.italicAngle ?? null,
    characterCount:chars.length,
    unicodeMin:chars.length?Math.min(...chars):null,
    unicodeMax:chars.length?Math.max(...chars):null,
    variationAxes:axes,
    openTypeFeatureCount:features.length,
    openTypeFeatures:features,
    coverage:Object.fromEntries(Object.entries(samples).map(([key,text])=>[key,sampleCoverage(font,text)]))
  };
}

const candidates = files(fontRoot).filter(f=>['.woff2','.woff','.ttf','.otf'].includes(path.extname(f).toLowerCase()));
const results=[];
for(const file of candidates){
  try{results.push(inspect(file));}
  catch(error){results.push({file:path.relative(root,file).replaceAll('\\','/'), error:String(error.message||error)})}
}
results.sort((a,b)=>a.file.localeCompare(b.file));
const manifest={generatedAt:'local build input; regenerate with npm run inspect:fonts',sampleStrings:samples,fontCount:results.length,fonts:results};
fs.writeFileSync(output,JSON.stringify(manifest,null,2)+'\n');
console.log(`Wrote ${results.length} font records to ${path.relative(root,output)}`);
