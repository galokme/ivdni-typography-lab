#!/usr/bin/env node
/**
 * Reproduce: node scripts/legacy-capture.mjs
 * Optional: CHROME_PATH=<Chromium executable>; --css-delay-ms=150 (default).
 * No package changes, browser automation dependencies, production server or Git writes.
 * Starts a loopback-only, ephemeral Vite dev server and an isolated local Chromium
 * profile, verifies real rendered fonts via CDP, writes E/F PNG + JSON, then closes both.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createServer as createHttpServer } from 'node:http';
import crypto from 'node:crypto';
import { createServer } from 'vite';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const delayOption=process.argv.find(a=>a.startsWith('--css-delay-ms='));
const cssDelayMs=Number(delayOption?.split('=')[1] ?? 150);
if(!Number.isFinite(cssDelayMs)||cssDelayMs<0||cssDelayMs>10000)throw Error('Invalid --css-delay-ms');
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const sha256=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const relative=file=>path.relative(root,file).replaceAll('\\','/');
const assert=(value,message)=>{if(!value)throw Error(message);};
async function exists(file){try{await fs.access(file);return true;}catch{return false;}}
async function waitFor(fn,label,timeout=120000){
  const start=Date.now();
  while(Date.now()-start<timeout){const result=await fn();if(result)return result;await sleep(100);}
  throw Error(`Timed out: ${label}`);
}
class CDP {
  constructor(ws){this.ws=ws;this.id=0;this.pending=new Map();this.listeners=new Map();
    ws.addEventListener('message',event=>{
      const msg=JSON.parse(event.data);
      if(msg.id){const p=this.pending.get(msg.id);if(!p)return;clearTimeout(p.timer);this.pending.delete(msg.id);msg.error?p.reject(Error(JSON.stringify(msg.error))):p.resolve(msg.result);}
      else for(const fn of this.listeners.get(msg.method)||[])fn(msg.params);
    });
    ws.addEventListener('close',()=>{for(const p of this.pending.values()){clearTimeout(p.timer);p.reject(Error('CDP closed'));}this.pending.clear();});
  }
  static async connect(url){const ws=new WebSocket(url);await new Promise((resolve,reject)=>{ws.addEventListener('open',resolve,{once:true});ws.addEventListener('error',reject,{once:true});});return new CDP(ws);}
  on(method,fn){const list=this.listeners.get(method)||[];list.push(fn);this.listeners.set(method,list);}
  send(method,params={}){const id=++this.id;return new Promise((resolve,reject)=>{const timer=setTimeout(()=>{this.pending.delete(id);reject(Error(`CDP timeout: ${method}`));},120000);this.pending.set(id,{resolve,reject,timer});this.ws.send(JSON.stringify({id,method,params}));});}
  async evaluate(expression){const r=await this.send('Runtime.evaluate',{expression,awaitPromise:true,returnByValue:true});if(r.exceptionDetails)throw Error(JSON.stringify(r.exceptionDetails));return r.result.value;}
  close(){this.ws.close();}
}
const browserCandidates=[process.env.CHROME_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  '/usr/bin/chromium','/usr/bin/chromium-browser','/usr/bin/google-chrome'].filter(Boolean);
const chromePath=await (async()=>{for(const p of browserCandidates)if(await exists(p))return p;throw Error('Chromium not found. Set CHROME_PATH.');})();
let server,httpServer,chrome,browser,profile;
const activePages=new Set();
try{
  server=await createServer({root,configFile:false,logLevel:'warn',server:{host:'127.0.0.1',middlewareMode:true,watch:null,hmr:false,open:false}});
  httpServer=createHttpServer(server.middlewares);
  await new Promise((resolve,reject)=>{httpServer.once('error',reject);httpServer.listen(0,'127.0.0.1',resolve);});
  const address=httpServer.address();
  const origin=`http://127.0.0.1:${address.port}`;
  profile=await fs.mkdtemp(path.join(root,'.legacy-chrome-'));
  console.log(`Temporary local dev server: ${origin}; isolated Chromium profile created.`);
  chrome=spawn(chromePath,['--headless=new','--remote-debugging-port=0',`--user-data-dir=${profile}`,
    '--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-networking',
    '--disable-component-update','--disable-sync','--disable-default-apps','--disable-breakpad',
    '--metrics-recording-only','--password-store=basic','--force-color-profile=srgb','--hide-scrollbars','about:blank'],
    {cwd:root,stdio:'ignore',windowsHide:true});
  let spawnError;chrome.once('error',error=>{spawnError=error;});
  const portFile=path.join(profile,'DevToolsActivePort');
  const portData=await waitFor(async()=>{if(spawnError)throw spawnError;if(chrome.exitCode!==null)throw Error(`Chromium exited ${chrome.exitCode}`);if(!await exists(portFile))return false;return (await fs.readFile(portFile,'utf8')).trim().split(/\r?\n/);},'Chromium debugging port',30000);
  const debugOrigin=`http://127.0.0.1:${portData[0]}`;
  browser=await CDP.connect(`ws://127.0.0.1:${portData[0]}${portData[1]}`);
  const browserVersion=await browser.send('Browser.getVersion');
  const viewport={width:1440,height:1200,deviceScaleFactor:1,mobile:false};
  for(const preset of ['E','F']){
    console.log(`Preset ${preset}: cold navigation; delaying each font CSS by ${cssDelayMs}ms.`);
    const target=await browser.send('Target.createTarget',{url:'about:blank'});
    const targets=await (await fetch(`${debugOrigin}/json/list`)).json();
    const page=await CDP.connect(targets.find(t=>t.id===target.targetId).webSocketDebuggerUrl);
    activePages.add(page);
    const requests=new Map(),responses=[],failed=[],consoleErrors=[],exceptions=[],externalAttempts=[],interceptionErrors=[];
    page.on('Network.requestWillBeSent',p=>requests.set(p.requestId,p.request.url));
    page.on('Network.responseReceived',p=>responses.push({url:p.response.url,status:p.response.status,type:p.type,mimeType:p.response.mimeType,fromDiskCache:p.response.fromDiskCache||false}));
    page.on('Network.loadingFailed',p=>failed.push({url:requests.get(p.requestId),error:p.errorText,canceled:p.canceled||false}));
    page.on('Runtime.consoleAPICalled',p=>{if(p.type==='error')consoleErrors.push(p.args.map(a=>a.value||a.description||'').join(' '));});
    page.on('Runtime.exceptionThrown',p=>exceptions.push(p.exceptionDetails));
    page.on('Fetch.requestPaused',p=>{(async()=>{
      const url=p.request.url;
      if(!url.startsWith(origin+'/')&&!url.startsWith('data:')&&!url.startsWith('about:')){
        externalAttempts.push(url);await page.send('Fetch.failRequest',{requestId:p.requestId,errorReason:'BlockedByClient'});return;
      }
      if(url.includes('/fonts/')&&new URL(url).pathname.endsWith('.css'))await sleep(cssDelayMs);
      await page.send('Fetch.continueRequest',{requestId:p.requestId});
    })().catch(error=>interceptionErrors.push(String(error)));});
    await page.send('Page.enable');await page.send('Runtime.enable');await page.send('Network.enable');
    await page.send('DOM.enable');await page.send('CSS.enable');
    await page.send('Network.setCacheDisabled',{cacheDisabled:true});await page.send('Network.clearBrowserCache');
    await page.send('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
    await page.send('Emulation.setDeviceMetricsOverride',viewport);
    await page.send('Emulation.setEmulatedMedia',{features:[{name:'prefers-reduced-motion',value:'reduce'}]});
    const url=`${origin}/legacy.html?preset=${preset}`;
    await page.send('Page.navigate',{url});
    await waitFor(async()=>{
      const state=await page.evaluate(`(()=>{const a=document.querySelector('.app');return a?{ready:a.dataset.legacyReady,error:a.dataset.fontError,preset:a.dataset.preset}:null;})()`);
      if(state?.error)throw Error(`Preset ${preset}: ${state.error}`);
      return state?.ready==='true'&&state.preset===preset;
    },`preset ${preset} actual-text font readiness`);
    await page.evaluate('document.fonts.ready.then(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))).then(()=>true)');
    // The same DOM nodes that are visible in the real specimen, never detached proxies.
    const state=await page.evaluate(`(()=>{
      const app=document.querySelector('.app'),s=getComputedStyle(app);
      return {ready:app.dataset.legacyReady,preset:app.dataset.preset,status:JSON.parse(app.dataset.fontStatus),
        documentFontsStatus:document.fonts.status,cssSheets:[...document.styleSheets].map(s=>s.href).filter(Boolean),
        stacks:Object.fromEntries(['--ui','--prose','--cjk','--mono'].map(k=>[k,s.getPropertyValue(k).trim()])),
        controls:[...document.querySelectorAll('.field')].map(e=>({label:e.querySelector('span').textContent,value:e.querySelector('select').value})),
        ranges:[...document.querySelectorAll('input[type=range]')].map(e=>({label:e.closest('label').querySelector('span').childNodes[0].textContent,value:e.value})),
        paneWidth:document.querySelector('.agent').getBoundingClientRect().width,
        inventoryLink:document.querySelector('a[href="/?inventory=1"]')?.getAttribute('href'),
        exampleLabel:document.querySelector('table caption')?.textContent,
        oldInventoryPresent:!!document.querySelector('.inventory-card'),
        probes:[...document.querySelectorAll('[data-font-probe]')].map(e=>{const s=getComputedStyle(e);return {id:e.dataset.fontProbe,text:e.textContent,fontFamily:s.fontFamily,fontWeight:s.fontWeight,fontSize:s.fontSize,lineHeight:s.lineHeight,letterSpacing:s.letterSpacing};})};
    })()`);
    assert(Object.values(state.status).every(s=>s==='loaded'),`Preset ${preset}: failed family readiness`);
    assert(state.documentFontsStatus==='loaded',`Preset ${preset}: pending document fonts`);
    assert(state.cssSheets.filter(u=>u.includes('/fonts/')).length===10,'Font stylesheet barrier missing CSS');
    assert(state.inventoryLink==='/?inventory=1'&&!state.oldInventoryPresent,'Legacy inventory was not removed');
    assert(state.exampleLabel?.includes('非实测覆盖率'),'Missing example-only table label');
    const expectedRoles=preset==='E'?{ui:'Geist',prose:'Geist Serif',chinese:'Noto Sans SC',mono:'Geist Mono'}:{ui:'Instrument Sans',prose:'IBM Plex Serif',chinese:'Source Han Sans SC',mono:'JetBrains Mono'};
    const expectedNames=preset==='E'?['Geist Sans','Geist Serif','Noto Sans SC','Geist Mono']:['Instrument Sans','IBM Plex Serif','Source Han Sans SC','JetBrains Mono'];
    assert(JSON.stringify(state.controls.map(c=>c.value))===JSON.stringify(expectedNames),'Historical role selections changed');
    const expectedRange=preset==='E'?['16','450','1.6','-0.008']:['16','450','1.66','-0.006'];
    assert(JSON.stringify(state.ranges.map(c=>c.value))===JSON.stringify(expectedRange),'Historical type parameters changed');
    assert(state.paneWidth===400,'Historical default pane width changed');
    const doc=await page.send('DOM.getDocument',{depth:-1});
    const probes=[];
    for(const probe of state.probes){
      const node=await page.send('DOM.querySelector',{nodeId:doc.root.nodeId,selector:`[data-font-probe="${probe.id}"]`});
      const actual=await page.send('CSS.getPlatformFontsForNode',{nodeId:node.nodeId});
      const used=actual.fonts.filter(f=>f.glyphCount>0);
      const isCard=probe.id.startsWith('card-');
      const cardId=isCard?probe.id.split('-')[1]:null;
      const cardHan={A:'Noto Sans SC',B:'Noto Serif SC',C:'Noto Sans SC',D:'Noto Sans SC',E:'Noto Sans SC',F:'Source Han Sans SC'};
      const cardLatin={A:'Source Serif 4',B:'Spectral',C:'Newsreader',D:'IBM Plex Sans',E:'Geist Serif',F:'IBM Plex Serif'};
      let expected;
      if(isCard)expected=probe.id.endsWith('-han')?cardHan[cardId]:cardLatin[cardId];
      else if(probe.id.startsWith('prose'))expected=expectedRoles.prose;
      else if(probe.id.startsWith('mono')||probe.id==='code')expected=expectedRoles.mono;
      else if(probe.id.startsWith('cjk')||probe.id.includes('han')||probe.id==='mixed-rest')expected=expectedRoles.chinese;
      else expected=expectedRoles.ui;
      const normalize=name=>name.toLowerCase().replace(/[^a-z0-9]/g,'');
      const matching=used.filter(f=>normalize(f.familyName).includes(normalize(expected)));
      assert(matching.length>0,`${preset}/${probe.id}: expected ${expected}, actually ${JSON.stringify(used)}`);
      assert(used.every(f=>f.isCustomFont),`${preset}/${probe.id}: unexpected system-font fallback ${JSON.stringify(used)}`);
      // Mixed-script whitespace can be supplied by the Latin UI face; Han glyphs
      // themselves must all come from the selected local Chinese custom font.
      const hanCount=[...probe.text].filter(c=>/\p{Script=Han}/u.test(c)).length;
      if(hanCount)assert(matching.reduce((n,f)=>n+f.glyphCount,0)>=hanCount,`${preset}/${probe.id}: Han glyph coverage shortfall`);
      probes.push({...probe,expectedFamily:expected,actualFonts:used,verified:true});
    }
    assert(probes.length===23,'Missing actual-text probe nodes (11 specimen + 12 preset-card nodes)');
    assert(!consoleErrors.length&&!exceptions.length,`Browser JS errors: ${JSON.stringify({consoleErrors,exceptions})}`);
    assert(!externalAttempts.length&&!interceptionErrors.length,`Non-local/interception failure: ${JSON.stringify({externalAttempts,interceptionErrors})}`);
    const assetResponses=responses.filter(r=>r.url.includes('/fonts/'));
    assert(assetResponses.every(r=>r.status===200),'One or more local font assets failed');
    assert(!failed.filter(r=>r.url?.includes('/fonts/')||r.url?.includes('/src/')).length,'Font/source network request failed');
    const fontAssets=[];
    for(const response of assetResponses.filter(r=>r.type==='Font')){
      const localFile=path.join(root,'public',decodeURIComponent(new URL(response.url).pathname));
      const bytes=await fs.readFile(localFile);
      fontAssets.push({file:relative(localFile),bytes:bytes.length,sha256:sha256(bytes),status:response.status});
    }
    const metrics=await page.send('Page.getLayoutMetrics');
    const capture=await page.send('Page.captureScreenshot',{format:'png',fromSurface:true,captureBeyondViewport:false,clip:{x:0,y:0,width:viewport.width,height:viewport.height,scale:1}});
    const png=Buffer.from(capture.data,'base64');
    assert(png.readUInt32BE(16)===1440&&png.readUInt32BE(20)===1200,'Unexpected PNG dimensions');
    const output=path.join(root,'screenshots',`preset-${preset}`);
    const report={
      schemaVersion:1,task:'TYPO-002 historical E/F actual-font calibration',historicalCommit:'4aefa0def76f19996101c162eefff85ecaee2dc4',
      capturedAt:new Date().toISOString(),reproduce:'node scripts/legacy-capture.mjs',preset,url,
      environment:{node:process.version,chromium:browserVersion,chromePath,server:'temporary loopback-only Vite development server',isolatedProfile:true,coldCache:true,fontCssDelayMs:cssDelayMs,externalRequestsBlocked:true},
      viewport,contentSize:metrics.cssContentSize,screenshot:{file:`screenshots/preset-${preset}.png`,bytes:png.length,sha256:sha256(png),width:1440,height:1200},
      sourceFiles:await Promise.all(['legacy.html','src/legacy.tsx','src/styles.css','src/phase2-fonts.css','scripts/legacy-capture.mjs'].map(async file=>({file,sha256:sha256(await fs.readFile(path.join(root,file)))}))),
      readiness:{ready:state.ready,documentFontsStatus:state.documentFontsStatus,familyStatus:state.status,fontCssFiles:state.cssSheets.map(u=>new URL(u).pathname)},
      configuration:{controls:state.controls,ranges:state.ranges,paneWidth:state.paneWidth,fallbackStacks:state.stacks},
      inventory:{href:state.inventoryLink,hardcodedInventoryPresent:state.oldInventoryPresent},table:{exampleLabel:state.exampleLabel,coverageNumbersAreMeasurements:false},
      verification:{passed:true,method:'CDP CSS.getPlatformFontsForNode on the visible real text nodes',allProbesCustomFonts:true,probeCount:probes.length,expectedRoles,probes},
      localFontAssets:fontAssets,errors:{console:consoleErrors,exceptions,failedRequests:failed,externalAttempts,interceptionErrors},
      notes:['The historical weight control remains 450. Static 400-only fonts and Geist Serif (ELSH axis only) do not gain a real wght axis; Chromium weight matching/synthesis is preserved.','Table density/coverage percentages are historical example content, explicitly labeled as not measured.','The screenshot preserves the historical 1440 × 1200 viewport; CDP also inspects real rendered nodes below the viewport.']
    };
    await fs.mkdir(path.dirname(output),{recursive:true});
    await fs.writeFile(`${output}.png`,png);await fs.writeFile(`${output}.json`,JSON.stringify(report,null,2)+'\n');
    console.log(`Preset ${preset}: ${probes.length} actual-font probes PASS; ${fontAssets.length} local font responses; wrote ${relative(output)}.png + .json.`);
    page.close();activePages.delete(page);await browser.send('Target.closeTarget',{targetId:target.targetId});
  }
  console.log('E/F verification and capture complete. Cleaning temporary browser/server.');
}finally{
  for(const page of activePages)page.close();
  if(browser){try{await browser.send('Browser.close');}catch{}browser.close();}
  if(chrome&&chrome.exitCode===null){await Promise.race([new Promise(resolve=>chrome.once('exit',resolve)),sleep(5000)]);if(chrome.exitCode===null)chrome.kill();}
  if(httpServer){httpServer.closeAllConnections();await new Promise(resolve=>httpServer.close(resolve));}
  if(server)await server.close();
  if(profile){for(let attempt=0;attempt<15;attempt++){try{await fs.rm(profile,{recursive:true,force:true});break;}catch(error){if(attempt===14)console.warn(`Temporary profile cleanup warning: ${error}`);await sleep(300);}}}
}
