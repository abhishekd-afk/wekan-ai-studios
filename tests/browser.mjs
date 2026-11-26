import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const root=new URL('/',process.env.BASE_URL||'http://127.0.0.1:5173/').href;
const screenshots=await mkdtemp(join(tmpdir(),'nitrostack-qa-'));
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')});
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
await context.grantPermissions(['clipboard-read','clipboard-write']);
const page=await context.newPage();
page.setDefaultTimeout(6500);
const failures=[];
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
const button=(name,loc=page)=>loc.getByRole('button',{name,exact:true});
const field=(name,loc=page)=>loc.getByLabel(name,{exact:true});
const link=(name,loc=page)=>loc.getByRole('link',{name,exact:true});
const dialog=()=>page.getByRole('dialog');
const heading=(name,loc=page)=>loc.getByRole('heading',{name,exact:true}).first().waitFor();
const visible=(text,loc=page)=>loc.getByText(text).first().waitFor();
const screenshot=name=>page.screenshot({path:join(screenshots,name+'.png')});
const route=async url=>{await page.goto(root+'#'+url); await page.waitForFunction(path=>location.hash==='#'+path,url);};
const nav=page.getByRole('navigation',{name:'Client journey'});
const stage=name=>link(name,nav).click();
const details=async(name,loc=page)=>{
  const summary=loc.locator('summary').filter({hasText:name}).first();
  if(!await summary.evaluate(element=>element.parentElement.open))await summary.click();
};
async function group(name,fn) {
  try {await fn();console.log('PASS '+name);}
  catch(error){failures.push(name);console.error('FAIL '+name+' '+error.stack);await screenshot('fail-'+failures.length).catch(()=>{});}
}
async function workspace(name) {
  await route('clients');
  await page.locator('.workspace-switch').click();
  await button(name).click();
  await visible(name+' workspace');
}
async function request(kind,question) {
  await button('Get assistance').click();
  await field('Type of assistance',dialog()).selectOption(kind);
  await field('What would you like help with?',dialog()).fill(question);
  assert.ok((await field('Context to include',dialog()).inputValue()).length>30);
  await button('Save simulated request',dialog()).click();
  await visible('Assistance request saved locally');
}
async function assessment(note) {
  await details('Review permissions and technical feasibility');
  await field('Feasibility notes').fill(note);
  await field('Feasibility, required permissions and implementation responsibilities are confirmed for this scope').check();
  await button('Save technical assessment').click();
  await visible('Feasibility reviewed');
}
async function closeAgreement() {
  await stage('Close');
  await link('Client decision').click();
  await field('Approved').check();
  await button('Save feedback').click();
  await button('Review contract').click();
}
async function accept(price) {
  await heading('Service agreement');
  if(await button('Generate contract').isVisible())await button('Generate contract').click();
  if(await button('Generate updated contract').isVisible())await button('Generate updated contract').click();
  await visible(price,page.locator('.agreement'));
  await button('Record contract acceptance').click();
  await field('I confirm that the client accepted this agreement.',dialog()).check();
  await button('Record acceptance',dialog()).click();
  await button('Open Build').click();
  await heading('Build the approved solution');
}
async function configure(value,custom=false) {
  await button('Provision demo account').click();
  await field(custom?'Release profile':'Approved source and configuration').fill(value);
  await button('Apply configuration').click();
  await visible('Configuration applied');
}
async function checklist() {
  for(const item of await page.locator('.checklist').getByRole('checkbox').all())await item.check();
  await button('Continue to launch').click();
  await heading('Release checks');
}
async function confirmations() {
  for(const label of ['Required credentials and least-privilege access confirmed','Client organization, ownership and billing confirmed','Client approved production readiness'])await field(label).check();
}
async function verifyLive() {
  await visible('Awaiting verification');
  assert.equal(await page.getByText('Live',{exact:true}).count(),0);
  await button('Verify release and go live').click();
  await visible('Simulated or manually recorded snapshot');
}

