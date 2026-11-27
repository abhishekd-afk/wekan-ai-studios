import { activeFeatures, agreementText, commercialFingerprint, technicalFingerprint } from './agreement';
import { domain, normalName, now, slugify, uid, validEmail } from './format';
import { accepted, agreementCurrent, awaitingReacceptance, configFields, newProject, newProposal, proposalDelivery } from './model';
import { getStore, update } from './store';
import { templateById } from './templates';
import { deliveryTasks, pathOptions, projectTasks, requiredOpen, testSuites, type DeliveryPath } from './delivery';
import { economics, scopedHours } from './economics';
import type { Activity, AssistanceKind, Client, Contact, Feasibility, Objection, Organization, Project, Proposal, Role, Store, TestResult } from './types';

type Result<T = string> = { ok: true; value: T; message?: string } | { ok: false; error: string };
const ok = <T,>(value: T, message?: string): Result<T> => ({ ok: true, value, message });
const fail = (error: string): Result<never> => ({ ok: false, error });

export const me = (s: Store = getStore()) => s.accounts.find(a => a.id === s.session.accountId);
export const currentOrg = (s: Store = getStore()) => s.orgs.find(o => o.id === s.session.orgId);
const actor = (s: Store) => me(s)?.name ?? 'You';
const log = (s: Store, clientId: string, kind: Activity['kind'], title: string, body = '', proposalId?: string) =>
  s.activities.push({ id: uid('a'), clientId, kind, title, body, date: now(), by: actor(s), proposalId });

/* ---------- Account & organization ---------- */
const demoPassword = 'demo-password';
async function verifier(password: string, salt: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 210000 }, key, 256);
  return Array.from(new Uint8Array(bits), byte => byte.toString(16).padStart(2, '0')).join('');
}
export async function signIn(email: string, password: string, inviteCode?: string): Promise<Result<'onboarding' | 'workspace' | 'admin' | 'invite'>> {
  const s = getStore(); const address = email.trim().toLowerCase();
  const a = s.accounts.find(x => x.email === address);
  const invitation = s.invitations.find(i => i.code === inviteCode && i.email === address && !i.accepted && s.orgs.some(o => o.id === i.orgId && o.active));
  const valid = a?.credential ? a.credential.verifier === await verifier(password, a.credential.salt) : password === demoPassword;
  if (!valid || (!a && !invitation)) return fail('Email or password is incorrect. Check your NitroStack credentials.');
  if (a?.temporaryUntil && Date.parse(a.temporaryUntil) < Date.now()) return fail('Your temporary credentials expired. Open access help to request a new demo credential.');
  const member = a && s.memberships.find(x => x.accountId === a.id && s.orgs.some(o => o.id === x.orgId && o.active));
  const admin = a?.id === 'acc_admin';
  if (!member && !invitation && !admin) return fail('No active agency is linked to this account. Contact NitroStack for access.');
  update(d => {
    const id = a?.id ?? uid('acc_');
    if (!a) d.accounts.push({ id, email: address, name: address.split('@')[0], created: now(), onboardingPending: true });
    d.session = { accountId: id, orgId: member?.orgId ?? null, ...(admin ? { admin: true } : {}) };
  });
  return ok(admin ? 'admin' : invitation ? 'invite' : a?.onboardingPending ? 'onboarding' : 'workspace');
}
export function reissueDemoAccess(email: string): Result {
  const a = getStore().accounts.find(x => x.email === email.trim().toLowerCase() && x.onboardingPending);
  if (!a) return fail('Contact NitroStack for help with this account.');
  update(s => { s.accounts.find(x => x.id === a.id)!.temporaryUntil = new Date(Date.now() + 86400000).toISOString(); });
  return ok(a.id, 'Demo access renewed. Use the provisioned demo credential.');
}
export async function completeOnboarding(name: string, logo: string, password: string): Promise<Result> {
  const user = me(); const org = currentOrg();
  if (!user || !org) return fail('Sign in to your provisioned agency.');
  if (!name.trim()) return fail('Enter your name.');
  if (user.temporaryUntil && password.length < 8) return fail('Set a password of at least 8 characters.');
  if (password && (password.length < 8 || password === demoPassword)) return fail('Use at least 8 characters and choose a different password from the demo credential.');
  const salt = crypto.randomUUID();
  const credential = password ? { salt, verifier: await verifier(password, salt) } : undefined;
  update(s => {
    const a = s.accounts.find(item => item.id === user.id)!;
    a.name = name.trim(); a.onboardingPending = false; a.temporaryUntil = undefined;
    if (credential) a.credential = credential;
    if (logo) s.orgs.find(item => item.id === org.id)!.logo = logo;
  });
  return ok(org.id, 'Profile saved');
}
export const signOut = () => update(s => { s.session = { accountId: null, orgId: null }; });

