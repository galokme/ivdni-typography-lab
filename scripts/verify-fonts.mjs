import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(await readFile('FONT_PROVENANCE.json','utf8'));
let count=0;
for(const family of manifest){
 if(hash(await readFile(`public/fonts/${family.family}/LICENSE`))!==family.licenseSha256)throw Error(`License mismatch: ${family.family}`);
 for(const file of family.files){if(hash(await readFile(file.path))!==file.sha256)throw Error(`Font mismatch: ${file.path}`);count++;}
}
console.log(`Verified ${count} font binaries and ${manifest.length} original licenses`);
