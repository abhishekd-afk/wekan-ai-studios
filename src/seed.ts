import { requirementsFingerprint } from './model.js';
import type { Client, Commercial, Execution, Sector, Store, Template } from './model.js';

export const defaultCommercial: Commercial = { effort: 24, cost: 1500, price: 4000, monthly: 120, interactions: 600, minutes: 4, coverage: 60 };
export const blankExecution = (): Execution => ({ account: '', config: '', checked: [], files: [], repo: '', status: 'idle', startedAt: 0, fail: false, deployedAt: '' });
export const blankClient = (id: string, agencyId: string): Client => ({
  id, agencyId, company: '', website: '', industry: '', contact: '', email: '', description: '',
  color: 'purple', updated: new Date().toISOString(), intake: { path: 'discover', manual: '', transcript: '', files: [], analyzed: false },
  selection: { ids: [], opportunity: '', mode: 'template', title: '', scope: '', problem: '' },
  commercial: { ...defaultCommercial }, feedback: [], contract: null, booking: '', execution: blankExecution(),
});

type Opportunity = {
  sector: Sector; title: string; problem: string; why: string; impact: string; questions: string[]; keywords: string[]; experience?: string; alternative?: string; steps?: string[];
};
export const opportunities: Opportunity[] = [
  { sector:'product', title:'Guided product discovery', problem:'Shoppers may struggle to compare furniture that fits their room, budget and delivery constraints.', why:'A searchable catalogue can support a guided shortlist by dimensions, material and budget.', impact:'Help shoppers reach a relevant product page and measure incremental conversion in a small pilot.', questions:['What do shoppers commonly ask before choosing an item?', 'Which product attributes and stock fields are trustworthy?', 'Does the current search already handle these journeys well?'], keywords:['furniture','product discovery','product catalogue','sofa','shopify','woocommerce','showroom','catalogue browsing'], experience:'A shopper enters their room dimensions and budget, compares a shortlist and opens the original store listing.', alternative:'Audit existing Shopify search, filters or merchandising before building a guided experience.', steps:['Capture room size and budget','Filter approved product attributes','Compare a shortlist and open the store listing'] },
  { sector:'automation', title:'Approval and handoff automation', problem:'Teams may manually check approvals across different records.', why:'A workflow can surface missing steps and route a review without taking ownership of the source systems.', impact:'Reduce manual review and handoff effort. Validate the baseline and exception volume.', questions:['Who owns each approval?', 'What is the exception rate?', 'Does the current workflow tool support these rules?'], keywords:['approval','handoff','intake','reconciliation','workflow automation','release gate'], experience:'A team member reviews an item and sees the next approval and accountable owner.', alternative:'Try a native workflow rule when steps and conditions are already supported.', steps:['Read the relevant record','Evaluate agreed workflow rules','Show missing steps and request human review'] },
  { sector:'support', title:'Website Customer Support Assistant', problem:'Routine questions about hours, services and appointments can interrupt the front desk.', why:'A support assistant could answer service questions from approved information and direct visitors to the right contact.', impact:'Reduce repetitive enquiries and help more visitors find the next step outside office hours.', questions:['Which questions account for most incoming enquiries?', 'Which topics should always be handed to a staff member?'], keywords:['dental','clinic','practice','appointment','patient','faq','front desk','website support','customer support','enquir','opening hours'] },
  { sector:'shipment', title:'Shipment Tracking Assistant', problem:'Customers ask where their freight is and staff have to look up each update manually.', why:'Shipment references can be used to retrieve a milestone, ETA or delay from a transport system.', impact:'Reduce routine tracking calls and give customers clearer shipment updates.', questions:['Which system owns shipment milestones and ETAs?', 'How should the assistant handle delayed, missing or restricted shipments?'], keywords:['logistics','shipment','freight','carrier','transport','tracking','delivery eta','waybill'] },
  { sector:'orders', title:'E-commerce Order Assistant', problem:'Shoppers ask about fulfilment, delivery and order changes.', why:'Order references can connect customer questions to fulfilment and delivery data.', impact:'Resolve more routine order enquiries without staff intervention.', questions:['Which commerce system owns the order record?', 'What identity check is required before showing an order?'], keywords:['e-commerce','ecommerce','shopify','storefront','order status','retail','shopping','fulfilment'] },
  { sector:'inventory', title:'Inventory Lookup Assistant', problem:'Teams spend time checking whether items are available at different locations.', why:'A read-only inventory lookup can surface availability by SKU and location.', impact:'Answer stock questions faster and reduce manual cross-checks.', questions:['How frequently does stock data refresh?', 'Which locations and product fields can each team see?'], keywords:['stock','sku','inventory','warehouse','availability','wholesale'] },
  { sector:'dealer', title:'Dealer and Distributor Portal', problem:'Partners need a reliable way to find current products and request quotes.', why:'A partner portal can combine a searchable catalogue with a guided quote enquiry.', impact:'Reduce partner back-and-forth and capture more complete quote requests.', questions:['Which catalogue and price lists are partner-specific?', 'Who should receive and qualify quote requests?'], keywords:['dealer','distributor','partner portal','catalogue','quote','wholesale'] },
  { sector:'internal', title:'Internal Business Systems Assistant', problem:'Staff switch between systems to find operational information.', why:'An internal assistant can bring read-only results from selected systems into one workflow.', impact:'Reduce lookup time and make internal information easier to find.', questions:['Which systems own the records and permissions?', 'Which operations need approvals or require a custom interface?'], keywords:['internal','software','employee','knowledge base','operational','systems','ticket','workspace'] },
];

