import type { Client, Sector, Template } from './model.js';
import { requirementsFingerprint } from './model.js';

export const categories = ['Conversational Assistants','Workflow Automation','Interactive AI Applications','AI Enablement and MCP Integrations'] as const;
export type Category=typeof categories[number];
export type Offer={id:string;name:string;category:Category;outcome:string;buyer:string;sector:Sector;assets:string[];scope:string;active?:boolean};

function item(id:string,name:string,category:number,outcome:string,buyer:string,sector:Sector,assets:string[],scope:string):Offer {
  return {id,name,category:categories[category],outcome,buyer,sector,assets,scope};
}
export const catalogue:Offer[]=[
  item('shopping','Shopify Shopping Assistant',0,'Help shoppers find furniture that fits their room and budget.','Online retailers · Shopify','product',['catalogue','widget'],'Filter approved catalogue items by budget and dimensions, and link shoppers to the original store listings.'),
  item('lead-qualification','Lead Qualification Assistant',0,'Collect the details a sales team needs before booking a call.','Service businesses','support',[],'Collect consent and qualification details, then route eligible enquiries for human follow-up.'),
  item('customer-support','Customer Support Assistant',0,'Answer common support questions from approved information.','Support teams','support',['faq'],'Answer approved FAQs and direct exceptions to a human support channel.'),
  item('appointment','Appointment Booking Assistant',0,'Guide callers to approved appointment options.','Clinics and service businesses','support',[],'Clarify service needs, verify availability and route requests to the approved booking system.'),
  item('employee-knowledge','Employee Knowledge Assistant',0,'Help staff find approved internal answers faster.','Internal operations','internal',['knowledge'],'Search only authorized documents and provide links to the source.'),
  item('advisory','Product Advisory Assistant',0,'Guide buyers through product selection criteria.','Specialty retailers','product',['widget'],'Compare approved product attributes and indicate missing information.'),

  item('doc-intake','Document Processing',1,'Extract intake fields and route exceptions for review.','Professional services','automation',['workflow'],'Extract agreed fields from submitted documents, flag missing data, and send approved records to the destination system.'),
  item('lead-routing','Lead Routing and Follow-up',1,'Get qualified enquiries to the right owner.','Sales teams','automation',['crm','workflow'],'Read approved lead records and create a reviewed routing decision.'),
  item('onboarding','Customer Onboarding',1,'Show owners which onboarding steps still need action.','Client services','automation',['workflow'],'Read onboarding status and route incomplete steps to an accountable owner.'),
  item('order-ops','Shopify Order Operations',1,'Bring exceptions from merchant order queues into one review step.','E-commerce operations · Shopify','orders',['shopify','workflow'],'Read authorized order records and queue exceptions for review.'),
  item('ticket','Support Ticket Automation',1,'Recommend ticket routing and identify missing details.','Support teams','automation',['workflow'],'Read approved tickets, suggest a queue, and require human review for ambiguous cases.'),
  item('reporting','Reporting Automation',1,'Assemble recurring metrics from approved sources.','Operations and finance','automation',['workflow'],'Aggregate selected fields and prepare a reviewable report.'),
  item('approvals','Approval Automation',1,'Find missing approvals before a case moves forward.','Operations teams','automation',['workflow'],'Evaluate agreed approval rules and route exceptions for a human decision.'),

  item('dealer','B2B Dealer Portal',2,'Give approved dealers a way to browse trade products and request quotes.','Distributors and manufacturers','dealer',['directory','stock'],'Show approved catalogue and inventory fields after dealer authorization.'),
  item('shipment-status','Order and Service Status Portal',2,'Show customers shipment progress in one place.','Logistics and service providers','shipment',['carrier','dispatch'],'Retrieve shipment status and approved dispatch exceptions for authorized customers.'),
  item('quote','Interactive Quote Builder',2,'Help sales teams draft a quote with approved pricing rules.','B2B sales teams','dealer',[],'Collect required quote fields and produce a draft for authorized review.'),
  item('configurator','Product Configurator',2,'Let buyers compare options that meet known constraints.','Retail and manufacturing','product',['widget'],'Show compatible product choices using approved configuration rules.'),
  item('operations','Employee Operations Interface',2,'Give team members a focused view of records and tasks.','Back-office operations','internal',['directory','workflow'],'Show approved records and route next steps within the user’s permissions.'),
  item('customer-account','Customer Account Portal',2,'Show authenticated customers their orders and support history.','Online stores · Shopify','orders',['shopify'],'Check customer identity and present only records belonging to the authorized account.'),

  item('saas-chat','SaaS to ChatGPT',3,'Expose selected SaaS actions to a supported AI client.','SaaS product teams','internal',[],'Wrap client-approved API operations with permission and action boundaries for a supported AI client.'),
  item('crm-mcp','CRM MCP Integration',3,'Make approved CRM records usable in an AI workflow.','Sales operations · CRM','internal',['crm'],'Provide access-scoped search for approved customer and deal fields.'),
  item('erp-mcp','ERP MCP Integration',3,'Expose approved inventory or order fields from an ERP.','Distribution · ERP','inventory',['stock'],'Provide read-only ERP lookups with field and identity restrictions.'),
  item('shopify-mcp','Shopify Custom MCP',3,'Expose a merchant’s permitted commerce data to a custom workflow.','E-commerce developers · Shopify','orders',['shopify'],'Read explicitly approved commerce fields with merchant and customer authorization.'),
  item('database-mcp','Database MCP Integration',3,'Make selected data available through constrained, read-only operations.','Internal tools teams','internal',[],'Provide narrowly scoped data lookups across approved views.'),
  item('api-mcp','Custom API to MCP',3,'Expose an existing API through an agreed AI interface.','Software consultancies · REST','custom',[],'Define client-approved operations, authorization, error handling and a reviewable implementation plan.'),
];

export function applyOffer(client:Client,offer:Offer,templates:Template[]):Client {
  const assets=offer.assets.filter(id=>templates.some(template=>template.id===id&&template.active));
  const allAvailable=assets.length>0&&assets.length===offer.assets.length;
  return {...client,feedback:[],contract:null,assessment:undefined,discoveryDeferred:false,adequateExisting:false,offerId:offer.id,
    selection:{ids:assets,mode:allAvailable?'template':'custom',opportunity:offer.sector,title:offer.name,scope:offer.scope,
      problem:offer.outcome,requirementsSnapshot:requirementsFingerprint({...client,adequateExisting:false})}};
}
