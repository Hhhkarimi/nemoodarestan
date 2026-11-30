import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {root} from './run.mjs';
const base='https://nemoodarestan.vercel.app',out=resolve(root,'outputs/browser-qa'),errors=[],results=[];
await mkdir(out,{recursive:true});
let ready=false;for(let i=0;i<90;i++){try{const response=await fetch(base+'/studios/upset/index.html');if(response.ok&&(await response.text()).includes('اشتراک مجموعه')){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,1000));}assert.ok(ready,'Production must contain the new editors');
const browser=await chromium.launch({headless:true});
try{
  for(const width of [1440,390,768])for(const kind of ['pictogram','upset']){
    const context=await browser.newContext({viewport:{width,height:1100}}),page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
    const response=await page.goto(base+'/studio/'+kind);assert.equal(response.status(),200);await page.locator('#studio-select').waitFor();assert.ok(await page.locator('#studio-select option').count()>=24);
    const frame=page.frameLocator('#editor-frame');await frame.locator('#canvas svg').waitFor();await frame.locator('body').evaluate(async el=>{await el.ownerDocument.fonts.ready;});assert.equal(await frame.locator('#canvas .error-box').count(),0);
    assert.equal(await frame.locator(kind==='pictogram'?'[data-pictogram-category]':'[data-intersection]').count(),kind==='pictogram'?4:13);
    const fit=await frame.locator('body').evaluate(el=>({width:el.ownerDocument.documentElement.clientWidth,scroll:el.ownerDocument.documentElement.scrollWidth}));assert.ok(fit.scroll<=fit.width+1);
    await page.screenshot({path:resolve(out,`production-${kind}-${width}.png`),fullPage:true});results.push({kind,width,url:page.url(),fit});await context.close();
  }
  assert.deepEqual(errors,[]);await writeFile(resolve(out,'production-results.json'),JSON.stringify({results,errors},null,2));console.log('Production verified on desktop, mobile and tablet.');
}catch(error){
  await writeFile(resolve(out,'production-failure.txt'),String(error.stack||error));
  let index=0;for(const context of browser.contexts())for(const page of context.pages()){await writeFile(resolve(out,`production-failure-${index}.html`),await page.content());await page.screenshot({path:resolve(out,`production-failure-${index++}.png`),fullPage:true});console.log(JSON.stringify({url:page.url(),title:await page.title(),body:(await page.locator('body').innerText()).slice(0,2000)}));}
  throw error;
}finally{await browser.close();}
