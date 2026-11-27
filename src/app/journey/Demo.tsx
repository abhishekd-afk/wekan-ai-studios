import { useEffect, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Send } from 'lucide-react';
import { useStore } from '../../lib/store';
import { go } from '../../lib/router';
import { journeyLink } from '../../lib/journey';
import { templateById } from '../../lib/templates';
import { Button } from '../../ui';
import type { Proposal, Template } from '../../lib/types';
import { cardText, scriptFor } from '../Walkthrough';
import { NotFound } from '../NotFound';

type Line = { who: 'u' | 'a' | 'tool' | 'sys'; text: string; card?: string };

/** A clickable, client-specific simulation of the solution. Sample data only — clearly labelled. */
export function DemoApp({ t, client, context, compact }: { t: Template; client: string; context: string; compact?: boolean }) {
  const { steps, productCards } = scriptFor(t, context);
  const fill = (x: string) => x.replaceAll('{client}', client);
  const [lines, setLines] = useState<Line[]>([]); const [q, setQ] = useState(''); const [run, setRun] = useState(-1);
  useEffect(() => { setLines([]); setRun(-1); }, [t.id, client]);
  const kind = t.walkthrough.kind;
  const prompts = steps.filter(x => x.user).map(x => fill(x.user!));
  const reply = (text: string) => {
    const step = steps.find(x => x.user && fill(x.user) === text) ?? steps.find(x => x.user && fill(x.user).toLowerCase().split(/\W+/).filter(w => w.length > 4).some(w => text.toLowerCase().includes(w)));
    const out: Line[] = [{ who: 'u', text }];
    if (kind === 'integration' || kind === 'app') out.push({ who: 'tool', text: `${client.toLowerCase().replace(/[^a-z]+/g, '_')}.${t.id.includes('crm') ? 'update_deal' : t.id.includes('status') ? 'get_status' : 'query'}()` });
    const careful = t.id === 'enquiry-assistant' || t.id === 'knowledge-mcp';
    if (careful && /\b(fee|fees|cost|price|how much|advice|should i|guarantee|win)\b/i.test(text)) out.push({ who: 'a', text: `I can’t quote fees or give legal advice. A ${client} professional reviews your request and sends a service proposal with the fees. Shall I start a request?`, card: 'request' });
    else if (careful && /[¿áéíóñ]|\b(necesito|ofrecen|abogado|hola)\b/i.test(text)) out.push({ who: 'a', text: `(Demo) Spanish answers are an optional capability still to be confirmed with ${client}. In the live assistant this reply would be in Spanish.` });
    else if (/person|human|staff|agent|lawyer/i.test(text)) out.push({ who: 'a', text: `This preview shows how the request would be handed to the ${client} team. Nothing was sent.`, card: 'handoff' });
    else if (step) out.push({ who: 'a', text: fill(step.reply), card: step.card });
    else out.push({ who: 'a', text: `In this demo I can answer questions like: “${prompts[0] ?? 'Show me how it works'}”. The real solution answers from ${client}’s own data.` });
    setLines(l => [...l, ...out]); setQ('');
  };
  useEffect(() => {
    if (run < 0 || run >= steps.length) return;
    const id = setTimeout(() => { setLines(l => [...l, { who: 'sys', text: fill(steps[run].reply), card: steps[run].card }]); setRun(r => r + 1); }, 700);
    return () => clearTimeout(id);
  }, [run, steps.length]); // eslint-disable-line
  const title = kind === 'integration' ? `MCP client preview · ${client}` : kind === 'automation' ? `${client} · automation` : kind === 'app' ? `${client} portal` : `${client} website assistant`;
  return <div className="demo-app" aria-label={`Interactive demo for ${client}`}>
    <div className="demo-top"><span className="dots"><i /><i /><i /></span><span>{title}</span><span style={{ marginLeft: 'auto' }} className="tag-plain">Simulated · sample data</span></div>
    <div className="demo-body" style={compact ? { minHeight: 180 } : undefined}>
      {!lines.length && <p className="muted" style={{ fontSize: 13.5 }}>{kind === 'automation' ? 'Run the automation on a sample item to see each step.' : 'Try a question below, or type your own.'}</p>}
      {lines.map((l, i) => l.who === 'tool' ? <span key={i} className="demo-tool">→ {l.text}</span>
        : l.who === 'sys' ? <div key={i} className="item" style={{ border: '1px solid var(--border)', borderRadius: 10 }}><span className="item-icon">{i + 1}</span><span className="item-text"><strong>{l.text}</strong>{l.card && cardText[l.card] && <small>{cardText[l.card]}</small>}</span></div>
        : <div key={i} className={`demo-msg ${l.who}`}>{l.text}
          {l.card === 'products' && <div className="demo-cards">{productCards.map(pc => <div key={pc}><div className="ph" />{pc}</div>)}</div>}
          {l.card && l.card !== 'products' && cardText[l.card] && <div className="demo-cards" style={{ gridTemplateColumns: '1fr' }}><div>{cardText[l.card]}</div></div>}</div>)}
    </div>
    <div className="demo-input">
      {kind === 'automation' ? <><Button size="sm" variant="primary" icon={<Play size={13} />} disabled={run >= 0 && run < steps.length} onClick={() => { setLines([]); setRun(0); }}>Run with a sample item</Button>{lines.length > 0 && <Button size="sm" variant="ghost" icon={<RotateCcw size={13} />} onClick={() => { setLines([]); setRun(-1); }}>Reset</Button>}</>
        : <>{prompts.map(x => <button key={x} onClick={() => reply(x)}>{x}</button>)}{(t.id === 'enquiry-assistant') && <button onClick={() => reply('How much would a work visa cost?')}>How much would a work visa cost?</button>}<button onClick={() => reply('Can I talk to a person?')}>Can I talk to a person?</button>
          <form className="row" style={{ flex: '1 1 100%' }} onSubmit={e => { e.preventDefault(); if (q.trim()) reply(q.trim()); }}><input className="input" value={q} onChange={e => setQ(e.target.value)} placeholder="Type a question…" aria-label="Demo question" /><Button size="sm" type="submit" aria-label="Send"><Send size={14} /></Button></form></>}
    </div>
  </div>;
}

