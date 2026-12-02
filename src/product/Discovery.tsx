import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, Search, Sparkles } from 'lucide-react';
import { solutionById, type Solution } from './catalogue';
import { Economics } from './Economics';
import { blankClient, blankDraft, clientLink, configDefaults, defaults, matchClient, websiteHost, type Client, type Draft, type Estimate } from './model';
import { Preview } from './Preview';
import { readableHomepage, readHomepage } from './website';

const exampleClient: Client = { id: '', name: 'Fernwood Outdoor', website: 'fernwood.example', evidence: 'A fictional Shopify merchant whose shoppers ask for product comparisons.', source: 'Sample business context' };
const steps = ['Client', 'Opportunity', 'Preview', 'Economics', 'Save'];
const stepFor = { entry: -1, client: 0, context: 1, match: 1, preview: 2, estimate: 3, save: 4 };

export function ClientForm({ client, apply, draft, sample = false }: { client: Client; apply: (c: Client) => void; draft?: (c: Client) => void; sample?: boolean }) {
  const [error, setError] = useState('');
  const [name, setName] = useState(client.name);
  const [website, setWebsite] = useState(client.website);
  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim() || !websiteHost(website.trim())) {
      setError('Enter a client name and a public website, such as example.com.');
      return;
    }
    const changed = websiteHost(website.trim()) !== websiteHost(client.website);
    apply({ ...client, name: name.trim(), website: website.trim(), evidence: changed ? '' : client.evidence, source: changed ? undefined : client.source });
  }
  return <form onSubmit={submit} className="form-stack">
    <label>Client name<input required maxLength={100} value={name} onChange={e => { setName(e.target.value); draft?.({ ...client, name: e.target.value }); }} placeholder="e.g. Fernwood Outdoor"/></label>
    <label>Client website<input required maxLength={300} value={website} onChange={e => { setWebsite(e.target.value); draft?.({ ...client, website: e.target.value, evidence: e.target.value !== client.website ? '' : client.evidence, source: e.target.value !== client.website ? undefined : client.source }); }} placeholder="e.g. fernwoodoutdoor.com" inputMode="url"/></label>
    {error && <p role="alert">{error}</p>}
    <div className="inline-actions"><button className="primary">Find opportunities <ArrowRight size={18}/></button>{sample && <button type="button" className="text-button" onClick={() => apply(exampleClient)}>Try a sample client</button>}</div>
  </form>;
}

export function ClientContext({ client, apply, draft }: { client: Client; apply: (client: Client) => void; draft?: (client: Client) => void }) {
  const [value, setValue] = useState(client.evidence);
  const [problem, setProblem] = useState('');
  const [source, setSource] = useState(client.source);
  const [reading, setReading] = useState(false);
  const [feedback, setFeedback] = useState('');
  const request = useRef<AbortController>();
  useEffect(() => () => request.current?.abort(), []);
  async function read() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 4500);
    setReading(true);
    setFeedback('');
    try {
      const result = await readHomepage(client.website, controller.signal);
      setValue(result.text);
      setSource(result.source);
      draft?.({ ...client, evidence: result.text, source: result.source });
      setFeedback('Homepage excerpt added. Review it for details relevant to the client’s needs.');
    } catch {
      setFeedback('The browser could not read the public homepage. Describe the task or paste an excerpt below.');
    } finally {
      clearTimeout(timeout);
      request.current = undefined;
      setReading(false);
    }
  }
  return <form className="form-stack" onSubmit={e => {
    e.preventDefault();
    const evidence = value.trim();
    if (!evidence) { setProblem('Describe the task or paste a short excerpt.'); return; }
    apply({ ...client, evidence, source: source || 'Context supplied by the agency' });
  }}>
    <p className="muted">There’s no verified reading of {websiteHost(client.website) || 'the client’s site'} yet. Give us one task the client needs help with.</p>
    {readableHomepage(client.website) && <button type="button" className="secondary" disabled={reading} onClick={() => void read()}>{reading ? 'Reading homepage…' : 'Try reading the public homepage'}</button>}
    {feedback && <p role="status">{feedback}</p>}
    <label>Business context<textarea maxLength={4000} rows={4} value={value} onChange={e => { setValue(e.target.value); setSource(undefined); draft?.({ ...client, evidence: e.target.value, source: undefined }); }} disabled={reading} placeholder="e.g. Their team spends hours qualifying inbound leads and booking appointments."/></label>
    {problem && <p role="alert">{problem}</p>}
    <button className="primary" disabled={reading}>Find the best fit <Search size={17}/></button>
  </form>;
}