export function provisionAgency(name: string, email: string): Result {
  const s=getStore(); const address=email.trim().toLowerCase();
  if(!s.session.admin)return fail('NitroStack administrator access is required.');
  if(!name.trim()||!validEmail(address))return fail('Enter an agency name and a valid owner email.');
  if(s.accounts.some(a=>a.email===address))return fail('An account already uses that email.');
  const orgId=uid('org_'); const accountId=uid('acc_');
  update(d=>{
    d.orgs.push({id:orgId,name:name.trim(),slug:slugify(name),created:now(),rates:{hourlyCost:62.5,targetMargin:50,maintenanceHourly:62.5},active:true,hasDevelopers:false});
    d.accounts.push({id:accountId,name:address.split('@')[0],email:address,created:now(),onboardingPending:true,temporaryUntil:new Date(Date.now()+86400000).toISOString()});
    d.memberships.push({orgId,accountId,role:'Owner'});
  });
  return ok(orgId,'Demo agency access provisioned');
}
export function createOrg(name: string, hasDevelopers: boolean): Result {
  const s = getStore(); const a = me(s);
  if (!a) return fail('Sign in first.');
  if (!name.trim()) return fail('Enter your agency name.');
  const id = uid('org_');
  update(d => {
    d.orgs.push({ id, name: name.trim(), slug: slugify(name), created: now(), rates: { hourlyCost: 62.5, targetMargin: 50, maintenanceHourly: 62.5 }, active: true, hasDevelopers });
    d.memberships.push({ accountId: a.id, orgId: id, role: 'Owner' }); d.session.orgId = id;
  });
  return ok(id, `${name.trim()} is ready`);
}
export function acceptInvite(code: string): Result {
  const s = getStore(); const a = me(s); const inv = s.invitations.find(i => i.code === code);
  if (!inv || inv.accepted) return fail('This invitation is no longer valid. Ask the agency owner for a new link.');
  if (!a) return fail('Sign in or create an account to accept.');
  if (a.email !== inv.email) return fail(`This invitation was sent to ${inv.email}. Sign in with that email.`);
  update(d => {
    const i = d.invitations.find(x => x.code === code)!; i.accepted = now();
    if (!d.memberships.some(m => m.accountId === a.id && m.orgId === inv.orgId)) d.memberships.push({ accountId: a.id, orgId: inv.orgId, role: inv.role });
    d.session.orgId = inv.orgId;
  });
  return ok(inv.orgId, `You joined ${s.orgs.find(o => o.id === inv.orgId)?.name}`);
}
export const switchOrg = (id: string) => update(s => { s.session.orgId = id; });
export function invite(email: string, role: Role): Result {
  const s = getStore(); const o = currentOrg(s)!; const e = email.trim().toLowerCase();
  const memberIds = s.memberships.filter(m => m.orgId === o.id).map(m => m.accountId);
  if (s.accounts.some(a => a.email === e && memberIds.includes(a.id))) return fail(`${e} is already a member.`);
  if (s.invitations.some(i => i.orgId === o.id && i.email === e && !i.accepted)) return fail(`${e} already has a pending invitation.`);
  const code = uid('inv-');
  update(d => { d.invitations.push({ code, orgId: o.id, email: e, role, invitedBy: d.session.accountId!, created: now() }); });
  return ok(code, `Invitation created for ${e}`);
}
export const revokeInvite = (code: string) => update(s => { s.invitations = s.invitations.filter(i => i.code !== code); });
export const updateOrg = (patch: Partial<Organization>) => update(s => { Object.assign(s.orgs.find(o => o.id === s.session.orgId)!, patch); });

