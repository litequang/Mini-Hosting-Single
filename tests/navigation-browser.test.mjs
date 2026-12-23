import {test,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import http from 'node:http';
const exe=process.env.MHS_BROWSER_TEST_EXE;
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mhs-navigation-'));process.env.MHS_HOME=path.join(temp,'home');process.env.MHS_DATA=path.join(temp,'data');process.env.PREFIX=path.join(temp,'prefix');
const probe=http.createServer();await new Promise(r=>probe.listen(0,'127.0.0.1',r));process.env.MHS_PORT=String(probe.address().port);await new Promise(r=>probe.close(r));
const c=await import('../panel/src/config.mjs');c.initialize();const sites=await import('../panel/src/sites.mjs'),{setPassword}=await import('../panel/src/security.mjs'),{createPanelServer}=await import('../panel/src/server.mjs'),{zip}=await import('./helpers.mjs');const site=await sites.addSite({slug:'browser-web',hostname:'browser.example.com'});setPassword('synthetic-browser-password-123456');after(()=>fs.rmSync(temp,{recursive:true,force:true}));
test('late Websites response and unsaved editor navigation', {skip:!exe}, async()=>{
 const {chromium}=await import('playwright-core'),server=createPanelServer();
 await sites.addSite({slug:'second',hostname:'second.example.com'});
 await new Promise(r=>server.listen(Number(process.env.MHS_PORT),'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:exe});
 try{
  const page=await browser.newPage({viewport:{width:390,height:844}});
  page.setDefaultTimeout(10000);
  const errors=[],dialogs=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('dialog',d=>{dialogs.push(d.message());return d.dismiss();});
  const click=selector=>page.locator(selector).first().click();
  await page.goto('http://127.0.0.1:'+process.env.MHS_PORT);
  await page.fill('#password','synthetic-browser-password-123456');
  await click('#loginForm button');
  const gate=Promise.withResolvers();
  await page.route('**/api/domain-status',async route=>{
   const response=await route.fetch();
   await gate.promise;
   await route.fulfill({response});
  });
  const pending=page.waitForRequest('**/api/domain-status');
  await click('[data-tab="sites"]');
  await pending;
  await click('[data-tab="files"]');
  await page.waitForSelector('#v21Site');
  const late=page.waitForResponse('**/api/domain-status');
  gate.resolve();await late;
  await click('[data-fm="edit"]');
  await page.locator('.cm-content').fill('unsaved');
  await page.waitForSelector('.unsaved');
  await click('#refreshBtn');
  await click('[data-tab="sites"]');
  await page.selectOption('#v21Site','second');
  assert.equal(await page.inputValue('#v21Site'),'browser-web');
  await click('[data-fm="edit"]');
  assert.equal(dialogs.length,4);
  assert.equal(await page.innerText('.cm-content'),'unsaved');
  await click('[data-fm="save"]');
  await page.waitForSelector('.unsaved',{state:'detached'});
  await click('[data-tab="sites"]');
  await page.waitForSelector('[data-action="manage-site:second"]');
  await page.fill('#siteQuery','second.example');
  assert.equal(await page.locator('.website:visible').count(),1);
  await click('.website:visible summary');
  assert.ok(await page.locator('[data-action="delete-site:second"]').isVisible());
  await click('[data-action="site-files:second"]');
  await page.waitForSelector('#v21Site');
  assert.equal(await page.inputValue('#v21Site'),'second');
  await click('#uploadPanel summary');
  assert.ok(await page.locator('#v21Upload').isVisible());
  await page.selectOption('#fileSort','size');
  await click('[data-fm="edit"]');
  await page.getByRole('button',{name:'Toàn màn hình'}).click();
  assert.ok(await page.locator('#v21Editor.expanded').isVisible());
  await page.getByRole('button',{name:'Thu nhỏ'}).click();
  for(const width of [360,390,430,1280]){
   await page.setViewportSize({width,height:844});
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   if(width<701)await click('#moreNav');
   for(const tab of ['domains','services','settings','databases','backups']){
    assert.ok(await page.locator('[data-tab="'+tab+'"]').isVisible(),tab);
   }
   if(width<701)await click('#moreNav');
  }
  assert.equal(dialogs.length,4);
  assert.deepEqual(errors,[]);
 }finally{await browser.close();server.closeAllConnections();await new Promise(r=>server.close(r));}
});
