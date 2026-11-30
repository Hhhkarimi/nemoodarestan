// Browser acceptance coverage for the Pictogram and UpSet editors.
// Run after building: npm run verify:new-studios. BASE_URL can target a deployed build.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root} from './run.mjs';
const out=resolve(root,'outputs/browser-qa');await mkdir(out,{recursive:true});
const base=process.env.BASE_URL||'http://127.0.0.1:4318';
const server=process.env.BASE_URL?null:spawn(process.execPath,[resolve(root,'scripts/serve.mjs')],{cwd:root,env:{...process.env,PORT:'4318'},stdio:'inherit'});
let browser;const results=[],errors=[];
try{
  let ready=false;for(let i=0;i<100;i++){try{const response=await fetch(base);if(response.ok){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,200));}assert.ok(ready,'Preview server must start');
  browser=await chromium.launch({headless:true});
  const context=await browser.newContext({viewport:{width:1440,height:1100},acceptDownloads:true});
  async function open(kind){const page=await context.newPage();page.on('pageerror',e=>errors.push({kind,message:e.message}));await page.goto(base+'/studio/'+kind);const frame=page.frameLocator('#editor-frame');await frame.locator('#canvas svg').waitFor();await frame.locator('body').evaluate(async el=>{await el.ownerDocument.fonts.ready;});return {page,frame};}
  async function step(f,n){await f.locator(`[data-step="${n}"]`).click();await f.locator(n===0?'#example':n===1?'[data-setting="fontFamily"]':'#html-export').waitFor();}
  async function setting(f,key,value){const el=f.locator(`[data-setting="${key}"]`);const tag=await el.evaluate(n=>n.tagName);if(tag==='SELECT')await el.selectOption(String(value));else if(typeof value==='boolean')await el.setChecked(value);else {await el.fill(String(value));await el.press('Tab');}}
  async function imported(f,csv){await step(f,0);await f.locator('[data-mode="text"]').click();await f.locator('#text-data').fill(csv);await f.locator('#apply-text').click();await f.locator('#toast').filter({hasText:'داده‌ها اعمال شدند.'}).waitFor();assert.equal(await f.locator('#canvas .error-box').count(),0);}
  async function download(page,locator,name){const [file]=await Promise.all([page.waitForEvent('download'),locator.click()]);const target=resolve(out,name);await file.saveAs(target);assert.ok((await readFile(target)).length>0);return target;}
  async function screenshot(page,name){await page.screenshot({path:resolve(out,name+'.png'),fullPage:true});}
  async function common(kind,page,f){
    await step(f,1);await setting(f,'fontFamily','Tahoma');await setting(f,'titleSize',34);await setting(f,'fontSize',16);await f.locator('[data-palette="vivid"]').click();
    assert.match(await f.locator('#canvas svg').getAttribute('style'),/Tahoma/);assert.equal(await f.locator('#canvas svg text').first().getAttribute('font-size'),'34');
    const painted=kind==='pictogram'?'[data-fraction] path':'rect[height="16"]';assert.equal(await f.locator(painted).first().getAttribute('fill'),'#087f8c');
    await f.locator('[data-group-color]').first().evaluate(el=>{el.value='#b54850';el.dispatchEvent(new Event('change',{bubbles:true}));});assert.equal(await f.locator(painted).first().getAttribute('fill'),'#b54850');
    await f.locator('#font-file').setInputFiles(resolve(root,'apps',kind,'public/fonts/vazirmatn.woff2'));await f.locator('#toast').filter({hasText:'فونت بارگذاری شد'}).waitFor();
    assert.match(await f.locator('[data-setting="fontFamily"]').inputValue(),/^uploaded-/);
    await step(f,2);const project=await download(page,f.locator('#save-panel'),kind+'-project.json');const parsed=JSON.parse(await readFile(project,'utf8'));assert.equal(parsed.fonts.length,1);assert.match(parsed.settings.fontFamily,/^uploaded-/);
    const svg=await download(page,f.locator('#panel [data-export="svg"]'),kind+'.svg');const vector=await readFile(svg,'utf8');assert.match(vector,/@font-face/);assert.match(vector,/data:font\//);assert.match(vector,/uploaded-/);
    await download(page,f.locator('#panel [data-export="png"]'),kind+'.png');await download(page,f.locator('#panel [data-export="jpg"]'),kind+'.jpg');await download(page,f.locator('#html-export'),kind+'.html');await download(page,f.locator('#csv-export'),kind+'.csv');await download(page,f.locator('#xlsx-export'),kind+'.xlsx');
    const offline=await context.newPage();await offline.goto('file://'+resolve(out,kind+'.html'));await offline.locator('svg').waitFor();await offline.close();
    await f.locator('#project-file').setInputFiles(project);await f.locator('#canvas svg').waitFor();await step(f,1);assert.equal(await f.locator('[data-setting="fontFamily"]').inputValue(),parsed.settings.fontFamily);results.push(kind+': fonts, sizes, palette, project reload, PNG/JPG/SVG/HTML/CSV/Excel');return parsed;
  }
  const {page:pic,frame:pf}=await open('pictogram');await screenshot(pic,'pictogram-desktop');assert.equal(await pf.locator('[data-pictogram-category]').count(),4);
  assert.ok(await pf.locator('#canvas svg').evaluate(svg=>[...svg.querySelectorAll('[data-pictogram-category] text')].every(n=>{const b=n.getBBox();return b.x>=25&&b.x+b.width<=1175;})),'Pictogram labels stay within the canvas');
  await imported(pf,'گروه,مقدار\nآموزش,۲٫۵\nسلامت,۴\nصفر,۰');await step(pf,1);await setting(pf,'pictogramUnit',1);await setting(pf,'pictogramAutoUnit',false);assert.equal(await pf.locator('[data-fraction="0.5"]').count(),1);assert.equal(await pf.locator('[data-pictogram-category="آموزش"]').getAttribute('data-icon-count'),'2.5');
  const symbol=resolve(out,'custom-symbol.svg');await writeFile(symbol,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><g transform="translate(1 1)"><path d="M1 1H20V20H1Z M6 6H15V15H6Z" fill-rule="evenodd"/></g></svg>');await pf.locator('[data-symbol-file="0"]').setInputFiles(symbol);await pf.locator('#toast').filter({hasText:'آیکون بارگذاری شد'}).waitFor();assert.equal(await pf.locator('[data-symbol-choice="0"]').inputValue(),'custom');
  await pf.locator('[data-pictogram-category="آموزش"]').press('Enter');assert.match(await pf.locator('#selection').innerText(),/آموزش/);
  const savedPic=await common('pictogram',pic,pf);assert.equal(savedPic.icons['آموزش'].paths[0].fillRule,'evenodd');assert.equal(savedPic.settings.pictogramUnit,1);await screenshot(pic,'pictogram-custom');
  const malicious=resolve(out,'invalid-icon.svg');await writeFile(malicious,'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><script>alert(1)</script><path d="M0 0H24V24Z"/></svg>');await pf.locator('[data-symbol-file="0"]').setInputFiles(malicious);await pf.locator('#toast').filter({hasText:'SVG باید فقط'}).waitFor();assert.equal(await pf.locator('[data-symbol-choice="0"]').inputValue(),'custom');
  const {page:up,frame:uf}=await open('upset');await screenshot(up,'upset-desktop');assert.equal(await uf.locator('[data-intersection]').count(),13);
  const geometry=await uf.locator('#canvas svg').evaluate(svg=>{const names=['اینستاگرام','تلگرام','یوتیوب','لینکدین'],texts=[...svg.querySelectorAll('text')].filter(n=>names.includes(n.firstChild?.textContent)),leftDot=Math.min(...[...svg.querySelectorAll('[data-intersection] circle')].map(n=>Number(n.getAttribute('cx'))-Number(n.getAttribute('r'))));return {labels:texts.length,clear:texts.every(n=>{const b=n.getBBox();return b.x+b.width<leftDot-8;}),barWidths:[...svg.querySelectorAll('rect[height="16"]')].map(n=>Number(n.getAttribute('width')))};});assert.equal(geometry.labels,4);assert.ok(geometry.clear,'Set names must not touch matrix dots');assert.equal(new Set(geometry.barWidths).size,4);
  await imported(uf,'مجموعه‌ها,تعداد\nالف,۱۰\nب,۲۰\nالف | ب,۵\nب | الف,۲\nهیچ‌کدام,۳');assert.match(await uf.locator('#stats').innerText(),/۴۰/);assert.equal(await uf.locator('[data-intersection]').count(),4);
  await step(uf,1);await setting(uf,'upsetMinDegree',2);assert.equal(await uf.locator('[data-intersection]').count(),1);assert.equal(await uf.locator('[data-intersection]').getAttribute('data-count'),'7');assert.match(await uf.locator('#stats').innerText(),/۴۰/);await setting(uf,'upsetMaxDegree',1);await uf.locator('#toast').filter({hasText:'کمینهٔ تعداد مجموعه‌ها'}).waitFor();assert.equal(await uf.locator('[data-setting="upsetMaxDegree"]').inputValue(),'12');
  await setting(uf,'upsetMinDegree',0);await setting(uf,'upsetMinSize',100);assert.match(await uf.locator('#canvas').innerText(),/ترکیبی مطابق/);await setting(uf,'upsetMinSize',0);
  const csv=resolve(out,'membership.csv');await writeFile(csv,'شناسه,الف,ب,وزن\na,۱,۰,۱۰\nb,۱,۱,۷\nc,۰,۰,۳\nd,۰,۱,۰');await step(uf,0);await uf.locator('[data-mode="file"]').click();await uf.locator('#data-file').setInputFiles(csv);await uf.locator('#toast').filter({hasText:'داده‌های فایل وارد شدند.'}).waitFor();assert.match(await uf.locator('#stats').innerText(),/۲۰/);await uf.locator('[data-intersection]').first().press('Enter');assert.match(await uf.locator('#selection').innerText(),/فقط/);await common('upset',up,uf);
  if(await uf.locator('#clear-selection').isVisible())await uf.locator('#clear-selection').click();await screenshot(up,'upset-custom');
  for(const width of [390,768])for(const kind of ['pictogram','upset']){const device=await browser.newContext({viewport:{width,height:1000}}),page=await device.newPage();page.on('pageerror',e=>errors.push({kind,width,message:e.message}));await page.goto(base+'/studio/'+kind);const f=page.frameLocator('#editor-frame');await f.locator('#canvas svg').waitFor();await f.locator('body').evaluate(async el=>{await el.ownerDocument.fonts.ready;});const dimensions=await f.locator('body').evaluate(el=>({width:el.ownerDocument.documentElement.clientWidth,scroll:el.ownerDocument.documentElement.scrollWidth}));assert.ok(dimensions.scroll<=dimensions.width+1,`${kind}: overflow at ${width}`);await screenshot(page,kind+'-'+width);await device.close();results.push(kind+': responsive '+width);}
  const gallery=await context.newPage();await gallery.goto(base);assert.ok(await gallery.getByRole('link',{name:/تصویری/}).count()>0);assert.ok(await gallery.getByRole('link',{name:/اشتراک مجموعه‌ها/}).count()>0);results.push('gallery: both studios discoverable');
  assert.deepEqual(errors,[],'No browser runtime errors');await writeFile(resolve(out,'results.json'),JSON.stringify({results,errors},null,2));console.log(JSON.stringify({results,errors},null,2));
}catch(error){
  await writeFile(resolve(out,'failure.txt'),String(error.stack||error));
  let index=0;for(const context of browser?.contexts()??[])for(const page of context.pages())if(page.url().startsWith(base))try{await page.screenshot({path:resolve(out,`failure-${index++}.png`),fullPage:true});}catch{}
  throw error;
}finally{await browser?.close();server?.kill();}
