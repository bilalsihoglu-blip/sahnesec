const assert=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const fs=require('node:fs/promises');
const {chromium}=require('playwright');
const c=require('../core.js');
assert.equal(c.tc(3661.234),'01:01:01.234');
assert.ok(c.csv([c.record({source:'=1+2.mp4',start:1,end:2,score:50})]).includes("'=1+2.mp4"));
const dark=new Uint8Array(4*96*54), mid=dark.map((x,i)=>i%4===3?255:120);
assert.ok(c.measure(mid,96,54).score>c.measure(dark,96,54).score);
assert.equal(c.shortlist([{t:1,score:92},{t:1.1,score:90}],10).length,1);
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 const page=await browser.newPage({acceptDownloads:true,viewport:{width:1200,height:850}});
 const errors=[],network=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))network.push(r.url());});
 await page.context().setOffline(true);
 await page.goto(pathToFileURL(path.join(__dirname,'../index.html')).href);
 await page.click('#demo');
 await page.waitForFunction(()=>document.querySelector('#status').textContent.startsWith('Tarama tamamlandı.'),{},{timeout:20000});
 assert.ok(await page.locator('.card').count()>1,await page.locator('#status').innerText());
 await page.locator('.thumb').first().click();
 await page.waitForFunction(()=>document.querySelector('#player').readyState>=2);
 await page.locator('.mark').first().click();
 assert.equal(await page.locator('#selected').innerText(),'1 sahne seçili');
 await page.fill('#in','0.25');await page.fill('#out','1.5');await page.click('#apply');
 assert.match(await page.locator('#current').innerText(),/00:00:00\.250.*00:00:01\.500/);
 await page.check('#only');assert.equal(await page.locator('.card').count(),1);await page.uncheck('#only');
 for(const id of ['csv','json']){
  const d=page.waitForEvent('download');await page.click('#'+id);const download=await d;
  const output=await fs.readFile(await download.path(),'utf8');assert.match(output,/ornek-geometriler\.mp4/);
  if(id==='json')assert.equal(JSON.parse(output).scenes[0].in_timecode,'00:00:00.250');
 }
 await page.locator('#files').setInputFiles([
  {name:'test-two.mp4',mimeType:'video/mp4',buffer:await fs.readFile(path.join(__dirname,'../demo/ornek-geometriler.mp4'))},
  {name:'broken.mp4',mimeType:'video/mp4',buffer:Buffer.from('not a video')}
 ]);
 await page.click('#run');await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('1 dosyada okuma sorunu'),{},{timeout:20000});
 assert.match(await page.locator('#log').textContent(),/broken.mp4/);
 assert.ok(await page.locator('.thumb').filter({hasText:'test-two.mp4'}).count()>0);
 await page.setViewportSize({width:390,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 assert.deepEqual(errors,[]);assert.deepEqual(network,[]);
 await page.screenshot({path:'/tmp/sahnesec-smoke.png',fullPage:true});
 console.log('PASS: scoring, overlaps, timecodes, offline demo/preview, edited ranges, CSV and JSON, multiple files, corrupt-file recovery, mobile layout, no HTTP requests and no JS errors');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
