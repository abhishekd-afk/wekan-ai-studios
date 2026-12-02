import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowUpRight, ChevronLeft, Search, Sparkles } from 'lucide-react';
import { solutionById, type Solution } from './catalogue';
import { DemoField } from './DemoField';
import { Economics } from './Economics';
import { blankClient, blankDraft, clientLink, configDefaults, defaults, matchClient, websiteHost, type Client, type Draft, type Estimate } from './model';
import { Preview } from './Preview';
import { readableHomepage, readHomepage } from './website';

const exampleName = 'Maple & Main Salon';
const exampleWebsite = 'mapleandmain.example';
const exampleNeed = 'The salon misses calls for haircut appointments when everyone is with a client. They want visitors to book an appointment on the website.';
const steps = ['Client', 'Try it', 'Estimate', 'Sign up'];
const stepFor = { entry: -1, client: 0, context: 0, match: 1, preview: 1, estimate: 2, save: 3 };

export function ClientForm({ client, apply, draft }: { client: Client; apply: (c: Client) => void; draft?: (c: Client) => void }) {
  const [error, setError] = useState('');
  const [name, setName] = useState(client.name);
  const [website, setWebsite] = useState(client.website);
  function setClientName(name: string) {
    setName(name);
    draft?.({ ...client, name });
  }
  function setClientWebsite(website: string) {
    setWebsite(website);
    const sameHost = websiteHost(website.trim()) === websiteHost(client.website.trim());
    draft?.({ ...client, website, evidence: sameHost ? client.evidence : '', source: sameHost ? client.source : undefined });
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    const host = websiteHost(website.trim());
    if (!name.trim() || !host) {
      setError('Enter a client name and a website, such as example.com.');
      return;
    }
    const sample = host === exampleWebsite && name.trim().toLowerCase() === exampleName.toLowerCase();
    const keepContext = host === websiteHost(client.website.trim());
    apply({ ...client, name: name.trim(), website: website.trim(),
      evidence: sample ? exampleNeed : keepContext ? client.evidence : '',
      source: sample ? 'Fictional salon example' : keepContext ? client.source : undefined });
  }
  return <form onSubmit={submit} className="form-stack">
    <DemoField label="Client name" fill={() => setClientName(exampleName)}><input required maxLength={100} value={name} onChange={e => setClientName(e.target.value)} placeholder={exampleName}/></DemoField>
    <DemoField label="Client website" fill={() => setClientWebsite(exampleWebsite)}><input required maxLength={300} value={website} onChange={e => setClientWebsite(e.target.value)} placeholder={exampleWebsite} inputMode="url"/></DemoField>
    {error && <p role="alert">{error}</p>}
    <button className="primary">Find opportunities <ArrowRight size={18}/></button>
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
  function changeContext(text: string, provenance?: string) {
    setValue(text);
    setSource(provenance);
    draft?.({ ...client, evidence: text, source: provenance });
  }
  async function read() {
    if (request.current) return;
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 4500);
    setReading(true);
    setFeedback('');
    try {
      const result = await readHomepage(client.website, controller.signal);
      changeContext(result.text, result.source);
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
    <DemoField label="Business context" disabled={reading} fill={() => changeContext('They miss requests while serving customers and want visitors to book an appointment online.', 'Example context added by the agency')}><textarea maxLength={4000} rows={4} value={value} onChange={e => changeContext(e.target.value)} disabled={reading} placeholder="e.g. They miss booking requests when everyone is busy."/></DemoField>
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
  const content = useRef<HTMLElement>(null);
  useEffect(() => {
    const heading = content.current?.querySelector('h1');
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
      window.scrollTo({ top: 0 });
    }
  }, [draft.stage]);
  function stage(next: Draft['stage']) { update({ ...draft, stage: next }); }
  function find(client: Client, fallback: 'context' | 'match') {
    const [best] = matchClient(client);
    update({ ...draft, client, stage: best ? 'preview' : fallback, templateId: best?.id ?? '',
      estimate: best?.id === draft.templateId ? draft.estimate : undefined });
  }
  function select(solution: Solution) {
    update({ ...draft, stage: 'preview', templateId: solution.id, estimate: draft.templateId === solution.id ? draft.estimate : undefined });
  }
  if (draft.stage === 'entry') return <main className="welcome">
    <div className="welcome-copy"><h1>Find your next<br className="desktop"/> client opportunity.</h1>
    <p>Start with one client. See what you could sell them and what you could charge.</p>
    <button className="primary" onClick={() => stage('client')}>Find a client opportunity <ArrowRight size={19}/></button></div>
    <div className="welcome-visual"><Preview t={solutionById('leads')!} client={{ id: '', name: exampleName, website: '', evidence: exampleNeed }} share={false} simple/></div>
  </main>;
  return <main className={'onboard ' + (draft.stage === 'preview' ? 'wide' : '')}>
    <nav className="stepper four-steps" aria-label="Onboarding progress">{steps.map((label, index) => <span key={label} aria-current={index === step ? 'step' : undefined} className={index <= step ? 'reached' : ''}>{label}</span>)}</nav>
    <section className="onboard-content" key={draft.stage} ref={content}>
      <button className="text-button back" onClick={() => {
        const previous: Record<Draft['stage'], Draft['stage']> = { entry: 'entry', client: 'entry', context: 'client', match: 'context', preview: draft.client.source === 'Fictional salon example' || !draft.client.evidence ? 'client' : 'context', estimate: 'preview', save: t ? 'estimate' : 'match' };
        stage(previous[draft.stage]);
      }}><ChevronLeft size={16}/> Back</button>
      {draft.stage === 'client' && <><h1>Add a client</h1><p className="muted">Use a real client or fill each field with the salon example.</p><ClientForm client={draft.client} apply={client => find(client, 'context')} draft={client => update({ ...draft, client })}/></>}
      {draft.stage === 'context' && <><h1>What does {draft.client.name} need help with?</h1><ClientContext client={draft.client} apply={client => find(client, 'match')} draft={client => update({ ...draft, client })}/></>}
      {draft.stage === 'match' && <><h1>An opportunity for {draft.client.name}</h1><Match client={draft.client} select={select} amend={() => stage('context')}/>{!matchClient(draft.client).length && <button className="text-button" onClick={() => update({ ...draft, stage: 'save', templateId: '', estimate: undefined })}>Save client for later</button>}</>}
      {draft.stage === 'preview' && t && <>
        <h1>{draft.client.source === 'Fictional salon example' ? 'Book a haircut online' : 'Try a solution for ' + draft.client.name}</h1>
        <p className="muted preview-intro">{draft.client.source === 'Fictional salon example' ? 'Maple & Main misses booking calls when the stylists are busy. Try booking as a customer.' : t.promise}</p>
        <Preview key={t.id} t={t} client={draft.client} simple/>
        <button className="primary" onClick={() => stage('estimate')}>See the estimate <ArrowRight size={18}/></button>
        <details><summary>Why this fits</summary><p>{draft.client.evidence || 'The website uses a Shopify-owned hostname. Confirm the client’s needs and catalogue access.'}</p>{draft.client.source && <small className="muted">{draft.client.source}</small>}<p>{t.prerequisite}</p>{matchClient(draft.client).filter(option => option.id !== t.id).map(option => <button type="button" className="secondary" key={option.id} onClick={() => select(option)}>{option.name}</button>)}</details>
      </>}
      {draft.stage === 'estimate' && t && <><h1>What could you charge?</h1><Economics t={t} c={configDefaults()} estimate={draft.estimate ?? defaults(t)} change={estimate => update({ ...draft, estimate })} simple/><button className="primary" onClick={() => stage('save')}>Save and set up your workspace <ArrowRight size={18}/></button></>}
      {draft.stage === 'save' && <><h1>Create your workspace</h1><p className="muted">{t ? 'Keep the preview and estimate for ' : 'Keep the client record for '}{draft.client.name}.</p><form className="form-stack signup-form" onSubmit={e => { e.preventDefault(); save(draft, draft.estimate, true); }}>
        <DemoField label="Agency name (optional)" fill={() => update({ ...draft, agency: 'Juniper Studio' })}><input maxLength={100} placeholder="Juniper Studio" value={draft.agency} onChange={e => update({ ...draft, agency: e.target.value })}/></DemoField>
        <button className="primary" aria-describedby="signup-detail">Sign up with Google <span className="demo-tag">Demo</span></button>
        <small id="signup-detail" className="muted">This simulates sign-up in your browser. It does not contact Google or send an analytics event to an external service.</small>
        <button type="button" className="text-button" onClick={() => save(draft, draft.estimate, false)}>Save locally as a guest</button>
      </form></>}
    </section>
  </main>;
}
export { blankDraft, blankClient };