/* ---------- Clients ---------- */
export function findDuplicate(name: string, website: string, ignoreId?: string) {
  const s = getStore(); const n = normalName(name); const d = domain(website);
  return s.clients.find(c => c.orgId === s.session.orgId && c.id !== ignoreId && ((n && normalName(c.name) === n) || (d && domain(c.website) === d)));
}
export function addClient(input: Pick<Client, 'name' | 'website' | 'industry' | 'size' | 'description'>, contact?: Pick<Contact, 'name' | 'email' | 'title'>): Result {
  if (!input.name.trim()) return fail('Company name is required.');
  const dup = findDuplicate(input.name, input.website);
  if (dup) return fail(`${dup.name} is already a client.`);
  const id = uid('c_'); const s = getStore();
  update(d => {
    d.clients.push({ ...input, name: input.name.trim(), website: input.website.trim(), id, orgId: d.session.orgId!, owner: actor(d), created: now(), updated: now(), status: 'active' });
    if (contact?.name.trim()) d.contacts.push({ id: uid('ct'), clientId: id, name: contact.name.trim(), email: contact.email.trim(), title: contact.title.trim(), phone: '', primary: true });
    log(d, id, 'system', 'Client added', '');
  });
  void s; return ok(id, `${input.name.trim()} added`);
}
export function updateClient(id: string, patch: Partial<Client>): Result {
  if (patch.name !== undefined && !patch.name.trim()) return fail('Company name is required.');
  const c = getStore().clients.find(x => x.id === id)!;
  const dup = findDuplicate(patch.name ?? c.name, patch.website ?? c.website, id);
  if (dup) return fail(`Another client (${dup.name}) already uses this name or website.`);
  update(s => { Object.assign(s.clients.find(x => x.id === id)!, patch, { updated: now() }); });
  return ok(id, 'Client updated');
}
export const setClientStatus = (id: string, status: Client['status']) => update(s => {
  const c = s.clients.find(x => x.id === id)!; c.status = status; log(s, id, 'system', status === 'archived' ? 'Client archived' : 'Client restored');
});
function preserveContactName(activities: Activity[], contact: Contact) {
  for (const activity of activities) {
    if (activity.clientId === contact.clientId && activity.contactId === contact.id) activity.contactName ??= contact.name;
  }
}
export function saveContact(c: Contact): Result {
  if (!c.name.trim()) return fail('Name is required.');
  update(s => {
    if (c.primary) s.contacts.filter(x => x.clientId === c.clientId).forEach(x => { x.primary = false; });
    const i = s.contacts.findIndex(x => x.id === c.id);
    if (i >= 0) {
      preserveContactName(s.activities, s.contacts[i]);
      s.contacts[i] = c;
    } else { s.contacts.push(c); log(s, c.clientId, 'system', `Contact added: ${c.name}`); }
  });
  return ok(c.id, 'Contact saved');
}
export const removeContact = (id: string) => update(s => {
  const contact = s.contacts.find(c => c.id === id);
  if (!contact) return;
  preserveContactName(s.activities, contact);
  s.contacts = s.contacts.filter(c => c.id !== id);
});
export function logActivity(a: Omit<Activity, 'id' | 'by' | 'date' | 'contactName'> & { date?: string }): Result {
  if (!a.title.trim() && !a.body.trim()) return fail('Add a summary or notes.');
  update(s => {
    const contact = s.contacts.find(c => c.clientId === a.clientId && c.id === a.contactId);
    s.activities.push({ ...a, contactId: contact?.id, contactName: contact?.name, title: a.title.trim() || a.body.trim().slice(0, 60), id: uid('a'), by: actor(s), date: a.date || now() });
    const client = s.clients.find(c => c.id === a.clientId);
    if (client) client.updated = now();
  });
  return ok('', 'Activity logged');
}
export async function addDocuments(clientId: string, files: FileList | File[], kind: 'requirement' | 'transcript' | 'reference' = 'reference') {
  const docs = await Promise.all([...files].map(async f => {
    const readable = /^text\/|json|csv|markdown/.test(f.type) || /\.(txt|md|csv|json|vtt|srt)$/i.test(f.name);
    const text = readable && f.size < 500_000 ? await f.text() : '';
    return { id: uid('d'), clientId, name: f.name, size: f.size, kind, text, readable: readable && f.size < 500_000, added: now() };
  }));
  update(s => { s.documents.push(...docs); log(s, clientId, 'system', `Document added: ${docs.map(d => d.name).join(', ')}`); });
  return docs;
}
export const removeDocument = (id: string) => update(s => { s.documents = s.documents.filter(d => d.id !== id); });

/* ---------- Proposals ---------- */
export function createProposal(opts: { clientId: string; templateId?: string | null; source: Proposal['source']; title?: string; problem?: string; customNotes?: string; discovery?: Proposal['discovery']; expandsProjectId?: string }): Result {
  const s = getStore(); const client = s.clients.find(c => c.id === opts.clientId); const org = currentOrg(s);
  if (!client || !org) return fail('Client not found.');
  const template = templateById(opts.templateId ?? undefined);
  const p = newProposal({ org, client, template, source: opts.source, title: opts.title, problem: opts.problem, customNotes: opts.customNotes, expandsProjectId: opts.expandsProjectId });
  if (opts.discovery) p.discovery = opts.discovery;
  update(d => { d.proposals.push(p); log(d, client.id, 'system', 'Proposal drafted', p.title, p.id); });
  return ok(p.id, 'Proposal drafted');
}

export const reviewCurrent = (p: Proposal) => Boolean(p.review && p.review.fingerprint === technicalFingerprint(p) && ['feasible', 'conditions'].includes(p.review.outcome));
/** Standard one-click templates with no custom work don't need a technical review. */
export const reviewRequired = (p: Proposal) => proposalDelivery(p) !== 'one-click' || p.review?.outcome === 'not-feasible';

/** Edit scope or pricing. Handles revision history, stale reviews and renewed acceptance. */
export function editProposal(id: string, fn: (p: Proposal) => void, reason = 'Proposal updated'): Result<{ reacceptance: boolean; reviewStale: boolean }> {
  const before = getStore().proposals.find(p => p.id === id)!;
  const draft = structuredClone(before); fn(draft);
  draft.pricing.hours = Math.max(0, scopedHours(draft) - (draft.pricing.delegatedHours ?? 0));
  const commercialChanged = commercialFingerprint(draft) !== commercialFingerprint(before);
  const scopeChanged = technicalFingerprint(draft) !== technicalFingerprint(before);
  const reviewStale = scopeChanged && reviewCurrent(before);
  const wasAccepted = accepted(before) || awaitingReacceptance(before);
  let reacceptance = false;
  update(s => {
    const i = s.proposals.findIndex(p => p.id === id); draft.updated = now();
    if (commercialChanged && ['presented', 'revising', 'conditional', 'approved', 'agreement', 'won'].includes(before.status)) {
      const e = economics(draft.pricing);
      const rev = { id: uid('r'), date: now(), reason, summary: `${draft.features.length - draft.disabled.length} features · ${draft.pricing.hours} h`, price: draft.pricing.price, cost: e.cost };
      // Keep the version the client originally saw as the first entry in the history.
      if (!draft.revisions.length) { const b = economics(before.pricing); draft.revisions.push({ id: uid('r'), date: before.presentedAt ?? before.created, reason: 'Original proposal', summary: `${before.features.length - before.disabled.length} features · ${before.pricing.hours} h`, price: before.pricing.price, cost: b.cost }); }
      const last = draft.revisions[draft.revisions.length - 1];
      // Coalesce rapid successive edits of the same kind into one revision entry.
      if (last && last.reason === reason && Date.now() - new Date(last.date).getTime() < 120000) draft.revisions[draft.revisions.length - 1] = { ...rev, id: last.id }; else draft.revisions.push(rev);
    }
    if (commercialChanged && (before.status === 'agreement' || before.status === 'won')) {
      draft.status = 'approved'; reacceptance = wasAccepted;
      log(s, draft.clientId, 'system', wasAccepted ? 'Accepted terms changed — new acceptance needed' : 'Agreement needs regenerating', reason, id);
    }
    if (reviewStale) log(s, draft.clientId, 'system', 'Technical review needs updating', 'Components or integrations changed.', id);
    if (scopeChanged) {
      const project = s.projects.find(j => j.proposalId === id && j.stage !== 'live');
      if (project) {
        project.stage = 'setup';
        project.tests = undefined;
        project.deploy = undefined;
        if (draft.journey) { draft.journey.signoff = undefined; draft.journey.verification = undefined; } project.releaseCheck = undefined; project.resources = undefined;
        project.ownerConfirmed = false;
        project.authorized = project.authorized.filter(key => draft.integrations.some(i => i.id === key && before.integrations.some(previous => previous.id === key && previous.authorization === i.authorization && previous.readiness === i.readiness)));
      }
    }
    s.proposals[i] = draft;
  });
  return ok({ reacceptance, reviewStale });
}