const template = (id: string, name: string, sector: Sector, description: string, options: Partial<Template>): Template => ({
  id, name, sector, description, mode: 'configurable', capabilities: [], integrations: [], setup: [], active: true, ...options,
});

export const dispatchTemplate = template('dispatch','Dispatch Exceptions MCP','shipment','Retrieve exception reasons and escalation contacts from dispatch records.',{capabilities:['Read delay reasons and dispatch escalation details'],integrations:['Transport management system'],setup:['Map exception codes to customer-facing reasons','Validate shipment visibility rules']});

const templates: Template[] = [
  template('catalogue','Commerce Catalogue MCP','product','Search and filter authorized product data. Prototype implementation blueprint.',{capabilities:['Filter by dimensions, material and budget','Return store product links'],integrations:['Shopify Admin API'],setup:['Map approved catalogue fields','Validate results against existing Shopify search'],source:'Illustrative SDK blueprint',sourceUrl:'https://docs.nitrostack.ai/docs/getting-started/overview',permissions:'Read-only product credentials from the merchant',limitations:'Merchant installation, authorization and inventory freshness require verification.',customization:'Product facets and a shortlist interface'}),
  template('woo-catalogue','WooCommerce Product Lookup MCP','product','Retrieve approved catalogue records from a WooCommerce store.',{capabilities:['Look up product details and attributes'],integrations:['WooCommerce REST API'],setup:['Confirm read-only merchant access and map product attributes'],source:'Documented third-party API · illustrative adapter',sourceUrl:'https://developer.woocommerce.com/docs/apis/rest-api/',permissions:'Merchant-issued read-only API credentials',limitations:'The adapter and client-specific data mapping require implementation.',customization:'Product attributes and checkout links'}),
  template('widget','Product Comparison Widget','product','Compare a short list of products in an interactive MCP application.',{capabilities:['Present dimensions, materials and prices side by side'],integrations:['NitroStack Widget SDK'],setup:['Choose comparison fields and accessibility checks'],source:'Documented Widget SDK pattern',sourceUrl:'https://docs.nitrostack.ai/docs/getting-started/core-concepts/widgets',permissions:'Approved catalogue fields only',limitations:'The reusable UI pattern needs client-specific implementation.',customization:'Brand styling and fit rules'}),
  template('workflow','Review Workflow MCP','automation','Read structured records and surface a human review step.',{capabilities:['Flag a missing approval and route a review'],integrations:['Client REST API'],setup:['Validate record ownership and exception rules'],source:'Illustrative workflow blueprint',sourceUrl:'https://docs.nitrostack.ai/docs/sdk/tasks',permissions:'Read records by assigned role',limitations:'Source API access and workflow ownership must be confirmed.',customization:'Review states and exception policies'}),
  template('crm','CRM Record Lookup MCP','internal','Find approved CRM records from a connected system.',{capabilities:['Read customer records by approved identifier'],integrations:['HubSpot or Salesforce API'],setup:['Confirm tenant, scopes and field mapping'],source:'Third-party API pattern · illustrative adapter',sourceUrl:'https://developers.hubspot.com/docs/api-reference/overview',permissions:'Only approved CRM read scopes and authorized records'}),
  template('knowledge','Document Search MCP','internal','Search selected workspaces or document folders.',{capabilities:['Read authorized document metadata and excerpts'],integrations:['Google Drive or Notion API'],setup:['Confirm access rules and allowed file types'],source:'Third-party document access pattern · illustrative adapter',sourceUrl:'https://developers.google.com/workspace/drive/api/guides/api-specific-auth',permissions:'Only specifically authorized folders or workspace pages'}),

  template('faq','Website Knowledge MCP','support','Search a curated set of approved website answers.',{mode:'one-click',capabilities:['Find approved FAQ entries'],integrations:['Approved FAQ content'],setup:['Confirm the approved FAQ source and contact route']}),
  template('carrier','Carrier Tracking MCP','shipment','Retrieve shipment milestones and estimated arrival by tracking reference.',{capabilities:['Read destination, shipment status and ETA'],integrations:['Carrier API'],setup:['Authorize a read-only carrier connection','Map carrier status and ETA fields']}),
  dispatchTemplate,
  template('chat-embed','NitroChat Web Embed','support','Use hosted NitroChat as a client interface for an authorized MCP service.',{capabilities:['Present approved tools in a branded hosted chat'],integrations:['NitroChat','Client MCP server'],setup:['Configure brand and access policies','Confirm model, credit limits and approved escalation'],source:'Documented NitroCloud Chat module',sourceUrl:'https://docs.nitrostack.ai/docs/cloud/apps',permissions:'Client-owned Cloud organization and approved MCP access',limitations:'The client’s tools, credentials and deployment still need verification.',customization:'Branding, messaging and tool permissions'}),
  template('shopify','Shopify Orders MCP','orders','Expose read-only order and fulfilment lookup tools.',{capabilities:['Retrieve fulfilment events'],integrations:['Shopify Admin API'],setup:['Map fulfilment status and access rules'],source:'Documented third-party API · illustrative adapter',sourceUrl:'https://shopify.dev/docs/api/admin-graphql',permissions:'Merchant-approved order permissions plus customer ownership checks',limitations:'Authorization and protected customer data requirements must be verified with the merchant.'}),
  template('stock','Stock Lookup MCP','inventory','Query item availability across warehouse locations.',{capabilities:['Read per-location stock counts'],integrations:['Inventory API'],setup:['Confirm stock refresh cadence']}),
  template('directory','Business Directory MCP','internal','Look up approved operational or partner directory records.',{capabilities:['Find approved directory entries'],integrations:['Business directory API'],setup:['Map permitted directory fields']}),
];

