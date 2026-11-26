import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { chromium } from 'playwright-core';

const root=new URL('/',process.env.BASE_URL||'http://127.0.0.1:5173/').href;
const screens=process.env.SCREENSHOT_DIR?resolve(process.env.SCREENSHOT_DIR):await mkdtemp(join(tmpdir(),'nitrostack-experience-'));
await mkdir(screens,{recursive:true});
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='darwin'?'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome':process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':'/usr/bin/google-chrome')});
let context,page;
const failures=[],errors=[];
async function fresh() {
  await context?.close();
  context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
  await context.grantPermissions(['clipboard-read','clipboard-write']);
  page=await context.newPage();
  page.setDefaultTimeout(8000);
  page.on('pageerror',error=>errors.push(error.message));
}
await fresh();
const b=(name,loc=page)=>loc.getByRole('button',{name,exact:true});
const link=(name,loc=page)=>loc.getByRole('link',{name,exact:true});
const f=(name,loc=page)=>loc.getByLabel(name,{exact:true});
const d=()=>page.getByRole('dialog');
const h=(name,loc=page)=>loc.getByRole('heading',{name,exact:true}).first().waitFor();
const v=(text,loc=page)=>loc.getByText(text).first().waitFor();
async function shot(name) {
  const viewport=page.viewportSize();
  const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
  const capture=label=>page.screenshot({path:join(screens,label+'.png'),animations:'disabled'});
  await settle();
  await capture(name);
  if(name.startsWith('failure-'))return;
  for(const width of new Set([viewport.width,Math.min(viewport.width,1024)])){
    await page.setViewportSize({...viewport,width});
    await settle();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`${name} overflows at ${width}px`);
    if(name==='12-client-presentation'&&width===1024)await capture('12b-client-presentation-laptop');
  }
  await page.setViewportSize(viewport);
  await settle();
}
const go=path=>page.goto(root+'#'+path);
const start=async pattern=>{await page.goto(root);await h('Choose a demo scenario');await b(pattern).click();};
const stage=name=>link(name,page.getByRole('navigation',{name:'Client journey'})).click();
async function details(name,loc=page) {
  const summary=loc.locator('summary').filter({hasText:name}).first();
  if(!await summary.evaluate(element=>element.parentElement.open))await summary.click();
}
async function attempt(ids,fn) {
  try{await fn();console.log('PASS '+ids);}
  catch(error){failures.push(ids);console.error('FAIL '+ids+' '+error.stack);await shot('failure-'+failures.length).catch(()=>{});}
}
async function agency(name) {
  await page.locator('.workspace-switch').click();
  await b(name).click();
  await h('Clients');
}
async function begin(path,client) {
  await b('Add client').click();
  await b(path==='known'?/^I have a client requirement/:/^Find something to sell/,d()).click();
  await f('Existing client (optional)').selectOption({label:client});
  await b(path==='known'?'Prepare solution':'Find opportunities',d()).click();
  await h(client);
}
async function prepareDiscovery(name) {
  await h(name);
  await b('Explore this solution').click();
  await h('Check if it’s a good fit');
  await b('Prepare solution').click();
  await b('Present to client').waitFor();
}
async function help(kind,question,stageName) {
  await b('Get assistance').click();await b(new RegExp('^'+kind),d()).click();await h(kind,d());
  await f('What would you like help with?',d()).fill(question);
  const prefill=await f('Context to include',d()).inputValue();
  assert.ok(prefill.includes('Stage:')&&prefill.length>40);
  await b('Save simulated request',d()).click();await h('Request saved',d());
  await v('Availability and fees are unconfirmed',d());await b('Return to '+stageName,d()).click();
}
async function feasibility(note) {
  await details('Review permissions and technical feasibility');
  await f('Feasibility notes').fill(note);
  await f('Feasibility, required permissions and implementation responsibilities are confirmed for this scope').check();
  await b('Save technical assessment').click();await v('Feasibility reviewed');
}
async function approve() {
  await stage('Close');
  await link('Client decision').click();
  if(await b('Record another decision').isVisible())await b('Record another decision').click();
  await f('Approved').check();await b('Review agreement').click();
  await h('Service agreement');
}
async function contract(price) {
  if(await b('Generate contract').isVisible())await b('Generate contract').click();
  if(await b('Generate updated contract').isVisible())await b('Generate updated contract').click();
  await v(price,page.locator('.agreement').first());
  await b('Record contract acceptance').click();
  await f('I confirm that the client accepted this agreement.',d()).check();
  await b('Record acceptance',d()).click();
  await b('Open Build').click();await h('Build the approved solution');
}
async function configure(label,value) {
  await b('Provision demo account').click();await f(label).fill(value);await b('Apply configuration').click();
  await v('Configuration applied');
}
async function implementation() {
  for(const item of await page.locator('.checklist').getByRole('checkbox').all())await item.check();
  await b('Open release checks').click();await h('Test and launch');
}
async function confirmations() {
  for(const label of ['Required credentials and least-privilege access confirmed','Client organization, ownership and billing confirmed','Client approved production readiness'])await f(label).check();
}
async function deploy() {
  await confirmations();await b('Run tests').click();await v('Functional and access-control checks passed');
  await b('Deploy to demo Cloud').click();await v('Awaiting verification');
  assert.equal(await page.getByText('Live',{exact:true}).count(),0);
  await b('Verify release and go live').click();await v('Simulated or manually recorded snapshot');
}