export function presentProposal(id: string): Result {
  update(s => { const p = s.proposals.find(x => x.id === id)!; if (p.status === 'draft' || p.status === 'revising') { p.status = 'presented'; p.presentedAt = now(); log(s, p.clientId, 'system', 'Proposal presented', p.title, id); } });
  return ok(id, 'Marked as presented');
}

export function recordResponse(id: string, outcome: 'approved' | 'conditional' | 'waiting' | 'changes' | 'declined', note: string, objection?: Objection, followup?: string): Result {
  if (outcome === 'conditional' && !note.trim()) return fail('Enter the client’s condition.');
  update(s => {
    const p = s.proposals.find(x => x.id === id)!; p.updated = now(); p.followup = followup || undefined;
    if (outcome === 'conditional') { p.status = 'conditional'; p.approvalCondition = { text: note.trim() }; p.pendingAction = null; p.objection = undefined; log(s, p.clientId, 'note', 'Client approved with conditions', note, id); }
    if (outcome === 'waiting') { p.status = 'presented'; p.pendingAction = null; log(s, p.clientId, 'note', 'Client follow-up recorded', [note, followup].filter(Boolean).join(' · '), id); }

    if (outcome === 'approved') { p.status = 'approved'; p.objection = undefined; log(s, p.clientId, 'system', 'Client approved the proposal', note, id); }
    if (outcome === 'changes') { p.status = 'revising'; p.pendingAction = null; p.objection = { kind: objection ?? 'other', note, date: now() }; log(s, p.clientId, 'note', 'Client requested changes', note, id); }
    if (outcome === 'declined') { p.status = 'declined'; p.declined = { reason: note, date: now() }; p.pendingAction = null; log(s, p.clientId, 'system', 'Proposal declined', note, id); }
  });
  return ok(id, outcome === 'waiting' ? 'Follow-up saved' : outcome === 'conditional' ? 'Client condition recorded' : outcome === 'approved' ? 'Approval recorded' : outcome === 'changes' ? 'Changes requested — see the guidance at the top' : 'Proposal closed as declined. The client record is unchanged.');
}
export function resolveApprovalCondition(id:string) {
  const p = getStore().proposals.find(x=>x.id===id);
  if (p?.status!=='conditional'||!p.approvalCondition) return fail('No pending client condition.');
  update(s=>{ const draft=s.proposals.find(x=>x.id===id)!; draft.approvalCondition!.met=now(); draft.status='approved'; draft.updated=now(); log(s,draft.clientId,'note','Client condition resolved',draft.approvalCondition!.text,id); });
  return ok(id,'Condition resolved. Review the agreement.');
}
export const reopenProposal = (id: string) => update(s => { const p = s.proposals.find(x => x.id === id)!; p.status = 'revising'; p.declined = undefined; log(s, p.clientId, 'system', 'Proposal reopened', p.title, id); });

function generateAgreement(s: Store, p: Proposal) {
  const client = s.clients.find(c => c.id === p.clientId)!; const org = s.orgs.find(o => o.id === p.orgId)!;
  p.agreements.forEach(a => { if (!a.accepted) a.superseded = true; });
  const version = p.agreements.length + 1;
  p.agreements.push({ version, created: now(), fingerprint: commercialFingerprint(p), text: agreementText(p, client, org, s.agreementTerms, version) });
  p.status = 'agreement'; p.pendingAction = null;
  log(s, p.clientId, 'system', `Agreement v${version} prepared`, p.title, p.id);
}

/** Starts the agreement. If a technical review is needed, the action is parked and resumes automatically after review. */
export function prepareAgreement(id: string): Result<'review' | 'done'> {
  const p = getStore().proposals.find(x => x.id === id)!;
  if (p.status !== 'approved') return fail('Record the client’s approval before preparing an agreement.');
  if (reviewRequired(p) && !reviewCurrent(p)) { update(s => { s.proposals.find(x => x.id === id)!.pendingAction = 'agreement'; }); return ok('review'); }
  update(s => generateAgreement(s, s.proposals.find(x => x.id === id)!));
  return ok('done', 'Agreement prepared');
}