export function Match({ client, select, amend }: { client: Client; select: (t: Solution) => void; amend: () => void }) {
  const [best, ...others] = matchClient(client);
  const url = clientLink(client.website);
  if (!best) return <div className="form-stack"><h2>No supported match yet</h2><p className="muted">The context available doesn’t establish a fit for the seven solutions. Add a more specific task, or keep the client for later.</p><button className="primary" onClick={amend}>Refine client context</button></div>;
  return <div className="match-wrap">
    <div className="fit-line"><Sparkles size={16}/> Strongest supported match</div>
    <h2>{best.name}</h2><p>{best.problem}</p>
    <div className="evidence"><strong>Why it fits {client.name}</strong><p>{client.evidence || 'The website uses a myshopify.com hostname. Confirm catalogue access and the merchant’s need before quoting.'}</p><small>{client.source || 'Website hostname supplied by the agency'}</small></div>
    <p><strong>What to measure</strong><br/>{best.value}</p>
    <details><summary>Prerequisites and limitations</summary><p>{best.prerequisite} {best.limitation}</p></details>
    {others.length > 0 && <details><summary>Other supported options ({others.length})</summary>{others.map(t => <button className="secondary" key={t.id} onClick={() => select(t)}>{t.name} <ArrowUpRight size={15}/></button>)}</details>}
    <div className="inline-actions"><button className="primary" onClick={() => select(best)}>Try the interactive preview <ArrowRight size={18}/></button>{url && <a className="text-button" href={url} target="_blank" rel="noreferrer">Client website <ArrowUpRight size={14}/></a>}</div>
  </div>;
}

export function Onboard({ draft, update, save }: { draft: Draft; update: (d: Draft) => void; save: (d: Draft, estimate: Estimate | undefined, simulated: boolean) => void }) {
  const t = solutionById(draft.templateId);
  const step = stepFor[draft.stage];
  function stage(next: Draft['stage']) { update({ ...draft, stage: next }); }
  function accept(client: Client) {
    update({ ...draft, client, stage: matchClient(client).length || client.evidence ? 'match' : 'context', estimate: draft.client.name !== client.name || draft.client.evidence !== client.evidence ? undefined : draft.estimate });
  }
  function select(solution: Solution) {
    update({ ...draft, stage: 'preview', templateId: solution.id, estimate: draft.templateId === solution.id ? draft.estimate : undefined });
  }
  if (draft.stage === 'entry') return <main className="welcome">
    <div className="welcome-copy"><h1>Find your next<br className="desktop"/> client opportunity.</h1>
    <p>Start with a client you already know. Try a working sample and see what it could earn your agency.</p>
    <button className="primary" onClick={() => stage('client')}>Find a client opportunity <ArrowRight size={19}/></button></div>
    <div className="welcome-visual"><Preview t={solutionById('leads')!} share={false}/></div>
  </main>;
  return <main className={'onboard ' + (draft.stage === 'preview' ? 'wide' : '')}>
    <nav className="stepper" aria-label="Onboarding progress">{steps.map((label, index) => <span key={label} aria-current={index === step ? 'step' : undefined} className={index <= step ? 'reached' : ''}>{label}</span>)}</nav>
    <section className="onboard-content" key={draft.stage}>
      <button className="text-button back" onClick={() => {
        const previous: Record<Draft['stage'], Draft['stage']> = { entry: 'entry', client: 'entry', context: 'client', match: 'context', preview: 'match', estimate: 'preview', save: t ? 'estimate' : 'match' };
        stage(previous[draft.stage]);
      }}><ChevronLeft size={16}/> Back</button>
      {draft.stage === 'client' && <><h1>Who do you already work with?</h1><ClientForm client={draft.client} apply={accept} draft={client => update({ ...draft, client })} sample/></>}
      {draft.stage === 'context' && <><h1>What does {draft.client.name} need help with?</h1><ClientContext client={draft.client} apply={client => update({ ...draft, client, stage: 'match' })} draft={client => update({ ...draft, client })}/></>}
      {draft.stage === 'match' && <><h1>An opportunity for {draft.client.name}</h1><Match client={draft.client} select={select} amend={() => stage('context')}/>{!matchClient(draft.client).length && <button className="text-button" onClick={() => update({ ...draft, stage: 'save', templateId: '', estimate: undefined })}>Save client for later</button>}</>}
      {draft.stage === 'preview' && t && <><h1>Try what you could sell</h1><Preview key={t.id} t={t} client={draft.client}/><button className="primary" onClick={() => stage('estimate')}>See what you could earn <ArrowRight size={18}/></button></>}
      {draft.stage === 'estimate' && t && <><h1>What could this earn?</h1><Economics t={t} c={configDefaults()} estimate={draft.estimate ?? defaults(t)} change={estimate => update({ ...draft, estimate })}/><button className="primary" onClick={() => stage('save')}>Save {draft.client.name} to your workspace <ArrowRight size={18}/></button></>}
      {draft.stage === 'save' && <><h1>Keep your work</h1><p className="muted">{t ? t.name + ' and its estimate will be saved with ' : 'Save '}{draft.client.name}. This workspace stays in this browser.</p><form className="form-stack" onSubmit={e => { e.preventDefault(); save(draft, draft.estimate, false); }}>
        <label>Agency name (optional)<input maxLength={100} placeholder="My agency" value={draft.agency} onChange={e => update({ ...draft, agency: e.target.value })}/></label>
        <div className="inline-actions"><button className="primary">Save and open workspace <ArrowRight size={18}/></button><button type="button" className="secondary" onClick={() => save(draft, draft.estimate, true)}>Simulate Google sign-in</button></div>
        <small className="muted">The Google action is a local simulation and opens the same workspace. It requests no account details.</small>
      </form></>}
    </section>
  </main>;
}
export { blankDraft, blankClient };
