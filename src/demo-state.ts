import { migrateStore, reconcile } from './domain';
import type { Agency, Store } from './model';
import { initialStore } from './seed';

export const scenarioList = [
  {key:'new-agency',title:'New agency',description:'Create an account and set up your agency.'},
  {key:'empty-workspace',title:'Empty workspace',description:'Start with an agency and add your first client.'},
  {key:'existing-agency',title:'Existing agency',description:'Find a client opportunity and prepare an offer.'},
  {key:'live-client',title:'Live client',description:'Investigate a service issue and explore an extension.'},
] as const;
export type Scenario = typeof scenarioList[number]['key'] | 'admin-demo';
export type Session = {role:'agency'|'admin'; email:string};
const archiveKey='nitrostack-agency-kit-v1';
export const storageKey=(scenario:Scenario)=>'nitrostack-experience-'+scenario;
const sessionKey=(scenario:Scenario)=>'nitrostack-session-'+scenario;
export function readDemoRoute() {
  const raw=location.hash.replace(/^#\/?/,'');
  const [first,...rest]=raw.split('/');
  const scoped=scenarioList.some(item=>item.key===first)||first==='admin-demo';
  const scenario=scoped?first as Scenario:first==='admin'||first==='invite'?'admin-demo':'existing-agency';
  return {scenario,path:scoped?rest.join('/')||'signin':raw||'launcher'};
}
export const demoLink=(scenario:Scenario,path:string)=>`#${scenario}/${path}`;
export function navigate(path:string,scenario=readDemoRoute().scenario) {
  location.hash=path==='launcher'?'':demoLink(scenario,path);
}
export function scenarioSeed(scenario:Scenario):Store {
  const seed=initialStore();
  const agencies=seed.agencies.map(agency=>({...agency,name:({'northstar':'Northstar Digital','bridgepoint':'Atlas Systems','clearfield':'Meridian Advisory'})[agency.id]??agency.name}));
  const clients=seed.clients.map(client=>{
    if(client.id==='alder')return {...client,company:'Bloom & Co.',website:'https://bloomandco.example',email:'elena@bloomandco.example',description:'Fictional Shopify furniture retailer selling sofas and tables. Northstar Digital manages the website. The sample support baseline records 22 order-status inquiries.'};
    if(client.id==='acme')return {...client,company:'Swiftline Logistics',website:'https://swiftline.example',email:'operations@swiftline.example'};
    if(client.id==='nova')return {...client,company:'Cedar & Finch',website:'https://cedarandfinch.example',industry:'Professional services',email:'alex@cedarandfinch.example',description:'Advisory firm processing intake packets and supporting documents. Staff rekey extracted details into a private case management system and route exceptions for review.',intake:{...client.intake,manual:'Automate document intake for case coordinators. Extract key fields from PDF packets, queue exceptions for human review and send approved records to the private case system. The private integration has not been verified.',transcript:'Reviewers must verify sensitive records before submission. The client will provide the interface documentation.',analyzed:false},selection:{...client.selection,title:'Document intake and review',problem:'Case coordinators manually rekey intake packets.',scope:'Extract agreed fields, flag missing details for human review, and hand off approved records to a private case system after access and endpoint verification.',requirementsSnapshot:undefined}};
    if(client.id==='harbor')return {...client,deployments:client.deployments?.map(release=>({...release,title:'Customer support assistant',scope:'Answer approved product, delivery and support FAQs. Route restricted requests to the support team.'}))};
    return client;
  });
  if(scenario==='new-agency')return {...seed,agencies:[],clients:[],activeAgency:''};
  if(scenario==='empty-workspace'){
    const agency:Agency={...agencies[0],id:'fieldnote',name:'Fieldnote Studio',invitation:'fieldnote'};
    return {...seed,agencies:[agency],clients:[],activeAgency:agency.id};
  }
  if(scenario==='live-client')return {...seed,agencies:agencies.slice(0,1),clients:clients.filter(item=>item.id==='harbor')};
  if(scenario==='admin-demo')return {...seed,agencies,clients:[]};
  return {...seed,agencies,clients};
}
export function loadScenario(scenario:Scenario) {
  try {
    const raw=localStorage.getItem(storageKey(scenario))||(scenario==='existing-agency'?localStorage.getItem(archiveKey):null);
    if(raw){
      const value=JSON.parse(raw) as Store;
      if(Array.isArray(value.agencies)&&Array.isArray(value.clients)&&Array.isArray(value.templates)&&value.defaults)return reconcile(migrateStore(value));
    }
  } catch { /* Start from the fixture when local storage cannot be read. */ }
  return scenarioSeed(scenario);
}
export function storeScenario(scenario:Scenario,store:Store) {
  localStorage.setItem(storageKey(scenario),JSON.stringify(store));
}
export function getSession(scenario:Scenario):Session|undefined {
  try {
    const raw=sessionStorage.getItem(sessionKey(scenario));
    return raw?JSON.parse(raw):undefined;
  } catch { return undefined; }
}
export function startSession(scenario:Scenario,session:Session) {
  sessionStorage.setItem(sessionKey(scenario),JSON.stringify(session));
}
export function endSession(scenario:Scenario) {
  sessionStorage.removeItem(sessionKey(scenario));
}
export function resetScenario(scenario:Scenario) {
  storeScenario(scenario,scenarioSeed(scenario));
  endSession(scenario);
  sessionStorage.removeItem('nitrostack-signup-'+scenario);
  for(const key of Object.keys(sessionStorage))if(key.startsWith('agency-kit-draft-'+scenario+'/'))sessionStorage.removeItem(key);
}
