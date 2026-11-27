export type ID = string;

export type Account = { id: ID; name: string; email: string; created: string; onboardingPending?: boolean; temporaryUntil?: string; credential?: { salt: string; verifier: string } };
export type Role = 'Owner' | 'Admin' | 'Member';
export type Membership = { accountId: ID; orgId: ID; role: Role };
export type Invitation = { code: string; orgId: ID; email: string; role: Role; invitedBy: ID; created: string; accepted?: string };
export type RateCard = { hourlyCost: number; targetMargin: number; maintenanceHourly: number };
export type Organization = { id: ID; name: string; slug: string; created: string; rates: RateCard; active: boolean; hasDevelopers: boolean; logo?: string; logoPlate?: string; website?: string; about?: string };

export type ClientStatus = 'active' | 'archived';
export type Client = {
  id: ID; orgId: ID; name: string; website: string; industry: string; size: string;
  description: string; owner: ID; created: string; updated: string; status: ClientStatus;
  /** Verified brand asset path and the plate colour it needs (light logos sit on a dark plate). */
  logo?: string; logoPlate?: string; demo?: boolean;
};
export type Contact = { id: ID; clientId: ID; name: string; title: string; email: string; phone: string; primary: boolean };
export type ActivityKind = 'note' | 'call' | 'email' | 'meeting' | 'system';
export type Activity = { id: ID; clientId: ID; kind: ActivityKind; title: string; body: string; date: string; by: string; proposalId?: ID; contactId?: ID; contactName?: string };
export type Document = { id: ID; clientId: ID; name: string; size: number; kind: 'requirement' | 'transcript' | 'reference'; text: string; readable: boolean; added: string };

export type Category = 'assistant' | 'automation' | 'app' | 'integration';
export type Delivery = 'one-click' | 'configurable' | 'custom';
export type ValueModel = 'leads' | 'conversion' | 'support' | 'processing' | 'time' | 'access';

export type Feature = { id: string; name: string; hours: number; optional?: boolean };
export type Integration = { id: string; name: string; readiness: 'documented' | 'custom'; authorization: string };
export type Template = {
  id: string; name: string; category: Category; shopify?: boolean;
  pitch: string; buyers: string; whenToSell: string; whenNotTo: string;
  delivery: Delivery; features: Feature[]; integrations: Integration[]; clientInputs: string[];
  directCosts: number; monthlyRunning: number; valueModel: ValueModel; keywords: string[];
  walkthrough: { kind: Category; persona: string; steps: { user?: string; reply: string; card?: string }[] };
  architecture: string[]; active: boolean;
  /** Context-specific commercial name, e.g. { legal: 'Customer Care & Legal Enquiry Assistant' }. */
  alias?: Record<string, string>;
};

export type ProposalStatus = 'draft' | 'presented' | 'revising' | 'conditional' | 'approved' | 'agreement' | 'won' | 'declined';
export type Objection = 'price' | 'value' | 'technical' | 'existing' | 'other';
export type Feasibility = 'feasible' | 'conditions' | 'assessment' | 'not-feasible';
export type PendingAction = 'agreement' | 'present' | null;

export type Pricing = {
  hours: number; hourlyCost: number; directCosts: number; presalesHours: number; price: number;
  targetMargin: number; monthlyRunning: number; maintenanceFee: number; maintenanceHours: number;
  value: Record<string, number>; valueConfirmed: boolean; delegatedHours?: number; winRate?: number;
  /** 'detailed' = labour + every expense line; 'direct' = one agreed delivery-cost estimate (breakdown ignored, never added twice). */
  costMode?: 'detailed' | 'direct'; directEstimate?: number;
  costs?: { development: number; external: number; integration: number; testing: number };
  /** Recurring non-labour delivery expense the agency absorbs each month (tools, monitoring). */
  maintenanceExpenses?: number;
};
export type Revision = { id: ID; date: string; reason: string; summary: string; price: number; cost: number };
export type AgreementVersion = { version: number; created: string; fingerprint: string; text: string; accepted?: { by: string; title: string; date: string; method: string }; superseded?: boolean };
export type Review = { outcome: Feasibility; notes: string; conditions: string; reviewer: string; date: string; fingerprint: string };
export type Discovery = {
  recommended: string; alternatives: string[]; facts: string[]; assumptions: string[];
  answers: Record<string, 'yes' | 'no' | 'unsure'>;
};
export type PresentationSettings = { headline: string; intro: string; accent: string; image?: string; sections: string[]; };
export type PresentationVersion = { date: string; settings: PresentationSettings; fee: number; monthly: number; scope: string[] };
export type Proposal = {
  id: ID; orgId: ID; clientId: ID; title: string; problem: string; outcome: string;
  templateId: string | null; source: 'discovery' | 'requirement' | 'template' | 'expansion';
  features: Feature[]; disabled: string[]; integrations: Integration[]; customNotes: string;
  pricing: Pricing; status: ProposalStatus; created: string; updated: string;
  objection?: { kind: Objection; note: string; date: string };
  declined?: { reason: string; date: string };
  revisions: Revision[]; agreements: AgreementVersion[]; review?: Review;
  pendingAction: PendingAction; discovery?: Discovery; expandsProjectId?: ID; phase?: number;
  presentation?: PresentationSettings; presentationVersions?: PresentationVersion[]; approvalCondition?: { text: string; met?: string }; followup?: string;
  presentedAt?: string; contactId?: ID;
  journey?: Journey;
};

