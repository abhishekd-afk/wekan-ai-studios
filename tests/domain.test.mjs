import test from 'node:test';
import assert from 'node:assert/strict';
import { blankClient, initialStore, defaultCommercial } from '../.test-build/seed.js';
import { assess, conflictingRequirements, contractFingerprint, deploymentReady, discover, executionTasks, nextStage, migrateStore, reconcile, renderContract, solution, technicalKey, requirementsFingerprint, validRepo, validWebsite } from '../.test-build/domain.js';
import { economics, phasedScenario } from '../.test-build/economics.js';
import { invitationLink, provisionAccount } from '../.test-build/simulations.js';

test('seed restores isolated client records across the new journey starts', () => {
  const store = initialStore();
  assert.deepEqual(store.clients.map(client=>nextStage(client)), ['Requirements','Maintain','Opportunities','Requirements','Solution']);
  store.clients[0].company = 'Changed';
  assert.equal(initialStore().clients[0].company, 'Alder & Beam');
});

test('explicit tracking matches freight, and the dental profile can start without requirements', () => {
  const { clients: [alder,,acme,lumen], templates } = initialStore();
  assert.equal(discover(alder,templates)[0].sector,'product');
  const woo={...alder,industry:'WooCommerce furniture',description:'WooCommerce furniture storefront',websiteContext:undefined};
  assert.deepEqual(discover(woo,templates)[0].templates.map(item=>item.id),['woo-catalogue','widget']);
  assert.deepEqual(discover(acme, templates).map(item => item.sector), ['shipment']);
  assert.equal(discover(lumen, templates)[0].sector, 'support');
  const newClient = blankClient('new', acme.agencyId);
  newClient.industry = 'Consulting';
  assert.deepEqual(discover(newClient, templates), []);
  newClient.intake.path = 'known';
  newClient.intake.transcript = 'The client needs Shopify order status.';
  assert.equal(discover(newClient, templates)[0].sector, 'orders');
  newClient.intake.manual = 'Do not include shipment tracking.';
  assert.ok(!discover(newClient,templates).some(item=>item.sector==='shipment'));
  newClient.intake.transcript += ' Add shipment tracking.';
  assert.ok(conflictingRequirements(newClient).includes('shipment'));
});

test('composed templates expose underlying components and cross-asset work', () => {
  const { clients: [client], templates } = initialStore();
  client.selection.ids=['carrier','dispatch'];
  const plan = solution(client, templates);
  assert.deepEqual(plan.selected.map(item => item.id), ['dispatch', 'carrier'].sort((a,b)=>templates.findIndex(item=>item.id===a)-templates.findIndex(item=>item.id===b)));
  assert.equal(plan.route, 'Configurable');
  assert.ok(plan.setup.includes('Verify data handoffs between selected templates'));
  client.selection.ids = [];
  assert.equal(solution(client, templates).ready, false);
});

test('legacy data maps bundled applications to MCP selections and requires contract review', () => {
  const old = initialStore();
  delete old.version;
  old.templates.push({ ...old.templates[0], id:'shipment', kind:'solution', name:'Shipment Tracking Assistant', components:['carrier'] });
  const client = old.clients[0];
  client.selection.ids = ['shipment'];
  client.salesNotes = { Pitch:'Excluded document' };
  client.feedback.push({outcome:'approved', note:'', date:'2026-11-23'});
  client.contract = { text:'Previous agreement', fingerprint:'previous', accepted:'2026-11-23', signer:'Client' };
  client.execution.repo = 'https://github.com/acme/release';
  client.execution.status='live';
  client.execution.deployedAt='2026-11-24T10:00:00Z';
  const migrated = reconcile(migrateStore(old));
  assert.equal(migrated.version, 3);
  assert.ok(!migrated.templates.some(item => item.id === 'shipment'));
  assert.deepEqual(migrated.clients[0].selection.ids, ['carrier']);
  assert.ok(!('salesNotes' in migrated.clients[0]));
  assert.equal(migrated.clients[0].contract.accepted, '');
  assert.equal(migrated.clients[0].execution.repo, 'https://github.com/acme/release');
  assert.equal(migrated.clients[0].deployments[0].id,'legacy-alder');
});

test('requirements revision invalidates a prepared solution and accepted execution', () => {
  const store = initialStore();
  const {clients:[client], agencies:[agency], templates}=store;
  client.selection.ids=['catalogue'];
  client.selection.requirementsSnapshot=requirementsFingerprint(client);
  client.feedback.push({outcome:'approved',note:'',date:'2026-11-23'});
  client.contract = {text:'Agreement',fingerprint:contractFingerprint(client,agency,templates),accepted:'2026-11-23',signer:'Client'};
  client.intake.transcript += ' Include dispatch approval.';
  assert.equal(solution(client,templates).ready,false);
  assert.equal(nextStage(client),'Solution');
  assert.equal(deploymentReady(client,templates),false);
  assert.equal(reconcile(store).clients[0].contract.accepted,'');
});