export function recordReview(id: string, outcome: Feasibility, notes: string, conditions: string, reviewer?: string): Result<'resumed' | 'saved'> {
  let resumed = false;
  update(s => {
    const p = s.proposals.find(x => x.id === id)!;
    const previousTerms = commercialFingerprint(p);
    p.review = { outcome, notes, conditions, reviewer: reviewer ?? actor(s), date: now(), fingerprint: technicalFingerprint(p) };
    if (previousTerms !== commercialFingerprint(p) && (p.status === 'won' || p.status === 'agreement')) p.status = 'approved';
    log(s, p.clientId, 'system', `Technical review: ${feasibilityLabel[outcome]}`, [notes, conditions].filter(Boolean).join(' — '), id);
    if ((outcome === 'feasible' || outcome === 'conditions') && p.status === 'approved' && p.pendingAction === 'agreement') { generateAgreement(s, p); resumed = true; }
  });
  return ok(resumed ? 'resumed' : 'saved', resumed ? 'Review saved — agreement prepared' : 'Review saved');
}
export const feasibilityLabel: Record<Feasibility, string> = { feasible: 'Feasible', conditions: 'Feasible with conditions', assessment: 'Needs further assessment', 'not-feasible': 'Not feasible' };

export function recordAcceptance(id: string, by: string, title: string, date: string, method: string): Result {
  if (!by.trim()) return fail('Enter who accepted the agreement.');
  const s0 = getStore(); const p0 = s0.proposals.find(x => x.id === id)!;
  const current = agreementCurrent(p0);
  if (!current) return fail('The proposal changed after this agreement was prepared. Prepare a new version first.');
  const existingId = s0.projects.find(j => j.proposalId === id)?.id;
  if (current.accepted && existingId) return ok(existingId, 'Acceptance is already recorded');
  let projectId = '';
  update(s => {
    const p = s.proposals.find(x => x.id === id)!; const a = p.agreements[p.agreements.length - 1];
    a.accepted = { by: by.trim(), title: title.trim(), date: date || now(), method };
    p.status = 'won';
    log(s, p.clientId, 'system', `Agreement v${a.version} accepted`, `${by} · ${method}`, id);
    const existing = s.projects.find(j => j.proposalId === id);
    if (existing) {
      projectId = existing.id;
      if (existing.stage !== 'live') {
        existing.delivery = existing.resources === 'custom' ? 'custom' : proposalDelivery(p);
        existing.templateId = p.templateId;
        existing.tasks = existing.delivery === 'one-click' ? [] : activeFeatures(p).map(f => existing.tasks.find(t => t.id === f.id && t.name === f.name) ?? { id: f.id, name: f.name, done: false });
      }
    } else { const j = newProject(p, s.clients.find(c => c.id === p.clientId)!); s.projects.push(j); projectId = j.id; log(s, p.clientId, 'system', 'Project created', j.name, id); }
  });
  return ok(projectId, 'Acceptance recorded — project created');
}

/* ---------- Assistance ---------- */
export function requestAssistance(kind: AssistanceKind, opts: { clientId: string; proposalId?: string; projectId?: string; topic: string; question: string; context: string }): Result {
  const s = getStore();
  const proposal = s.proposals.find(p => p.id === opts.proposalId);
  const scopeFingerprint = proposal && technicalFingerprint(proposal);
  const open = s.requests.find(r => r.kind === kind && r.status === 'requested' && r.proposalId === opts.proposalId && r.projectId === opts.projectId && r.scopeFingerprint === scopeFingerprint);
  if (open) return ok(open.id, 'A request is already open — showing it');
  if (!opts.question.trim()) return fail('Describe what you need help with.');
  const id = uid('req_');
  update(d => { d.requests.push({ id, orgId: d.session.orgId!, kind, ...opts, scopeFingerprint, status: 'requested', created: now() }); log(d, opts.clientId, 'system', kind === 'consultation' ? 'Developer consultation requested' : 'Implementation help requested', opts.question, opts.proposalId); });
  return ok(id, 'Request sent (simulated)');
}