/** Playable storyboard: the same script, auto-advancing like a short video. */
export function Storyboard({ t, client, context }: { t: Template; client: string; context: string }) {
  const { steps, productCards } = scriptFor(t, context); const fill = (x: string) => x.replaceAll('{client}', client);
  const [i, setI] = useState(0); const [playing, setPlaying] = useState(false);
  useEffect(() => { if (!playing) return; const id = setInterval(() => setI(n => { if (n + 1 >= steps.length) { setPlaying(false); return n; } return n + 1; }), 2600); return () => clearInterval(id); }, [playing, steps.length]);
  const st = steps[i];
  return <div className="demo-app"><div className="demo-top"><span>Walkthrough · {i + 1} of {steps.length}</span><span style={{ marginLeft: 'auto' }} className="tag-plain">Storyboard — not a recorded video</span></div>
    <div className="demo-body" style={{ minHeight: 170 }}>
      {st.user && <div className="demo-msg u">{fill(st.user)}</div>}
      <div className={st.user ? 'demo-msg a' : 'item'}>{fill(st.reply)}{st.card === 'products' && <div className="demo-cards">{productCards.map(pc => <div key={pc}><div className="ph" />{pc}</div>)}</div>}</div>
    </div>
    <div className="demo-input"><Button size="sm" variant="secondary" icon={playing ? <Pause size={13} /> : <Play size={13} />} onClick={() => { if (!playing && i + 1 >= steps.length) setI(0); setPlaying(!playing); }}>{playing ? 'Pause' : 'Play'}</Button>
      <div className="step-dots" style={{ alignSelf: 'center' }}>{steps.map((_, n) => <i key={n} className={n === i ? 'on' : n < i ? 'done' : ''} />)}</div></div>
  </div>;
}

/** Shareable local demo link: #/<scenario>/demo/<proposalId>. Opens in this browser only — not publicly hosted. */
export function DemoPage({ id }: { id: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === id && x.orgId === s.session.orgId);
  if (!p) return <div className="content"><NotFound what="demo" back="clients" /></div>;
  const c = s.clients.find(x => x.id === p.clientId)!; const t = templateById(p.templateId);
  return <div style={{ minHeight: '100vh', background: 'var(--bg)' }}>
    <div className="present-bar no-print"><Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => history.length > 1 ? history.back() : go(journeyLink(p as Proposal, 'proposal', 'demo'))}>Back</Button><span className="muted">Demo for {c.name} · simulated with sample data</span><span /></div>
    <div style={{ maxWidth: 820, margin: '0 auto', padding: '32px 20px', display: 'grid', gap: 18 }}>
      <h1 style={{ fontSize: 28, fontWeight: 600, letterSpacing: '-.03em' }}>{t?.name ?? p.title}</h1>
      <p className="muted">{p.outcome}</p>
      {t ? <DemoApp t={t} client={c.name} context={`${c.description} ${c.industry}`} /> : <p className="muted">Custom solutions don’t have a demo yet.</p>}
    </div>
  </div>;
}
