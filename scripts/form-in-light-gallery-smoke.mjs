import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = new URL(process.argv[2] || 'http://127.0.0.1:4188');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Local only');
const browser = await chromium.launch({ channel: 'msedge' });

async function check(width, javaScriptEnabled, breakImage = false) {
  const context = await browser.newContext({viewport:{width,height:950},javaScriptEnabled,reducedMotion:'reduce',serviceWorkers:'block'});
  try {
    await context.route('**/*', r => {
      const u = new URL(r.request().url());
      if (u.origin !== base.origin || (breakImage && /lg_rox_eat-\d+\.(avif|webp)$/.test(u.pathname))) return r.abort();
      return r.continue();
    });
    const p = await context.newPage();
    const errs = [];
    p.on('pageerror', e => errs.push(e.message));
    assert.equal((await p.goto(new URL('/gallery',base).href)).status(), 200);
    await p.getByRole('heading',{name:'Gallery',level:1,exact:true}).waitFor();
    const entries = p.locator('#gallery .prints > li');
    assert.ok(await entries.count() >= 4, 'Local gallery fixture loaded');
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth <= innerWidth),true);
    if (breakImage) {
      await p.getByRole('status').filter({hasText:'Some images could not be loaded.'}).waitFor({state:'visible'});
      await entries.first().getByText('Image unavailable').waitFor({state:'visible'});
    } else {
      const image = entries.first().locator('img');
      assert.ok(await image.evaluate(i => i.decode().then(()=> i.naturalWidth > 0)));
      assert.equal(await image.evaluate(i=>getComputedStyle(i).opacity),'1','Art visible without script');
      const link = entries.first().getByRole('link',{name:/Open image:/});
      assert.match(await link.getAttribute('href'),/^\/rox_page_assets\//);
      assert.match(await link.getAttribute('rel'),/noopener/);
      await link.focus();
      assert.equal(await link.evaluate(e=>document.activeElement === e),true);
    }
    assert.deepEqual(errs,[]);
    if (process.env.ROX_QA_CAPTURE === '1' && !breakImage) {
      await p.evaluate(()=>scrollTo(0,0));
      await p.screenshot({path:'docs/design/form-in-light-qa/RoxGallery-'+width+'.png'});
    }
    console.log('PASS gallery ' + width + ' ' + (breakImage?'broken asset':'print and direct link'));
  } finally { await context.close(); }
}

try {
  await check(390,false);
  await check(1440,false);
  await check(390,true,true);
} finally { await browser.close(); }