/** Demo-only: produces a labelled simulated response. Consultation answers feed the review and resume pending actions. */
export function simulateResponse(id: string): Result {
  const s = getStore(); const r = s.requests.find(x => x.id === id)!;
  const p = s.proposals.find(x => x.id === r.proposalId);
  if (p && r.scopeFingerprint !== technicalFingerprint(p)) {
    const text = 'The scope changed since this request. Start a new request with the current scope.';
    update(d => { const x = d.requests.find(y => y.id === id)!; x.status = 'unavailable'; x.response = { date: now(), text }; });
    return fail(text);
  }
  if (r.kind === 'consultation') {
    const custom = p?.integrations.some(i => i.readiness === 'custom');
    const feasibility: Feasibility = custom ? 'conditions' : 'feasible';
    const text = custom
      ? 'Feasible with conditions: the custom connector needs API documentation and a test account before build starts. Allow 1–2 extra days for authentication.'
      : 'Feasible: the documented APIs cover the proposed features. No blockers found.';
    update(d => { const x = d.requests.find(y => y.id === id)!; x.status = 'answered'; x.response = { date: now(), text, feasibility }; });
    if (p && !reviewCurrent(p)) {
      const res = recordReview(p.id, feasibility, text, custom ? 'API documentation and test account before build' : '', 'NitroStack developer consultation (simulated)');
      return ok(id, res.ok && res.value === 'resumed' ? 'Consultation answered — review recorded and agreement prepared' : 'Consultation answered — review recorded');
    }
    return ok(id, 'Consultation answered');
  }
  const base = p ? p.features.filter(f => !p.disabled.includes(f.id)).reduce((n, f) => n + f.hours, 0) : 30;
  const hours = Math.round(base * 0.8); const quote = hours * 95;
  update(d => { const x = d.requests.find(y => y.id === id)!; x.status = 'answered'; x.response = { date: now(), text: `Simulated partner quote: ${hours} hours of build work at $95/h. Your team keeps client management, configuration review and testing.`, quote, hours }; });
  return ok(id, 'Quote received (simulated)');
}
/** Demo-only: no developer available. The pending action stays parked; the user can review it themselves or ask again. */
export function simulateUnavailable(id: string): Result {
  update(d => { const x = d.requests.find(y => y.id === id)!; x.status = 'unavailable'; x.response = { date: now(), text: 'No NitroStack developer is available for this request right now.' }; });
  return ok(id, 'Marked unavailable (simulated)');
}
export const retryRequest = (id: string) => update(d => { const x = d.requests.find(y => y.id === id)!; x.status = 'requested'; x.response = undefined; x.created = now(); });

/** Applies an implementation-help quote: partner fee becomes a direct cost, agency hours drop to oversight. */
export function applyQuote(reqId: string): Result {
  const r = getStore().requests.find(x => x.id === reqId)!;
  const pid = r.proposalId ?? getStore().projects.find(j => j.id === r.projectId)?.proposalId;
  if (!r.response?.quote || !pid) return fail('No quote to apply.');
  const prop = getStore().proposals.find(p => p.id === pid)!;
  if (r.scopeFingerprint && r.scopeFingerprint !== technicalFingerprint(prop)) return fail('The scope changed. Request an updated implementation quote.');
  if (prop.pricing.delegatedHours) return fail('A partner quote is already applied to this proposal.');
  const res = editProposal(pid, p => { p.pricing.directCosts += r.response!.quote!; p.pricing.delegatedHours = Math.min(r.response!.hours ?? 0, Math.max(0, scopedHours(p) - 4)); }, 'Implementation help quote applied');
  if (!res.ok) return res; const after = economics(getStore().proposals.find(p => p.id === pid)!.pricing);
  return ok(reqId, `Partner quote added to your costs — you now keep ${Math.round(after.profit).toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} (${after.margin === null ? '—' : Math.round(after.margin) + '%'}). The client price is unchanged.`);
}

/* ---------- Projects ---------- */
const proj = (s: Store, id: string) => s.projects.find(p => p.id === id)!;
export const patchProject = (id: string, fn: (p: Project) => void) => update(s => fn(proj(s, id)));

const clientName = (s: Store, j: Project) => s.clients.find(c => c.id === j.clientId)?.name ?? 'the client';
const proposalOf = (s: Store, j: Project) => s.proposals.find(p => p.id === j.proposalId)!;
/** Current tasks for a project (derived from scope + path; only completion is stored). */
export const tasksOf = (j: Project, s: Store = getStore()) => projectTasks(j, proposalOf(s, j), clientName(s, j));

