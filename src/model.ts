export type Sector = 'support' | 'orders' | 'shipment' | 'inventory' | 'dealer' | 'internal' | 'product' | 'automation' | 'custom';
export type Template = {
  id: string; name: string; mode: 'one-click' | 'configurable';
  sector: Sector; description: string; capabilities: string[]; integrations: string[];
  setup: string[]; active: boolean; source?: string; sourceUrl?: string; permissions?: string; limitations?: string; customization?: string;
};
export type FileNote = { id: string; name: string; type: string; data: string; text: string; note: string };
export type Intake = { path: 'discover' | 'known'; manual: string; transcript: string; files: FileNote[]; analyzed: boolean };
export type Commercial = { effort: number; cost: number; price: number; monthly: number; interactions: number; minutes: number; coverage: number;
  rate?: number; directExpenses?: number; presalesHours?: number; presalesExpenses?: number; target?: number; winRate?: number;
  maintenanceFee?: number; maintenanceCost?: number; hosting?: number; credits?: number; creditCost?: number;
  conversionLift?: number; unitContribution?: number; monetaryBenefit?: number; benefitBasis?: string;
};
export type Feedback = { outcome: 'approved' | 'rejected' | 'discussion'; note: string; date: string; objection?: Objection };
export type Objection = 'Price' | 'Uncertain value' | 'Uncertain functionality' | 'Existing alternative' | 'Technical concern' | 'Additional requirements' | 'Something else';
export type AgencyPreferences = { service: string; capability: 'hands-on' | 'needs-help'; rate: number; margin: number };
export type AssistanceRequest = { id: string; kind: 'Developer consultation' | 'Implementation assistance'; stage: string; question: string; context: string; date: string };
export type ProposalRevision = { date: string; scope: string; price: number; cost: number; reason: string };
export type TestRun = { date: string; functional: boolean; access: boolean; detail: string };
export type Deployment = {
  id: string; title: string; scope: string; date: string; owner: string; account: string; config: string;
  visits: number; credits: number; monthly: number; fee: number; budget: number; issue: string;
  resolved?: string; extensionOrigin?: string; testedRemediation?: string; unmetOrders?: number; latestTest?: TestRun;
};
export type Execution = {
  account: string; config: string; checked: string[]; files: FileNote[]; repo: string;
  status: 'idle' | 'deploying' | 'failed' | 'deployed' | 'live'; startedAt: number; fail: boolean; deployedAt: string; permissions?: boolean; ownership?: boolean; production?: boolean; test?: TestRun; testRemediation?: string; releaseVerified?: boolean; verificationFailed?: boolean;
};
export type Client = {
  id: string; agencyId: string; company: string; website: string; industry: string;
  contact: string; email: string; description: string; websiteContext?: string;
  color: 'purple' | 'blue' | 'orange' | 'green'; updated: string; intake: Intake;
  selection: { ids: string[]; opportunity: Sector | ''; mode: 'template' | 'custom'; title: string; scope: string; problem: string; requirementsSnapshot?: string };
  commercial: Commercial; feedback: Feedback[];
  contract: { text: string; fingerprint: string; accepted: string; signer: string } | null;
  offerId?: string;
  validation?: { sector: Sector; answers: Record<string,string>; note: string };
  pendingOpportunity?: Sector;
  agreementHistory?: (NonNullable<Client['contract']> & {title: string})[];
  extensionOrigin?: string;
  booking: string; execution: Execution; assessment?: { key: string; note: string };
  requests?: AssistanceRequest[]; revisions?: ProposalRevision[]; deployments?: Deployment[];
  adequateExisting?: boolean; discoveryDeferred?: boolean; orderDemandBaseline?: number;

};
export type Member = { id: string; name: string; email: string; role: 'Owner' | 'Member' };
export type Agency = { id: string; name: string; email: string; owner: string; invitation: string; created: string; members: Member[]; active: boolean; preferences?: AgencyPreferences };
export type ContractDefaults = { body: string; terms: string; payment: string };
export type Store = { version: 3; agencies: Agency[]; clients: Client[]; templates: Template[]; defaults: ContractDefaults; activeAgency: string; catalogueSettings?: Record<string,{name:string;active:boolean}> };
export type Stage = 'Requirements' | 'Opportunities' | 'Validation' | 'Solution' | 'Commercial' | 'Feedback' | 'Contract' | 'Execution' | 'Launch' | 'Maintain';

export function requirement(client: Client) {
  return [client.intake.manual, client.intake.transcript, ...client.intake.files.map(file => file.text)]
    .map(text => text.trim()).filter(Boolean).join('\n\n');
}

export function requirementsFingerprint(client: Client) {
  return JSON.stringify([client.website, client.websiteContext, client.industry, client.description, client.intake.path, Boolean(client.adequateExisting), requirement(client)]);
}