try {
  await group('A · discovery, library, architecture and walkthrough',async()=>{
    await route('clients');
    await button('Discover what I can sell').waitFor();
    await button('I already have a client requirement').waitFor();
    await screenshot('home');
    await link('Library').click();
    await heading('Library');
    await page.locator('.asset-card').filter({hasText:'Guided product discovery'}).getByRole('button',{name:'View related assets'}).click();
    await page.locator('.asset-card').filter({hasText:'Commerce Catalogue MCP'}).getByRole('button',{name:'Details'}).click();
    await visible('Read-only product credentials from the merchant',dialog());
    await button('Close dialog',dialog()).click();
    await route('clients');
    await button('Discover what I can sell').click();
    await field('Existing client',dialog()).selectOption({label:'Alder & Beam'});
    await button('Continue to client context',dialog()).click();
    await heading('Alder & Beam');
    await button('Find opportunities').click();
    await heading('Guided product discovery');
    await visible('Seeded website observation');
    await visible('Does the current search already handle these journeys well?');
    await button('Show 2 alternatives').click();
    await visible('Alternative');
    await button('Show recommended opportunity').click();
    await button('Prepare this solution').click();
    await heading('Guided product discovery');
    await details('Architecture, assets and implementation');
    await visible('Commerce Catalogue MCP',page.locator('figure.architecture'));
    await visible('Product Comparison Widget',page.locator('figure.architecture'));
    await screenshot('solution');
    await button('Play walkthrough').click();
    await button('Play',dialog()).click();
    await visible('How the solution would work',dialog());
    await visible('Filter approved product attributes',dialog());
    await button('Close dialog',dialog()).click();
  });

  await group('A · pricing, client privacy, objection, phased proposal',async()=>{
    await button('Review business value and price').click();
    await heading('Proposal economics');
    await visible('$1,500',page.locator('.commercial-metrics'));
    await visible('$2,500',page.locator('.commercial-metrics'));
    await visible('62.5%',page.locator('.commercial-metrics'));
    await field('Selling price ($)').fill('1000');
    await visible('−50%'.replace('−','-'));
    await visible('Break-even is $1,500');
    await visible('40% target requires $2,500');
    await field('Selling price ($)').fill('0');
    await visible('Unavailable at a $0 price');
    assert.doesNotMatch(await page.locator('.commercial-metrics').innerText(),/Infinity|NaN/);
    await field('Selling price ($)').fill('-1');
    await visible('Enter valid non-negative');
    assert.equal(await button('Save assumptions').isDisabled(),true);
    await field('Selling price ($)').fill('4000');
    await field('Other direct implementation costs ($)').fill('280');
    await visible('$1,600',page.locator('.commercial-metrics'));
    await field('Other direct implementation costs ($)').fill('180');
    await details('Presales and maintenance economics');
    await field('Monthly maintenance fee ($)').fill('120');
    await field('Monthly maintenance delivery cost ($)').fill('70');
    await visible('Monthly maintenance contribution $50');
    await visible('Contribution after presales $2,185');
    await visible('Payback requires a documented positive monetary benefit');
    await field('Evidence and conversion to money').fill('Pilot measures incremental contribution from confirmed orders.');
    await visible('Scenario payback');
    await screenshot('economics');
    await button('Save and continue').click();
    await field('Further discussion').check();
    await field('Client concern').selectOption('Price');
    await field('Discussion notes').fill('Budget is limited. Start with the catalogue and defer the comparison widget.');
    await button('Save feedback').click();
    await button('Review scope and pricing').click();
    await button('Compare a smaller phase').click();
    await field('Revised phase scope').fill('Guide shoppers to catalogue listings. Defer a branded comparison interface.');
    await field('Keep Product Comparison Widget').uncheck();
    await field('Phase hours').fill('16');
    await field('Phase price ($)').fill('2500');
    await button('Apply revised scope and price').click();
    await visible('Defer a branded comparison interface.',page.locator('.form-grid:visible').first());
    await details('Architecture, assets and implementation');
    assert.equal(await page.locator('figure').getByText('Product Comparison Widget').count(),0);
    await button('Client preview').click();
    await visible('$2,500',dialog());
    assert.doesNotMatch(await dialog().innerText(),/gross margin|loaded hourly|direct delivery|presales/i);
    const download=page.waitForEvent('download');
    await button('Download text',dialog()).click();
    const file=await download;
    const content=await readFile(await file.path(),'utf8');
    assert.match(content,/Project fee \$2,500/);
    assert.doesNotMatch(content,/gross margin|presales/i);
    await page.emulateMedia({media:'print'});
    assert.equal(await page.locator('.client-preview .print-only').isVisible(),true);
    assert.equal((await page.pdf()).subarray(0,4).toString(),'%PDF');
    await page.emulateMedia({media:'screen'});
    await button('Close dialog',dialog()).click();
    await stage('Close');
    await visible('Previous quote · $4,000');
  });

  await group('A · feasibility, contract, build, launch and expansion',async()=>{
    await closeAgreement();
    await visible('Confirm feasibility, access and dependencies');
    await button('Review technical assessment').click();
    await assessment('Merchant owner approved read-only catalogue fields and agreed a phased pilot.');
    await stage('Close');
    await accept('$2,500');
    await configure('Merchant-approved catalogue fields');
    await checklist();
    assert.equal(await button('Deploy to demo Cloud').isDisabled(),true);
    await confirmations();
    await button('Run tests').click();
    await visible('Functional and access-control checks passed');
    await button('Deploy to demo Cloud').click();
    await verifyLive();
    await visible('22 order-status inquiries');
    await button('Prepare follow-on proposal').click();
    await heading('Authorized order status');
    await stage('Maintain & Upsell');
    await heading('Guided product discovery');
    await visible('already has an active proposal');
    await link('Open application preview').click();
    await heading('Released scope');
  });

  await group('B · reactive entry, consultation, remediation and deployment retry',async()=>{
    await workspace('Bridgepoint Software');
    await button('I already have a client requirement').click();
    await field('Existing client',dialog()).selectOption({label:'Acme Logistics'});
    await button('Continue to client context',dialog()).click();
    await button('Analyze requirements').click();
    await heading('Shipment Tracking Assistant');
    await details('Extracted brief');
    await visible('Intended users');
    await button('Prepare this solution').click();
    await details('Architecture, assets and implementation');
    await visible('Carrier Tracking MCP',page.locator('figure'));
    await visible('Dispatch Exceptions MCP',page.locator('figure'));
    await request('Developer consultation','Validate the carrier and dispatch permissions.');
    await assessment('Carrier and dispatch scopes confirmed for the authorized shipper.');
    await button('Review business value and price').click();
    await visible('$1,500',page.locator('.commercial-metrics'));
    await field('Selling price ($)').fill('4500');
    await button('Save and continue').click();
    await closeAgreement();
    await accept('$4,500');
    await configure('Carrier and exception sources');
    assert.equal(await button('Continue to launch').isDisabled(),true);
    await checklist();
    await button('Run tests').click();
    await visible('Access check failed');
    assert.equal(await button('Run tests again').isDisabled(),true);
    await confirmations();
    await field('Remediation performed').fill('Owner restored read-only carrier credentials.');
    await button('Record remediation').click();
    await field('Simulate functional test failure').check();
    await button('Run tests again').click();
    await visible('Functional check failed');
    await field('Remediation performed').fill('Corrected shipment mapping and checked known record.');
    await button('Record remediation').click();
    await button('Run tests again').click();
    await visible('Functional and access-control checks passed');
    await details('Guided NitroCloud handoff');
    await visible('Connect the approved repository or upload its ZIP');
    await field('Simulate a deployment failure').check();
    await button('Deploy to demo Cloud').click();
    await page.reload();
    await visible('simulated upload failed');
    await button('Retry deployment').click();
    await visible('Awaiting verification');
    await field('Simulate release verification failure').check();
    await button('Verify release and go live').click();
    await visible('The simulated endpoint is not ready');
    await verifyLive();
  });

  await group('C · assistance, custom scope, agreement review, files and launch',async()=>{
    await workspace('Clearfield Advisory');
    await route('client/nova/requirements');
    await button('Analyze requirements').click();
    await button('Define a custom solution').click();
    await heading('Launch Readiness Workspace');
    await visible('Technical assessment required');
    await request('Developer consultation','Assess the approval workflow and role permissions.');
    await request('Implementation assistance','Help build the approval stages and launch the project.');
    await field('Project scope').fill('Confirm customer-tier release gates and track runbook approval.');
    await button('Generate solution preview').click();
    await assessment('Simulated assessment confirmed role owners and release data. Use delivery assistance for implementation.');
    await button('Review business value and price').click();
    await field('Estimated implementation hours').fill('68');
    await field('Selling price ($)').fill('10000');
    await button('Save and continue').click();
    await closeAgreement();
    await accept('$10,000');
    await configure('Read-only release access and approved rollout',true);
    await field('Upload project documentation').setInputFiles('demo/nova-release-runbook.md');
    await visible('nova-release-runbook.md');
    await field('GitHub repository URL').fill('http://wrong.example/repo');
    await button('Link repository').click();
    await visible('Enter an HTTPS github.com');
    await field('GitHub repository URL').fill('https://github.com/example/nova-release');
    await button('Link repository').click();
    await checklist();
    await confirmations();
    await button('Run tests').click();
    await visible('Functional and access-control checks passed');
    await button('Deploy to demo Cloud').click();
    await verifyLive();
    await stage('Prepare');
    await link('Economics').click();
    await field('Selling price ($)').fill('10500');
    await button('Save assumptions').click();
    await stage('Build');
    await visible('Implementation unlocks after agreement acceptance');
    await stage('Maintain & Upsell');
    await heading('Launch Readiness Workspace');
    await visible('Simulated or manually recorded snapshot');
  });

  await group('D · degraded release, cost, troubleshoot, assistance and follow-on',async()=>{
    await workspace('Northstar Studio');
    await route('client/harbor/maintain');
    await heading('Catalogue discovery guide');
    await visible('Degraded');
    await visible('above the monthly budget');
    await button('Run maintenance tests').click();
    await visible('Simulated connection check failed');
    await request('Developer consultation','Investigate inventory authorization and usage.');
    assert.equal(await button('Prepare follow-on proposal').isDisabled(),true);
    await field('Troubleshooting action').fill('Restored merchant-approved product scope.');
    await button('Run maintenance tests').click();
    await visible('Simulated catalogue and access checks passed');
    await button('Mark issue resolved').click();
    await visible('Healthy');
    await screenshot('maintain');
    await button('Prepare follow-on proposal').click();
    await heading('Authorized order status');
    await page.reload();
    await heading('Authorized order status');
    await stage('Maintain & Upsell');
    await heading('Catalogue discovery guide');
  });

  await group('One-click demonstration and rejected proposal recovery',async()=>{
    await workspace('Northstar Studio');
    await route('client/lumen/requirements');
    await button('Find opportunities').click();
    await heading('Website Customer Support Assistant');
    await button('Prepare this solution').click();
    await visible('One-click simulation');
    await assessment('The clinic approved the existing FAQ knowledge source and client ownership.');
    await stage('Close');
    await field('Rejected').check();
    await field('Rejection reason').fill('Client requested a pause until the FAQ refresh.');
    await button('Save feedback').click();
    await visible('Closed');
    await stage('Build');
    await visible('Implementation unlocks after agreement acceptance');
    await closeAgreement();
    await accept('$2,400');
    await configure('Approved FAQ and reception handoff');
    await checklist();
    await confirmations();
    await button('Run tests').click();
    await visible('Functional and access-control checks passed');
    await button('Deploy to demo Cloud').click();
    await verifyLive();
  });

  await group('Essential safeguards · fallback, admin, preferences and reset',async()=>{
    await route('clients');
    await button('Agency preferences').click();
    await field('Target gross margin (%)',dialog()).fill('45');
    await button('Save preferences',dialog()).click();
    await visible('Agency preferences saved');
    await button('Discover what I can sell').click();
    await field('Client website',dialog()).fill('wrong');
    await button('Continue to client context',dialog()).click();
    await visible('Enter a full HTTP or HTTPS website URL',dialog());
    await field('Client website',dialog()).fill('https://cedar.example');
    await button('Continue to client context',dialog()).click();
    await visible('Live website retrieval is unavailable');
    await button('Find opportunities').click();
    await visible('There is no reliable match');
    await button('Defer opportunity').click();
    await visible('Discovery deferred. The client context remains available.');
    await button('Revise inputs').click();
    await field('Business description or pasted website content').fill('CRM workflow for an already-served business');
    await field('The current software already meets this need').check();
    const upload=field('Upload requirement document');
    await upload.setInputFiles({name:'empty.txt',mimeType:'text/plain',buffer:Buffer.alloc(0)});
    await visible('This file is empty');
    await upload.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from([0xff,0xfe,0x00])});
    await visible('could not be read as UTF-8');
    await upload.setInputFiles({name:'inventory.txt',mimeType:'text/plain',buffer:Buffer.from('Warehouse staff check SKU stock availability.')});
    await visible('Text extracted locally');
    await upload.setInputFiles({name:'brief.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-sample')});
    await visible('Attached only');
    await button('Find opportunities').click();
    await visible('existing software meets the need');
    assert.equal(await button('Prepare this solution').count(),0);
    const clientRoute=await page.evaluate(()=>location.hash.slice(1));
    await button('Admin portal').click();
    await link('MCP templates').click();
    await button('Edit Stock Lookup MCP').click();
    await field('Show in agency library',dialog()).uncheck();
    await button('Save template',dialog()).click();
    await visible('Template saved');
    await route(clientRoute);
    await button('Revise inputs').click();
    await field('The current software already meets this need').uncheck();
    await field('Business description or pasted website content').fill('Warehouse and inventory staff check stock by SKU.');
    await button('Find opportunities').click();
    await heading('Inventory Lookup Assistant');
    await visible('No active MCP template matches');
    await button('Define a custom solution').waitFor();
    await button('Admin portal').click();
    await button('Create agency').click();
    await field('Agency name',dialog()).fill('Signal Workshop');
    await field('Owner name',dialog()).fill('Jamie Wood');
    await field('Owner email',dialog()).fill('jamie@signal.example');
    await button('Create agency',dialog()).click();
    await heading('Onboarding email preview',dialog());
    const invite=await field('Local invitation link',dialog()).inputValue();
    await button('Close dialog',dialog()).click();
    await page.goto(invite);
    await button('Sign in to demo workspace').click();
    await visible('Signal Workshop workspace');
    await route('client/alder/solution');
    await heading('Client unavailable');
    await link('Team').click();
    await button('Add member').click();
    await field('Name',dialog()).fill('Taylor Reed');
    await field('Email',dialog()).fill('taylor@signal.example');
    await button('Save member',dialog()).click();
    await visible('Taylor Reed');
    await button('Reset demo data').click();
    await button('Reset demo data',dialog()).click();
    await visible('Northstar Studio workspace');
    for (const width of [1440,1024,390]) {
      await page.setViewportSize({width,height:820});
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1));
    }
    await screenshot('mobile');
  });
} finally {
  console.log('Screenshots:',screenshots);
  console.log('Browser runtime exceptions:',JSON.stringify(errors));
  console.log('Failed groups:',failures.join(', ')||'none');
  await browser.close();
  if(failures.length||errors.length)process.exitCode=1;
}