export const contractVariables = ['agency','agency_email','client','client_contact','client_email','solution','scope','implementation','price','monthly','maintenance','payment','terms'];

export function initialStore(): Store {
  const agencyId = 'northstar';
  const acme: Client = {
    ...blankClient('acme', agencyId), company:'Acme Logistics', website:'https://acmelogistics.example', industry:'Logistics & freight',
    contact:'Taylor Brooks', email:'taylor@acmelogistics.example', color:'blue', updated:'2026-11-24T10:00:00Z',
    description:'Regional freight carrier operating across the US Midwest. Dispatch teams field shipment status and delay enquiries from commercial customers.',
    websiteContext:'The seeded company profile describes regional freight, a customer tracking page and a dispatch help desk.',
    intake:{path:'known',manual:'Build a self-service shipment tracking assistant. Customers should enter a shipment ID and receive the latest milestone, destination, delivery ETA and any delay reason.',transcript:'Dispatch reports repeated shipment status calls. Validate ETA data and restrict records to authorized shippers before launch.',files:[],analyzed:true},
  };
  const lumen: Client = {
    ...blankClient('lumen', agencyId), company:'Lumen Dental', website:'https://lumendental.example', industry:'Healthcare & dental',
    contact:'Maya Chen', email:'maya@lumendental.example', color:'purple', updated:'2026-11-23T10:00:00Z',
    description:'A two-location dental practice offering preventive, cosmetic and emergency dental care. The front desk handles appointment enquiries and questions about hours and services.',
    websiteContext:'Northstar Studio maintains the site. The sample profile lists appointment instructions, clinic hours and an emergency enquiry phone number.',
    commercial:{effort:12,cost:800,price:2400,monthly:65,interactions:450,minutes:3,coverage:55},
  };
  const nova: Client = {
    ...blankClient('nova', agencyId), company:'Nova Software', website:'https://novasoftware.example', industry:'B2B software',
    contact:'Alex Rivera', email:'alex@novasoftware.example', color:'orange', updated:'2026-11-21T10:00:00Z',
    description:'A B2B software company whose customer implementation team coordinates launch approvals across implementation tickets and internal runbooks.',
    websiteContext:'The seeded company profile describes enterprise onboarding and a dedicated customer implementation team.',
    intake:{path:'known',manual:'Build a bespoke launch-readiness workspace with customer-specific approval rules, release gates and links to implementation runbooks.',transcript:'Approval rules differ by customer tier. The team needs a purpose-built interface and will provide an implementation repository.',files:[],analyzed:true},
    selection:{ids:[],opportunity:'',mode:'custom',title:'Launch Readiness Workspace',scope:'Look up customer launches by release reference. Display readiness, open approval gates, accountable team and runbook links. Apply approval rules by customer tier.',problem:'Launch owners reconcile approval gates and runbooks manually before they can confirm customer rollout readiness.'},
    commercial:{effort:80,cost:6400,price:12500,monthly:240,interactions:160,minutes:18,coverage:65},
  };
  const alder: Client = {
    ...blankClient('alder', agencyId), company:'Alder & Beam', website:'https://alderandbeam.example', industry:'Shopify furniture retail',
    contact:'Elena Ward', email:'elena@alderandbeam.example', color:'green', updated:'2026-11-26T11:00:00Z',
    description:'Independent furniture retailer selling sofas, dining tables and storage through Shopify. Northstar manages its website and campaigns. The sample support baseline records 22 order-status inquiries.',
    orderDemandBaseline:22,
    websiteContext:'The seeded catalogue shows dimensions, materials and product prices. Search and collection filters already exist.',
    commercial:{...defaultCommercial,effort:24,rate:55,directExpenses:180,presalesHours:5,presalesExpenses:40,target:40,monthly:25,hosting:30,credits:750,creditCost:8,interactions:1800,conversionLift:1,unitContribution:95,benefitBasis:''},
  };
  const harbor: Client = {
    ...blankClient('harbor', agencyId), company:'Harbor Home', website:'https://harborhome.example', industry:'Home goods retail',
    contact:'Marin Cole', email:'marin@harborhome.example', color:'blue', updated:'2026-11-25T09:00:00Z',
    description:'Online home goods retailer with a deployed catalogue assistant. The support team has recurring questions about order status.',
    execution:{...blankExecution(),account:'demo-harbor-home',config:'Shop catalogue and collection availability',status:'live',deployedAt:'2026-11-13T10:00:00Z'},
    deployments:[{id:'harbor-storefront',title:'Catalogue discovery guide',scope:'Browse approved product and collection information.',date:'2026-11-13T10:00:00Z',owner:'Marin Cole',account:'demo-harbor-home',config:'Shop catalogue and collection availability',
      visits:3800,credits:1400,monthly:132,fee:180,budget:95,issue:'The catalogue connection returns a permission error when looking up inventory availability.',unmetOrders:64}],
  };
  acme.agencyId='bridgepoint';
  acme.commercial={...acme.commercial,rate:50,directExpenses:300,presalesHours:4,presalesExpenses:50,hosting:30,credits:500,creditCost:8,target:40};
  nova.agencyId='clearfield';
  nova.commercial={...nova.commercial,rate:65,directExpenses:1200,presalesHours:10,presalesExpenses:200,hosting:30,target:40};
  nova.selection.requirementsSnapshot = requirementsFingerprint(nova);
  return {
    version: 3,
    agencies:[{id:agencyId,name:'Northstar Studio',owner:'Jordan Lee',email:'jordan@northstar.example',invitation:'northstar',created:'2026-11-19T10:00:00Z',active:true,preferences:{service:'Web and marketing',capability:'hands-on',rate:55,margin:40},members:[
      {id:'jordan',name:'Jordan Lee',email:'jordan@northstar.example',role:'Owner'}, {id:'sam',name:'Sam Patel',email:'sam@northstar.example',role:'Member'},
    ]},
    {id:'bridgepoint',name:'Bridgepoint Software',owner:'Amir Singh',email:'amir@bridgepoint.example',invitation:'bridgepoint',created:'2026-11-19T10:00:00Z',active:true,members:[],preferences:{service:'Software consultancy',capability:'hands-on',rate:50,margin:40}},
    {id:'clearfield',name:'Clearfield Advisory',owner:'Morgan Reed',email:'morgan@clearfield.example',invitation:'clearfield',created:'2026-11-19T10:00:00Z',active:true,members:[],preferences:{service:'Business consultancy',capability:'needs-help',rate:65,margin:40}}],
    clients:[alder,harbor,acme,lumen,nova], templates:templates.map(item=>({...item,capabilities:[...item.capabilities],integrations:[...item.integrations],setup:[...item.setup]})),
    defaults:{
      body:'SERVICE AGREEMENT\n\n{{agency}} ({{agency_email}}) and {{client}}, represented by {{client_contact}} ({{client_email}}), agree to the following project.\n\nSOLUTION\n{{solution}}\n\nSCOPE\n{{scope}}\n\nIMPLEMENTATION\n{{implementation}}\n\nFEES AND PAYMENT\nProject fee: {{price}}. Estimated monthly running cost: {{monthly}}. This includes a managed service fee of {{maintenance}}.\n{{payment}}\n\nTERMS\n{{terms}}',
      terms:'Client supplies approved content and access to agreed integrations. Changes to scope require written approval. Go-live follows acceptance testing and client sign-off.',
      payment:'50% on commencement and 50% on delivery.',
    },
    activeAgency:agencyId,
  };
}
