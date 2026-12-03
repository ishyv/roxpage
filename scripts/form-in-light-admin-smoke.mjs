import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const base = new URL(process.argv[2] || 'http://127.0.0.1:4200');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname));
const b = await chromium.launch({ channel: 'msedge' });
const list=[];
let preLoginRequests = 0;
let loads = 0;
try {
  const ctx = await b.newContext({viewport:{width:1440,height:950},reducedMotion:'reduce',serviceWorkers:'block'});
  await ctx.route('**/*', async route => {
    const req=route.request();
    const url=new URL(req.url());
    if (url.origin !== base.origin) return route.abort();
    if (url.pathname === '/api/admin/gallery/validate-url') return route.fulfill({json:{valid:true}});
    if (url.pathname !== '/api/admin/gallery') return route.continue();
    const cookie = await req.headerValue('cookie');
    if (!cookie) {
      preLoginRequests++;
      return route.fulfill({status:401,json:{error:'Unauthorized fixture request'}});
    }
    if (req.method()==='GET') {
      loads++;
      return route.fulfill({json:{items:list,unregistered:[],count:list.length}});
    }
    const dto = req.postDataJSON();
    if (req.method()==='POST') {
      const row={...dto,id:String(list.length+1),createdAt:'2026-12-03T12:00:00Z',updatedAt:'2026-12-03T12:00:00Z',order:list.length,
        fallbackSrc:dto.kind==='local'?'/rox_page_assets/portrait_1.webp':undefined,
        remoteUrl:dto.kind==='remote'?dto.remote.url:undefined};
      list.push(row);
      return route.fulfill({status:201,json:{success:true,item:row}});
    }
    if (req.method()==='PATCH') {
      const row=list.find(item=>item.id===url.searchParams.get('id'));
      assert.equal(dto.ifMatchUpdatedAt,row.updatedAt);
      Object.assign(row,dto);
      return route.fulfill({json:{success:true,item:row}});
    }
    return route.abort();
  });
  const p=await ctx.newPage();
  p.setDefaultTimeout(9000);
  const errors=[];
  p.on('pageerror', e=>errors.push(e.message));
  p.on('dialog', d=>d.accept());
  assert.equal((await p.goto(new URL('/admin/gallery',base).href)).status(),200);
  await p.getByRole('heading',{name:'Admin Access'}).waitFor();
  assert.equal(await p.getByRole('heading',{name:'Gallery Manager'}).count(),0);
  await p.getByPlaceholder('Enter admin token...').fill('rox-qa-admin-fixture');
  const listResponse = p.waitForResponse(r => new URL(r.url()).pathname === '/api/admin/gallery' && r.request().method() === 'GET' && r.ok());
  await p.getByRole('button',{name:'Connect',exact:true}).click();
  await p.getByRole('heading',{name:'Gallery Manager'}).waitFor();
  await listResponse;
  assert.equal(preLoginRequests,0);
  assert.equal(loads,1);
  for (const kind of ['local','remote']) {
    await p.locator('.admin-header').getByRole('button',{name:/Add Artwork/}).click();
    const dialog=p.getByRole('dialog',{name:'Add Artwork'});
    if(kind==='local') {
      await dialog.getByRole('button',{name:/Local File/}).click();
      await dialog.getByLabel('Filename',{exact:true}).fill('lg_fixture.webp');
    } else {
      await dialog.getByLabel('Image URL',{exact:true}).fill('https://images.example.com/fixture.webp');
      await dialog.getByText(/Valid image URL/).waitFor();
    }
    await dialog.getByLabel(/Caption/).fill(kind==='local'?'Fixture local print':'Fixture remote print');
    await dialog.getByLabel(/Alt Text/).fill('Fixture art description');
    await dialog.getByRole('button',{name:/Add to Gallery/}).click();
    await dialog.waitFor({state:'hidden'});
  }
  assert.deepEqual(list.map(row=>[row.kind,row.size,row.published]),[['local','large',true],['remote','small',true]]);
  await p.getByRole('button',{name:/Hide/}).first().click();
  await p.getByRole('button',{name:/Show/}).first().waitFor();
  assert.equal(list[0].published,false);
  assert.deepEqual(errors,[]);
  console.log('PASS real local sign-in, loading after auth, local and URL imports, and hide UI with fixture records');
} finally { await b.close(); }