export type StageId = 'discovery' | 'proposal' | 'agreement' | 'build' | 'launch' | 'maintain';
export type Provenance = 'observed' | 'agency' | 'inferred';
export type ProfileField = { text: string; source: Provenance };
export type Problem = { id: string; text: string; source: string; on: boolean };
export type DiscoveryDraft = {
  context: { notes: string; useSite: boolean; useNotes: boolean; useDocs: boolean };
  profile: { does: ProfileField; customers: ProfileField; revenue: ProfileField; processes: ProfileField; systems: string[]; uncertainties: string[] };
  business: string; businessSources: string[]; systems: string[]; problems: Problem[];
  answers: Record<string, string>; openQuestions: string[];
  candidates: string[]; chosen?: string; unread: string[]; demoAnswersUsed?: string[];
};
export type Slide = { id: string; kind: string; title: string; body: string; hidden?: boolean };
export type EvidenceKind = 'industry' | 'customer' | 'existing' | 'value';
export type Evidence = { id: string; claim: string; source: string; url: string; stance: 'supports' | 'mixed' | 'caution'; use: boolean; own?: boolean; client?: string; internal?: boolean; kind?: EvidenceKind; scope?: string; reviewed?: boolean; attachment?: { name: string; data: string } };
export type Journey = {
  discovery?: DiscoveryDraft;
  steps: Record<string, string>;
  confirmed: Partial<Record<StageId, { date: string; fp: string }>>;
  slides?: Slide[];
  brand?: { accent: string; clientLogo?: string; showAgencyLogo: boolean; title?: string };
  evidence?: Evidence[];
  presented?: { date: string; with: string; version: number }[];
  followups?: { date: string; note: string; due?: string }[];
  conditions?: { id: string; text: string; owner: 'Client' | 'Agency' | 'NitroStack'; met?: string; when?: 'before' | 'delivery' }[];
  ecoFp?: string; resolvedBy?: Record<string, string>;
  contract?: { template?: string; templateName?: string; payment: string; start: string; term: string };
  agreementSent?: string; signoff?: { by: string; date: string; note: string };
  verification?: { date: string; checks: { name: string; ok: boolean; detail: string }[] };
  notes?: { id: string; text: string; date: string }[];
};

export type AssistanceKind = 'consultation' | 'implementation';
export type AssistanceRequest = {
  id: ID; orgId: ID; kind: AssistanceKind; proposalId?: ID; projectId?: ID; clientId: ID;
  topic: string; question: string; context: string; status: 'requested' | 'answered' | 'unavailable';
  scopeFingerprint?: string;
  created: string; response?: { date: string; text: string; feasibility?: Feasibility; quote?: number; hours?: number };
};

export type Task = { id: string; name: string; done: boolean; detail?: string; owner?: 'Agency' | 'Client' | 'NitroStack'; criteria?: string; required?: boolean; help?: 'docs' | 'consultation' | 'implementation'; doc?: string };
export type ProjectStage = 'setup' | 'build' | 'test' | 'deploy' | 'live';
export type TestResult = { name: string; ok: boolean; detail: string; fix?: 'authorize' | 'config' | 'retry' };
export type Issue = { id: ID; title: string; detail: string; severity: 'high' | 'medium'; opened: string; steps: string[]; done: string[]; resolved?: string; expected?: string };
export type ReleaseCheck = { date: string; functional: boolean; access: boolean };
export type ReleaseRecord = { version: number; date: string; status: 'failed' | 'deployed'; owner: string; detail: string; verification?: ReleaseCheck };
export type Project = {
  id: ID; orgId: ID; clientId: ID; proposalId: ID; name: string; templateId: string | null; delivery: Delivery;
  stage: ProjectStage; created: string; resources?: 'reuse' | 'custom'; releaseCheck?: ReleaseCheck; releases?: ReleaseRecord[];
  authorized: string[]; config: Record<string, string>; repo: string; owner: string; ownerConfirmed: boolean;
  tasks: Task[];
  tests?: { date: string; results: TestResult[] };
  deploy?: { status: 'running' | 'failed' | 'done'; step: number; started: string; error?: string; url?: string; attempts: number };
  live?: { since: string; url: string; usage: number; usageLabel: string; monthlyCost: number; budget: number; health: 'healthy' | 'degraded'; lastCheck: string; orderDemand?: number };
  issues: Issue[]; simulateFailure: { tests: boolean; deploy: boolean; verify?: boolean };
};

export type Store = {
  version: 4; inbox?: Record<string, 'read' | 'resolved'>;
  accounts: Account[]; orgs: Organization[]; memberships: Membership[]; invitations: Invitation[];
  clients: Client[]; contacts: Contact[]; activities: Activity[]; documents: Document[];
  proposals: Proposal[]; projects: Project[]; requests: AssistanceRequest[];
  templateOverrides: Record<string, boolean>; agreementTerms: string;
  session: { accountId: ID | null; orgId: ID | null; admin?: boolean; pendingEmail?: string };
};