test('commercial metrics cover updated prices, zero revenue and negative gross profit', () => {
  const commercial=defaultCommercial;
  assert.deepEqual(assess(commercial), { gross: 2500, margin: 62.5, hours: 24 });
  assert.equal(assess({ ...commercial, price: 5000 }).gross, 3500);
  assert.equal(assess({ ...commercial, price: 5000 }).margin, 70);
  assert.equal(assess({ ...commercial, price: 0 }).margin, null);
  assert.equal(assess({ ...commercial, price: 1000 }).margin, -50);
});

test('contracts use current scope and client-facing fees', () => {
  const { clients: [client], agencies: [agency], templates, defaults } = initialStore();
  client.commercial.price = 5000;
  client.selection.scope = 'Validate live carrier milestones.';
  defaults.terms = 'Changed term';
  const agreement = renderContract(client, agency, templates, defaults);
  for (const item of ['Alder & Beam','Northstar Studio','Changed term','Validate live carrier milestones.','$5,000']) {
    assert.ok(agreement.includes(item), item);
  }
  assert.doesNotMatch(agreement, /\{\{/);
  const original = contractFingerprint(client, agency, templates);
  client.commercial.price = 5550;
  assert.notEqual(contractFingerprint(client, agency, templates), original);
});

test('deployment requires approval, acceptance, configuration and route-specific checks', () => {
  const {clients: [,,acme,lumen,nova], templates} = initialStore();
  acme.selection.ids=['carrier','dispatch'];
  lumen.selection.ids = ['faq'];
  assert.equal(solution(lumen, templates).route, 'One-click');
  assert.equal(solution(nova, templates).route, 'Custom development');
  for (const client of [acme,lumen,nova]) {
    client.feedback.push({ outcome:'approved',note:'',date:'2026-11-23' });
    assert.equal(deploymentReady(client, templates), false);
    client.contract = { text:'', fingerprint:'', accepted:'2026-11-23', signer:'Client' };
    assert.equal(deploymentReady(client, templates), false);
    client.execution.account = provisionAccount(client.company);
    client.execution.config = 'Approved staging profile';
    if (client.id !== 'lumen') assert.equal(deploymentReady(client, templates), false);
    client.execution.checked = executionTasks(client, templates);
    if (client.id === 'nova') {
      assert.equal(deploymentReady(client, templates), false);
      client.execution.repo = 'https://github.com/nova/launch-workspace';
    }
    assert.equal(deploymentReady(client,templates),false);
    client.assessment={key:technicalKey(client,templates),note:'Access verified'};
    client.execution.permissions=true;
    client.execution.ownership=true;
    client.execution.production=true;
    client.execution.test={date:'2026-11-23',functional:true,access:false,detail:'Access failed'};
    assert.equal(deploymentReady(client,templates),false);
    client.execution.test.access=true;
    assert.equal(deploymentReady(client, templates), true);
    client.feedback.push({ outcome:'rejected',note:'Closed by client',date:'2026-11-24' });
    assert.equal(deploymentReady(client, templates), false);
  }
});

test('URLs and local invite links require the intended format', () => {
  assert.equal(validWebsite('https://example.com'), true);
  assert.equal(validWebsite('javascript:alert(1)'), false);
  assert.equal(validWebsite('https://name:secret@example.com'), false);
  assert.equal(validRepo('https://github.com/nitro/sample-repo'), true);
  assert.equal(validRepo('https://github.com/nitro/sample-repo/issues'), false);
  assert.equal(validRepo('https://github.com.example.com/nitro/sample-repo'), false);
  assert.equal(invitationLink(initialStore().agencies[0], 'http://localhost:5173'), 'http://localhost:5173/#invite/northstar');
});

test('direct expenses, margin target, presales and ongoing economics stay separate', () => {
  const proposal={...defaultCommercial,effort:20,rate:60,directExpenses:300,presalesHours:5,presalesExpenses:50,
    target:40,monthly:20,hosting:30,credits:1000,creditCost:10,maintenanceFee:100,maintenanceCost:40,monetaryBenefit:560,benefitBasis:'Measured pilot contribution.'};
  const base=economics(proposal);
  assert.equal(base.cost,1500);
  assert.equal(base.gross,2500);
  assert.equal(base.margin,62.5);
  assert.equal(base.targetPrice,2500);
  assert.equal(base.contribution,2150);
  assert.equal(base.maintenanceContribution,60);
  assert.equal(base.platform,40);
  assert.equal(base.running,160);
  assert.equal(base.payback,10);
  assert.equal(economics({...proposal,benefitBasis:''}).payback,null);
  assert.equal(economics({...proposal,monetaryBenefit:150}).payback,null);
  assert.equal(economics({...proposal,monetaryBenefit:0,conversionLift:10,unitContribution:100}).payback,null);
  assert.equal(economics({...proposal,price:1000}).margin,-50);
  assert.equal(economics({...proposal,price:0}).margin,null);
  const {commercial,scope}=phasedScenario(proposal,'Read approved fields only.',10,2000);
  assert.equal(scope,'Read approved fields only.');
  assert.equal(economics(commercial).cost,900);
  assert.equal(proposal.effort,20);
});
