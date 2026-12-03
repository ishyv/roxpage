import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = new URL(process.argv[2] ?? 'http://127.0.0.1:4215/');
assert.ok(['127.0.0.1','localhost'].includes(base.hostname));
const browser = await chromium.launch({ channel:'msedge' });
async function inspect(width, height, reducedMotion, javaScriptEnabled = true) {
 const ctx=await browser.newContext({viewport:{width,height},reducedMotion,javaScriptEnabled});
 await ctx.route('**/*',r=>new URL(r.request().url()).origin===base.origin?r.continue():r.abort());
 const page=await ctx.newPage();
 page.setDefaultTimeout(5500);
 const crashes=[]; page.on('pageerror',e=>crashes.push(e.message));
 try {
  assert.equal((await page.goto(base.href)).status(),200);
  await page.getByRole('heading',{name:'RoxxanneXP', exact:true}).waitFor();
  const scene=page.locator('[data-ink-scene]');
  const art=scene.locator('img');
  await art.evaluate(el=>el.decode());
  assert.match(await art.getAttribute('src'),/mdh_rox_weird/);
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth));
  const artWindow=page.locator('[data-ink-window]');
  async function measure(){return artWindow.evaluate(e=>getComputedStyle(e).clipPath);}
  const start=await measure();
  if(reducedMotion==='no-preference'){
    assert.match(start,/polygon/);
    const shift = await scene.evaluate(e=>({start:e.getBoundingClientRect().top+scrollY,range:e.offsetHeight-e.querySelector('.projector').offsetHeight}));
    assert.ok(shift.range > 100 && shift.range < height + 1);
    await page.screenshot({path:process.env.TEMP+'/rox-entry-'+width+'.png'});
    await page.evaluate(({start,range})=>scrollTo(0,start+range*.53),shift);
    await page.waitForFunction(before=>getComputedStyle(document.querySelector('[data-ink-window]')).clipPath!==before,start);
    const mid=await measure();
    assert.match(mid,/polygon/);
    if(width<500)assert.ok((await art.boundingBox()).y<height*.46);
    await page.screenshot({path:process.env.TEMP+'/rox-mid-'+width+'.png'});
    await page.evaluate(({start,range})=>scrollTo(0,start+range*.90),shift);
    await page.waitForFunction(()=>getComputedStyle(document.querySelector('[data-ink-window]')).clipPath.startsWith('polygon(-24%'));
    await page.screenshot({path:process.env.TEMP+'/rox-reveal-'+width+'.png'});
    await page.evaluate(({start})=>scrollTo(0,start),shift);
    await page.waitForFunction(before=>getComputedStyle(document.querySelector('[data-ink-window]')).clipPath===before,start);
  } else {
    assert.equal(start,'none');
    await page.screenshot({path:process.env.TEMP+'/rox-still-'+width+'.png'});
  }
  await page.getByRole('link',{name:'Open Pencil and color'}).click();
  await page.waitForURL('**/work/pencil-and-color');
  await page.getByRole('link',{name:/View original image/}).waitFor();
  assert.equal(await page.getByRole('link',{name:/View original image/}).getAttribute('href'),'/rox_page_assets/gallery/mdh_rox_weird.webp');
  await page.goto(base.href);
  await page.getByRole('link',{name:'Browse the collection'}).click();
  await page.waitForURL('**/#works');
  for(let i=0;i<30 && (await page.locator('#works').boundingBox()).y>=120;i++) await new Promise(resolve=>setTimeout(resolve,60));
  assert.ok((await page.locator('#works').boundingBox()).y<120);
  assert.deepEqual(crashes,[]);
  console.log(width,reducedMotion,javaScriptEnabled,'passed');
 } finally {await ctx.close();}
}
try {
 await inspect(1440,960,'no-preference');
 await inspect(390,844,'no-preference');
 await inspect(360,800,'reduce',false);
} finally {await browser.close();}