export function confirmResources(id: string, choice: DeliveryPath): Result {
  const s=getStore(); const j=proj(s,id); const proposal=proposalOf(s,j);
  if (!accepted(proposal)) return fail('Record agreement acceptance before choosing the delivery path.');
  if (j.stage!=='setup') return fail('The delivery path is chosen during setup.');
  if (choice==='reuse'&&!templateById(proposal.templateId)) return fail(pathOptions(proposal).reuseReason);
  const before = tasksOf(j, s);
  update(d=>{const x=proj(d,id); x.resources=choice; x.delivery=choice==='custom'?'custom':proposalDelivery(proposal);
    x.tasks=deliveryTasks(proposal,choice,clientName(d,x)).map(t=>({...t,done:Boolean(before.find(b=>b.id===t.id)?.done)}));});
  const n = tasksOf(proj(getStore(), id)).length;
  return ok(id, `${choice === 'reuse' ? 'Use existing templates' : 'Custom implementation'} selected — ${n} implementation tasks prepared`);
}
/** Mark implementation tasks done or open again ('all' for every task). */
export function setTasksDone(id: string, ids: string[] | 'all', done: boolean): Result {
  const s = getStore(); const j = proj(s, id); const tasks = tasksOf(j, s);
  update(d => { proj(d, id).tasks = tasks.map(t => ids === 'all' || ids.includes(t.id) ? { ...t, done } : t); });
  const t = ids !== 'all' && ids.length === 1 ? tasks.find(x => x.id === ids[0]) : undefined;
  const left = requiredOpen(tasksOf(proj(getStore(), id))).length;
  return ok(id, t ? `${done ? 'Done' : 'Reopened'}: ${t.name}${done && !left ? ' — all required tasks complete' : ''}` : done ? 'All tasks marked done' : 'Tasks reopened');
}
export function setupMissing(p: Project) {
  const s = getStore(); const prop = s.proposals.find(x => x.id === p.proposalId)!;
  const missing: string[] = [];
  prop.integrations.forEach(i => { if (!p.authorized.includes(i.id)) missing.push(`Authorize ${i.name}`); });
  configFields(p).forEach(f => { if (!p.config[f.key]?.trim()) missing.push(f.label); });
  if (p.delivery !== 'one-click' && !/^https:\/\/(github\.com|gitlab\.com|bitbucket\.org)\/[\w.-]+\/[\w.-]+/.test(p.repo)) missing.push('Repository link');
  if (!p.owner.trim()) missing.push('Client owner');
  return missing;
}
export function completeSetup(id: string): Result {
  const p = proj(getStore(), id); const missing = setupMissing(p);
  if (!p.resources) return fail('Still needed: choose the delivery path.');
  if (missing.length) return fail(`Still needed: ${missing.join(', ')}.`);
  update(s => { const j = proj(s, id); j.stage = 'build'; log(s, j.clientId, 'system', 'Project setup complete', `${j.name} · ${j.resources === 'custom' ? 'Custom implementation' : 'Use existing templates'}`); });
  return ok(id, 'Setup complete — implementation tasks are ready');
}
export function completeBuild(id: string): Result {
  const p = proj(getStore(), id); const open = requiredOpen(tasksOf(p));
  if (open.length) return fail(`Complete the remaining required task${open.length > 1 ? 's' : ''} first: ${open.map(t => t.name).join('; ')}.`);
  update(s => { const j = proj(s, id); j.stage = 'test'; log(s, j.clientId, 'system', 'Implementation complete', j.name); });
  return ok(id, 'All required tasks complete — ready to test');
}
export function runTests(id: string): Result<boolean> {
  const s = getStore(); const p = proj(s, id); const prop = proposalOf(s, p);
  const unauthorized = prop.integrations.filter(i => !p.authorized.includes(i.id));
  const contactOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.config.contact ?? '');
  const results: TestResult[] = testSuites(prop, p, clientName(s, p)).filter(x => x.kind !== 'acceptance').map(x => {
    if (x.kind === 'access') return unauthorized.length ? { name: x.name, ok: false, detail: `${unauthorized.map(i => i.name).join(', ')} returned 401 Unauthorized.`, fix: 'authorize' } : { name: x.name, ok: true, detail: x.pass };
    if (x.kind === 'handoff') return contactOk ? { name: x.name, ok: true, detail: x.pass } : { name: x.name, ok: false, detail: x.fail, fix: 'config' };
    return x.demoFail && p.simulateFailure.tests ? { name: x.name, ok: false, detail: x.fail, fix: 'config' } : { name: x.name, ok: true, detail: x.pass };
  });
  const passed = results.every(r => r.ok); const failed = results.filter(r => !r.ok).length;
  update(d => { const j = proj(d, id); j.tests = { date: now(), results }; if (passed && j.stage === 'test') j.stage = 'deploy'; if (!passed && j.stage === 'deploy' && j.deploy?.status !== 'done') j.stage = 'test'; if (p.simulateFailure.tests) j.simulateFailure.tests = false;
    log(d, j.clientId, 'system', passed ? 'All required tests passed (simulated)' : `${failed} test suite${failed > 1 ? 's' : ''} failed (simulated)`, j.name, j.proposalId); });
  return ok(passed, passed ? 'All required tests passed' : `${failed} of ${results.length} suites failed — each shows how to fix it`);
}
export function deployBlocker(p: Project) {
  const prop = getStore().proposals.find(x => x.id === p.proposalId)!;
  if (!accepted(prop)) return awaitingReacceptance(prop) ? 'The client must accept the updated agreement before deployment.' : 'The agreement hasn’t been accepted.';
  if (reviewRequired(prop) && !reviewCurrent(prop)) return 'Complete the technical review for the current scope.';
  if (p.stage !== 'deploy') return 'Complete setup and testing first.';
  const missing = setupMissing(p);
  if (missing.length) return `Still needed: ${missing.join(', ')}.`;
  if (requiredOpen(tasksOf(p)).length) return 'Complete the required implementation tasks first.';
  if (!p.tests?.results.every(r => r.ok)) return 'Tests must pass first.';
  if (!prop.journey?.signoff) return 'Record client acceptance of the test results before deployment.';
  if (!p.ownerConfirmed) return 'Confirm who owns and operates the solution.';
  return '';
}
export const deployDuration = 6000;
export function startDeploy(id: string): Result {
  const p = proj(getStore(), id); const block = deployBlocker(p);
  if (block) return fail(block);
  if (p.deploy?.status === 'running') return ok(id);
  update(s => { const j = proj(s, id); j.releaseCheck = undefined; j.deploy = { status: 'running', step: 0, started: now(), attempts: Math.max(j.deploy?.attempts ?? 0, j.releases?.at(-1)?.version ?? 0) + 1 }; log(s, j.clientId, 'system', 'Deployment started (simulated)', j.name); });
  return ok(id, 'Deployment started');
}
export function finishDeploy(id: string) {
  update(s => {
    const j = proj(s, id); if (j.deploy?.status !== 'running') return;
    const version=j.deploy.attempts;
    const history=j.releases??=[];
    if (j.simulateFailure.deploy) { history.push({version,date:now(),status:'failed',owner:j.owner,detail:'Endpoint health check timed out.'}); j.deploy = { ...j.deploy, status: 'failed', step: 2, error: 'Health check timed out: the server did not respond on /mcp/health within 60 s. Usually a missing environment variable or a cold start.' }; j.simulateFailure.deploy = false; log(s, j.clientId, 'system', 'Deployment failed', j.deploy.error!); return; }
    const slug = slugify(j.config.name || j.name);
    history.push({version,date:now(),status:'deployed',owner:j.owner,detail:'Simulated build deployed. Client-access verification required.'});
    log(s,j.clientId,'system','Deployment ready for verification',j.name,j.proposalId);
    j.deploy = { ...j.deploy, status: 'done', step: 4, url: `https://${slug}.nitrocloud.example` };
  });
}
export function verifyRelease(id: string): Result<boolean> {
  const p=proj(getStore(),id); const block=deployBlocker(p);
  if(block)return fail(block);
  if(p.deploy?.status!=='done')return fail('Complete deployment first.');
  const functional=!p.simulateFailure.verify;
  const check={date:now(),functional,access:!setupMissing(p).length};
  update(s=>{const j=proj(s,id); j.releaseCheck=check; j.simulateFailure.verify=false; const release=j.releases?.at(-1); if(release)release.verification=check;
    log(s,j.clientId,'system',functional&&check.access?'Post-deployment verification passed':'Post-deployment verification failed',j.name,j.proposalId);});
  return ok(functional&&check.access,functional&&check.access?'Verification passed':'Verification failed. Check the deployed endpoint and retry.');
}
export function goLive(id: string): Result {
  const p = proj(getStore(), id);
  if (p.stage === 'live') return ok(id, `${p.name} is already live`);
  const block = deployBlocker(p);
  if (block) return fail(block);
  if (p.deploy?.status !== 'done') return fail('Deploy first.');
  if (!p.releaseCheck?.functional || !p.releaseCheck.access) return fail('Pass post-deployment verification first.');
  const prop = getStore().proposals.find(x => x.id === p.proposalId)!;
  update(s => { const j = proj(s, id); j.stage = 'live'; j.live = { since: now(), url: j.deploy!.url!, usage: 0, usageLabel: 'conversations this month', monthlyCost: 0, budget: prop.pricing.monthlyRunning, health: 'healthy', lastCheck: now() }; log(s, j.clientId, 'system', 'Solution went live', j.name); });
  return ok(id, `${p.name} is live`);
}
export function healthCheck(id: string, issueId?: string): Result<boolean> {
  const p = proj(getStore(), id); const issue = p.issues.find(i => !i.resolved && (!issueId || i.id === issueId));
  const wrongAddress = Boolean(issue?.expected && p.config.contact?.trim().toLowerCase() !== issue.expected);
  const healthy = !issue || (issue.done.includes(issue.steps[0]) && !wrongAddress);
  update(s => { const j = proj(s, id); j.live!.lastCheck = now(); j.live!.health = j.issues.some(i => !i.resolved) ? 'degraded' : 'healthy'; const i = j.issues.find(x => x.id === issue?.id); if (i && healthy && !i.done.includes(i.steps[1])) i.done.push(i.steps[1]); });
  return ok(healthy, healthy ? 'Health check passed' : wrongAddress && issue?.done.includes(issue.steps[0]) ? `Health check failed — hand-offs to ${p.config.contact} still bounce. Check the address.` : 'Health check failed — complete the earlier steps first');
}
export function resolveIssue(projectId: string, issueId: string): Result {
  const i = proj(getStore(), projectId).issues.find(x => x.id === issueId)!;
  if (i.done.length < i.steps.length - 1) return fail('Complete the earlier steps first.');
  update(s => { const j = proj(s, projectId); const x = j.issues.find(y => y.id === issueId)!; x.resolved = now(); x.done = [...x.steps]; j.live!.health = j.issues.some(i => !i.resolved) ? 'degraded' : 'healthy'; log(s, j.clientId, 'system', 'Issue resolved', x.title); });
  return ok(issueId, 'Issue resolved');
}
export function reportIssue(projectId: string, title: string, detail: string): Result {
  if (!title.trim()) return fail('Describe the issue.');
  update(s => { const j = proj(s, projectId); j.issues.push({ id: uid('iss'), title: title.trim(), detail, severity: 'medium', opened: now(), steps: ['Investigate and fix', 'Run the health check', 'Confirm with the client and resolve'], done: [] }); if (j.live) j.live.health = 'degraded'; log(s, j.clientId, 'system', 'Issue reported', title); });
  return ok(projectId, 'Issue logged');
}
export function proposeExpansion(projectId: string, templateId: string | null, title: string, problem: string): Result {
  const j = proj(getStore(), projectId);
  const r = createProposal({ clientId: j.clientId, templateId, source: 'expansion', title, problem, expandsProjectId: projectId });
  return r.ok ? ok(r.value, 'Expansion proposal drafted — the live solution is unchanged') : r;
}

/* ---------- Admin ---------- */
export const setTemplateAvailable = (id: string, on: boolean) => update(s => { s.templateOverrides[id] = on; });
export const setAgreementTerms = (text: string) => update(s => { s.agreementTerms = text; });
export const setOrgActive = (id: string, active: boolean) => update(s => { s.orgs.find(o => o.id === id)!.active = active; });