try{
  await attempt('T01 T02 T03 T04 T05 T06 T37 T40 · launcher and identity',async()=>{
    await start(/^New agency/);await h('Create your account');await shot('02-signup');
    await b('Fill demo data').click();assert.equal(await f('Full name').inputValue(),'Jules Hart');
    await b('Create account').click();await h('Set up your agency');await shot('03-organization-setup');
    await b('Fill demo data').click();await b('Create workspace').dblclick();await h('Clients');await b('Add your first client').waitFor();await shot('04-empty-workspace');
    assert.equal(await page.locator('.client-table').count(),0);
    await b('Account menu').click();await b('Sign out').click();await h('Sign in');
    await f('Work email').fill('jules@fieldline.example');await b('Sign in').click();await h('Clients');
    await b('Add your first client').click();await b(/^Find something to sell/,d()).click();await b('Fill demo data',d()).click();await shot('06-client-entry');
    assert.equal(await f('Client website',d()).inputValue(),'https://bloomandco.example');
    await b('Find opportunities',d()).dblclick();await h('Opportunity discovery');
    await start(/^Empty workspace/);await b('Add your first client').waitFor();
    await b('Fill demo data').click();await v('Bloom & Co.');
    await b('Reset current scenario').click();await b('Keep changes',d()).click();await v('Bloom & Co.');
    await b('Reset current scenario').click();await b('Reset scenario',d()).click();await b('Add your first client').waitFor();
    await go('new-agency/clients');await v('Bloom & Co.');assert.equal(await page.locator('.client-table tbody tr').count(),1);
    await start(/^New agency/);await b('Fill demo data').click();await b('Create account').click();await h('Set up your agency');
    await page.goto(root);await b('Reset New agency').click();await b('Reset scenario',d()).click();
    await go('new-agency/setup');await h('Sign in');
    await start(/^Live client/);await h('Harbor Home');await h('Customer support assistant');
    await page.goto(root);await h('Choose a demo scenario');await shot('01-launcher');
  });
  await attempt('T07 T08 T10 T11 T12 T13 T14 T15 T35 · discovery and catalogue',async()=>{
    await start(/^Existing agency/);await h('Clients');await shot('05-existing-clients');
    await b(/^Bloom & Co\./).click();await h('What does your client do?');await page.goBack();await h('Clients');
    await begin('discover','Bloom & Co.');await h('Guided product discovery');await shot('07-discovery-results');
    await details('Context used for this recommendation');await v('Seeded website observation');
    await b('Explore this solution').click();await h('Check if it’s a good fit');await shot('07b-validation');
    await f('Do shoppers frequently need help choosing products?').selectOption('Yes');
    await b('Prepare solution').click();await v('Fit assumptions remain exploratory');
    await v('Marlow loveseat');await shot('10-solution-preparation');
    await details('Architecture, assets and implementation');await v('Commerce Catalogue MCP',page.locator('figure'));await v('Product Comparison Widget',page.locator('figure'));
    await b('Play walkthrough').click();await b('Play',d()).click();await v('How the solution would work',d());await v('compact sofa under $800',d());await b('Close dialog',d()).click();
    await link('Templates').click();await h('Templates');await shot('08-templates');
    for(const category of ['Conversational Assistants','Workflow Automation','Interactive AI Applications','AI Enablement and MCP Integrations']){
      await b(category).click();assert.ok(await page.locator('.offer-card').count()>0);
    }
    await b('All').click();await f('Find something to sell').fill('Shopify');await b(/^Shopify Shopping Assistant/).click();
    await h('Shopify Shopping Assistant');await shot('09-template-detail');
    await details('What’s needed to build it');await details('Commerce Catalogue MCP');await v('Read-only product credentials from the merchant');
    const templateURL=page.url();await b('Use this template').click();await f('Company name').fill('Cornerstone Furnishings');await b('Open preparation',d()).click();
    await h('Cornerstone Furnishings');await h('Shopify Shopping Assistant');
    await page.goBack();await h('Shopify Shopping Assistant');assert.equal(page.url(),templateURL);
    await page.goForward();await h('Cornerstone Furnishings');
  });
  await attempt('T16 T17 T18 T19 T20 T21 T22 T23 T24 T25 T26 · sell and close',async()=>{
    await go('existing-agency/client/alder/solution');await b('Review pricing').click();await h('Pricing and profit');await shot('11-pricing');
    assert.equal(await f('Selling price ($)').count(),0);
    await v('Verify the baseline before quoting a financial outcome');
    await v('$1,500',page.locator('.commercial-metrics'));await v('$2,500',page.locator('.commercial-metrics'));await v('62.5%',page.locator('.commercial-metrics'));
    await b('Edit assumptions').click();await f('Selling price ($)').fill('1000');await v('Break-even is $1,500');await v('-50%');
    await page.goBack();await b('Review pricing').click();assert.equal(await f('Selling price ($)').inputValue(),'1000');
    await f('Selling price ($)').fill('0');await v('Unavailable at a $0 price');assert.doesNotMatch(await page.locator('.commercial-metrics').innerText(),/Infinity|NaN/);
    await f('Selling price ($)').fill('-1');await v('Enter valid non-negative');assert.equal(await b('Save assumptions').isDisabled(),true);
    await f('Selling price ($)').fill('4000');await f('Target gross margin (%)').fill('100');assert.equal(await b('Save assumptions').isDisabled(),true);
    await f('Target gross margin (%)').fill('40');await v('Target price $2,500');
    await f('Other direct implementation costs ($)').fill('280');await v('$1,600',page.locator('.commercial-metrics'));await f('Other direct implementation costs ($)').fill('180');
    await details('Presales and maintenance economics');await f('Presales hours').fill('0');await f('Other presales expenses ($)').fill('300');await f('Assumed win rate (%)').fill('25');await v('Expected contribution per pursuit $325');
    await f('Monthly maintenance fee ($)').fill('120');await f('Monthly maintenance delivery cost ($)').fill('70');await v('Monthly maintenance contribution $50');
    await b('Save assumptions').click();await b('Back to solution').click();
    await b('Present to client').click();await shot('12-client-presentation');
    assert.doesNotMatch(await d().innerText(),/gross margin|delivery cost|win rate|presales/i);
    assert.equal(await d().evaluate(node=>getComputedStyle(node,'::backdrop').backgroundColor),'rgb(242, 240, 247)');
    const download=page.waitForEvent('download');await b('Download text',d()).click();
    assert.doesNotMatch(await readFile(await (await download).path(),'utf8'),/gross margin|delivery cost|presales/i);
    await page.emulateMedia({media:'print'});assert.equal((await page.pdf()).subarray(0,4).toString(),'%PDF');await page.emulateMedia({media:'screen'});
    await b('Record client decision',d()).click();await h('What did your client say?');assert.equal(await f('Approved').isChecked(),false);
    assert.equal(await f('What’s holding them back?').count(),0);
    await f('Needs further discussion').check();await f('What’s holding them back?').selectOption('Price');await v('Compare a smaller first phase');await shot('13-negotiation');
    await b('Save concern').click();await b('Review pricing and scope').click();await b('Edit assumptions').click();await b('Compare a smaller phase').click();
    await f('Revised phase scope').fill('Show one catalogue result and link to the store. Defer the comparison widget.');await f('Keep Product Comparison Widget').uncheck();await f('Phase hours').fill('16');await f('Phase price ($)').fill('2500');
    await b('Apply revised scope and price').click();await v('First phase shows a matching listing');
    await help('Talk to a developer','Confirm merchant permissions before terms.','Prepare');
    await help('Get implementation help','Help configure the catalogue.','Prepare');
    await stage('Build');await v('Implementation unlocks after agreement acceptance');
    await stage('Prepare');await feasibility('Merchant confirmed approved read-only product access for the pilot.');
    await approve();await b('Generate contract').click();await v('Northstar Digital',page.locator('.agreement'));await v('Bloom & Co.',page.locator('.agreement'));await v('$2,500',page.locator('.agreement'));await v('Defer the comparison widget.',page.locator('.agreement'));await shot('14-agreement');
    await contract('$2,500');await shot('15-build');
    await b('Approved architecture').click();await v('Commerce Catalogue MCP',d());assert.equal(await d().getByText('Product Comparison Widget').count(),0);await b('Close dialog',d()).click();
    await stage('Prepare');await b('Review pricing').click();await b('Edit assumptions').click();await f('Selling price ($)').fill('2700');await b('Save assumptions').click();
    await stage('Build');await v('Implementation unlocks after agreement acceptance');
    await stage('Close');await details('Previously accepted agreements');await details('Read accepted version');await v('$2,500',page.locator('.agreement').last());
    await contract('$2,700');
    await configure('Approved source and configuration','Merchant-owned catalogue and staging records');
    await implementation();await deploy();
    await v('22 order-status enquiries');await b('Explore extension').click();await h('Authorized order status');
    await stage('Maintain & Upsell');await h('Guided product discovery');await v('already been explored');
    await stage('Close');await details('Previously accepted agreements');await v('Guided product discovery');
  });
  await attempt('T09 T28 T30 T31 T32 T36 · logistics and release recovery',async()=>{
    await fresh();await start(/^Existing agency/);await agency('Atlas Systems');await begin('known','Swiftline Logistics');
    assert.match(page.url(),/solution$/);await h('Shipment Tracking Assistant');
    await v('Where is shipment SW-1048?');
    await details('Architecture, assets and implementation');await v('Carrier Tracking MCP',page.locator('figure'));await v('Dispatch Exceptions MCP',page.locator('figure'));
    await help('Talk to a developer','Review the carrier and dispatch scopes.','Prepare');
    await feasibility('Carrier and dispatch read access approved for authorized shippers.');
    await approve();await contract('$4,000');await configure('Approved source and configuration','Carrier and dispatch staging sources');
    assert.equal(await b('Open release checks').count(),0);
    await implementation();await shot('16-test-and-deploy');
    await b('Run tests').click();await v('Running simulated tests…');await stage('Build');await stage('Launch');
    assert.equal(await page.getByText('Access check failed').count(),0);
    await b('Run tests').click();await v('Access check failed');await confirmations();
    await f('Remediation performed').fill('Owner approved the read-only carrier credential.');await b('Record remediation').click();
    await details('Simulation controls');await f('Simulate functional test failure').check();await b('Run tests again').click();await v('Functional check failed');
    await f('Remediation performed').fill('Corrected ETA mapping and confirmed a known shipment.');await b('Record remediation').click();
    await b('Run tests again').click();await v('Functional and access-control checks passed');
    await details('Simulation controls');await f('Simulate a deployment failure').check();await b('Deploy to demo Cloud').click();
    await page.reload();await v('The simulated upload failed');await b('Retry deployment').click();await v('Awaiting verification');
    await details('Simulation controls');await f('Simulate release verification failure').check();await b('Verify release and go live').click();await v('The simulated endpoint is not ready');
    await b('Verify release and go live').click();await h('Shipment Tracking Assistant');await v('Simulated or manually recorded snapshot');
    await details('Configuration and responsibilities');await v('Carrier and dispatch staging sources');
  });
  await attempt('T29 · custom professional services delivery',async()=>{
    await fresh();await start(/^Existing agency/);await agency('Meridian Advisory');await begin('known','Cedar & Finch');
    await h('Document intake and review');await v('Technical assessment required');
    await v('Review needed · Engagement date missing');
    await help('Talk to a developer','Can the private case interface be verified?','Prepare');
    await help('Get implementation help','Build the intake and exception queue.','Prepare');
    await b('Edit solution').click();await f('Project scope').fill('Extract fields from approved PDFs; flag exceptions; use a reviewed export until case access is approved.');await b('Save solution').click();
    await feasibility('Delivery owner confirmed a reviewed export and deferred private integration.');
    await b('Review pricing').click();await b('Edit assumptions').click();await f('Selling price ($)').fill('9800');await b('Save assumptions').click();
    await approve();await contract('$9,800');
    await configure('Release profile','Review-only first phase');
    await f('Upload project documentation').setInputFiles('demo/cedar-intake-checklist.md');await v('cedar-intake-checklist.md');
    await f('GitHub repository URL').fill('http://invalid.example/repo');await b('Link repository').click();await v('Enter an HTTPS github.com');
    await f('GitHub repository URL').fill('https://github.com/example/cedar-intake');await b('Link repository').click();
    await implementation();await deploy();
  });
  await attempt('T27 · one-click simulation and declined proposal',async()=>{
    await fresh();await start(/^Existing agency/);await begin('discover','Lumen Dental');await prepareDiscovery('Website Customer Support Assistant');
    await v('One-click simulation');await stage('Close');await f('Not proceeding').check();await b('Close proposal').click();await h('Proposal closed');
    await stage('Build');await v('Implementation unlocks after agreement acceptance');
    await stage('Prepare');await feasibility('The clinic approved the FAQ source and ownership.');
    await approve();await contract('$2,400');await configure('Approved source and configuration','Approved FAQ and human escalation');
    await implementation();await deploy();
  });
  await attempt('T33 T34 · restore live service and preserve releases',async()=>{
    await fresh();await start(/^Live client/);await v('Degraded');assert.equal(await b('Explore extension').count(),0);await v('$37 above the monthly budget');
    await b('Run maintenance tests').click();await v('Simulated access check failed');
    await f('Troubleshooting action').fill('Unrelated note');await b('Run maintenance tests').click();await v('Simulated access check failed');assert.equal(await b('Mark issue resolved').isDisabled(),true);
    await help('Talk to a developer','Recover approved product read access.','Maintain & Upsell');
    await f('Troubleshooting action').fill('Restored merchant-approved read access and checked a known record.');
    await f('Client-approved access and configuration were checked for this remediation').check();await b('Run maintenance tests').click();await v('Simulated functional and access checks passed');
    await b('Mark issue resolved').click();await v('Healthy');
    await b('Update usage or report issue').click();await f('Unmet order-status inquiries').fill('0');await b('Save manual snapshot').click();
    assert.equal(await b('Explore extension').count(),0);
    await b('Update usage or report issue').click();await f('Unmet order-status inquiries').fill('64');await b('Save manual snapshot').click();
    await shot('17-maintenance');await b('Explore extension').click();await h('Authorized order status');
    await page.reload();await h('Authorized order status');await stage('Maintain & Upsell');await h('Customer support assistant');
    await link('Open application preview').click();await h('Released scope');await page.goBack();await h('Customer support assistant');
    assert.equal(await b('Explore extension').count(),0);
  });
  await attempt('T38 T39 · admin, scoped invitations, teams and catalogue',async()=>{
    await fresh();await start(/^Existing agency/);await h('Clients');await start('NitroStack Admin Portal');await h('Agencies');await b('Create agency').click();
    await f('Agency name').fill('  ');await f('Owner name').fill('Jamie Wood');await f('Owner email').fill('jamie@signal.example');await b('Create agency',d()).click();await v('Enter the agency and owner names.');
    await f('Agency name').fill('Signal Workshop');await b('Create agency',d()).click();await h('Signal Workshop');await shot('18-admin');
    await b('Add member').click();await f('Name',d()).fill('Taylor Reed');await f('Email',d()).fill('taylor@signal.example');await b('Save member',d()).click();await v('Taylor Reed');
    await b('Review invitation').click();const invite=await f('Local invitation link').inputValue();await b('Copy link',d()).click();await b('Copied',d()).waitFor();await b('Close dialog',d()).click();
    await link('MCP templates').click();await f('Offer name').fill('Shopping Pilot');await b('Save catalogue entry').click();await v('Catalogue entry saved');
    await link('Contract defaults').click();await f('Payment terms').fill('40% deposit, 60% on acceptance.');await b('Save defaults').click();
    await page.reload();await h('Default service agreement');assert.equal(await f('Payment terms').inputValue(),'40% deposit, 60% on acceptance.');
    await go('admin-demo/clients');await h('NitroStack Admin');await link('Back to agencies').click();await h('Agencies');
    await page.goto(invite);await h('Join Signal Workshop');await b('Accept invitation').click();await h('Clients');
    await link('Templates').click();await b(/^Shopping Pilot/).waitFor();
    await go('admin-demo/admin/agencies');await h('Admin access required');
    await go('admin-demo/client/alder/solution');await h('Client unavailable');
    await go('existing-agency/clients');await b(/^Bloom & Co\./).waitFor();assert.equal(await b(/^Shopping Pilot/).count(),0);
  });
  await attempt('Edge cases · inaccessible website, files, inadequate evidence and no-fit',async()=>{
    await fresh();await start(/^Empty workspace/);await b('Add your first client').click();await b(/^Find something to sell/,d()).click();
    await f('Client website').fill('invalid');await b('Find opportunities',d()).click();await v('Enter a full website URL');
    await f('Client website').fill('https://unreachable.example');await details('Client name and optional context',d());
    await f('Upload requirement document').setInputFiles({name:'source.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF')});await v('Attached only',d());
    await b('Find opportunities',d()).click();await v('What does this business sell');
    await b('Edit client context').click();await f('Business description or pasted website content').fill('Handmade ceramics sold at an annual market.');
    await b('Find opportunities').click();await v('There is no convincing match');assert.equal(await b('Explore this solution').count(),0);
    await b('Edit client context').click();await f('Business description or pasted website content').fill('Shopify furniture catalogue');
    await details('Optional notes, files and existing software');await f('Existing software already meets this need').check();
    await b('Find opportunities').click();await v('Existing software meets the reported need');assert.equal(await b('Explore this solution').count(),0);
    await b('Defer this exploration').click();await v('Exploration is deferred');await page.reload();await v('Exploration is deferred');
    await b('Edit client context').click();await details('Optional notes, files and existing software');await f('Existing software already meets this need').uncheck();await b('Find opportunities').click();await b('Explore this solution').click();
    await f('Do shoppers frequently need help choosing products?').selectOption('No');await b('Save and defer').click();await v('Exploration is deferred');
    await go('empty-workspace/client/absent/solution');await h('Client unavailable');
    await b('Back to clients').click();await b('Add client').click();await b(/^I have a client requirement/,d()).click();
    await f('Client requirement',d()).fill('Synchronize an unusual private PQZ relay with its unpublished interface.');
    await b('Prepare solution',d()).click();await h('Custom client solution');await v('Technical assessment required');
  });
  await attempt('AI enablement · CRM example and pilot measure',async()=>{
    await fresh();await start(/^Existing agency/);await link('Templates').click();
    await b('AI Enablement and MCP Integrations').click();await b(/^CRM MCP Integration/).click();
    await b('Use this template').click();await f('Company name').fill('Westbank Studio');await b('Open preparation',d()).click();
    await b('Play walkthrough').click();await b('Next scene',d()).click();await v('Renewal review due Friday',d());
    await b('Next scene',d()).click();await h('Measure CRM lookup time',d());
  });
  await attempt('Visual and keyboard · desktop, laptop and narrow layouts',async()=>{
    for(const width of [1440,1024,390]){
      await page.setViewportSize({width,height:820});await page.goto(root);await h('Choose a demo scenario');
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.keyboard.press('Tab');
      assert.notEqual(await page.evaluate(()=>document.activeElement.tagName),'BODY');
    }
    await shot('19-narrow-launcher');
  });
}finally{
  console.log('Screenshots:',screens);
  console.log('Browser runtime exceptions:',JSON.stringify(errors));
  console.log('Failed groups:',failures.join(', ')||'none');
  await browser.close();
  if(failures.length||errors.length)process.exitCode=1;
}
