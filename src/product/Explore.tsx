import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Database, Eye, Lightbulb, MessageCircleQuestion, X } from 'lucide-react';
import { enabledCapabilities, framingFor, requiredIntegrations, type Template } from './catalogue';
import { SolutionDiagram, type View } from './Diagram';
import { findingsFor, sourceLabel } from './discovery';
import { BusinessChange } from './Experience';
import { baseFacts, rankedFor, type Client } from './model';
import { Ask, Understand } from './Opportunity';
import { signalFor, storyFor } from './story';
import { Disclosure } from './ui';

type Props = {
  open: boolean; onClose: () => void; onExplored?: () => void; client: Client; t: Template; caps: string[]; onCaps: (ids: string[]) => void;
  problem?: string; rules?: Record<string, number>; onAlternative?: (id: string) => void;
};


/**
 * “Why this solution?”: an interactive explainer, opened from the opportunities screen. The opportunity, why it may fit, what
 * changes, how it works as a business journey and as technical architecture, then requirements and questions. The assistant
 * answers only from this solution’s configuration, and any change it suggests is a button the agency presses.
 */
export function Explore({ open, onClose, onExplored, client, t, caps, onCaps, problem, onAlternative }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [assistant, setAssistant] = useState(false);
  const read = useRef(false);
  const markRead = () => { if (!read.current) { read.current = true; onExplored?.(); } };
  const [view, setView] = useState<View>('business');
  const [opened, setOpened] = useState<string[]>([]);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) { setAssistant(false); read.current = false; d.showModal(); }
    if (!open && d.open) d.close();
  }, [open]);
  const { all, recommended } = useMemo(() => rankedFor(client), [client]);
  const match = all.find(m => m.template.id === t.id);
  const frame = framingFor(t, caps);
  const story = storyFor(t, caps);
  const needed = requiredIntegrations(t, caps);
  const enabled = enabledCapabilities(t, caps);
  const toggleCap = (id: string, on: boolean) => onCaps(on ? [...new Set([...caps, id])] : caps.filter(x => x !== id));
  const observed = (client.findings ?? findingsFor(baseFacts(client))).slice(0, 2);
  const reasons = (match?.reasons ?? []).filter((e, i, a) => a.findIndex(x => x.label === e.label) === i).slice(0, 3);

  return <dialog ref={ref} className="xo why" aria-labelledby="xo-title" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === ref.current) onClose(); }}>
    {open && <div className={'xo-inner' + (assistant ? ' with-assistant' : '')} style={{ ['--hue' as string]: t.hue }}>
      <header className="xo-head">
        <div><small>Why this solution?</small><h2 id="xo-title">{frame.name} for {client.name}</h2></div>
        <button type="button" className={'btn-ghost sm' + (assistant ? ' on' : '')} aria-pressed={assistant} onClick={() => { setAssistant(!assistant); markRead(); }}><MessageCircleQuestion size={15} aria-hidden="true"/> Ask about this solution</button>
        <button type="button" className="icon-btn" aria-label="Close" title="Close" onClick={onClose}><X size={18}/></button>
      </header>
      <div className="xo-body" ref={body}>
        <article className="xo-article" onScroll={e => { if (e.currentTarget.scrollTop > 120) markRead(); }}>
          <section className="why-hero" id="why-opp" aria-labelledby="why-opp-h">
            <small className="why-kicker">The business opportunity</small>
            <h3 id="why-opp-h">{signalFor(t, caps, client.name)}</h3>
            <p>{problem || frame.problem}</p>
            <p className="xo-fine">A possibility to discuss, not something {client.name} has said or asked for.</p>
          </section>

          <section className="xo-sec" id="why-fit" aria-labelledby="why-fit-h">
            <h3 id="why-fit-h">Why it may fit {client.name}</h3>
            <div className="why-split">
              <div>
                <h4><Eye size={14} aria-hidden="true"/> What the website shows</h4>
                {observed.length ? <ul className="why-obs">{observed.map(f => <li key={f.text}><strong>{f.title ?? f.text}</strong>{f.title && <span>{f.text}</span>}<small>{f.url ? <a href={f.url} target="_blank" rel="noreferrer noopener">{f.source}</a> : f.source}</small></li>)}</ul>
                  : <p className="xo-fine">Nothing was read from the website. The opportunity rests on what you added.</p>}
              </div>
              <div>
                <h4><Lightbulb size={14} aria-hidden="true"/> What we infer</h4>
                {reasons.length ? <ul className="why-reasons">{reasons.map((e, i) => <li key={i}><strong>{e.label}</strong><small>{sourceLabel(e, client.site)}</small></li>)}</ul>
                  : <p className="muted">No strong signal on the website. Confirm the need with {client.name} first.</p>}
                <p className="xo-fine">Inferences, not confirmed requirements. They become requirements only once {client.name} confirms them.</p>
              </div>
            </div>
          </section>

          <section className="xo-sec" id="why-change" aria-labelledby="why-change-h">
            <h3 id="why-change-h">What changes for the business</h3>
            <p className="xo-lede">{story.actor}. In an illustrative conventional process, the work takes several hand-offs; with the {frame.name} it arrives ready for a person to act on.</p>
            <BusinessChange story={story} name={frame.name}/>
            <dl className="why-facts">
              <div><dt>What starts it</dt><dd>{story.trigger}</dd></div>
              <div><dt>What it produces</dt><dd>{story.artifact}</dd></div>
              <div><dt>What runs</dt><dd>{story.logic}</dd></div>
            </dl>
          </section>

          <section className="xo-sec why-wide" id="why-how" aria-labelledby="why-how-h">
            <h3 id="why-how-h">How the solution works</h3>
            <p className="xo-lede">{view === 'business' ? frame.outcome : 'An AI assistant calls tools on an MCP server hosted on NitroStack; each tool reaches one connected system with only the access it needs.'}</p>
            <SolutionDiagram t={t} caps={caps} clientName={client.name} view={view} onView={setView} onToggle={toggleCap} artifact={story.artifact}/>
          </section>

          <section className="xo-sec why-more" id="why-req" aria-labelledby="why-req-h">
            <h3 id="why-req-h">Requirements, integrations and limitations</h3>
            <Disclosure title="Systems it connects to" open>
              <ul className="sys-grid">{needed.map(i => <li key={i.id} className="on"><Database size={15} aria-hidden="true"/><div><strong>{i.name}</strong><small>{i.examples}</small><small className="scope">Access: {i.scope}</small></div></li>)}</ul>
              <ul className="plain">{t.prerequisites.map(x => <li key={x}>{x}</li>)}</ul>
            </Disclosure>
            <Disclosure title="Customization">
              <ul className="cap-toggles">{t.capabilities.filter(c => !c.core).map(c => { const on = enabled.some(e => e.id === c.id); return <li key={c.id}><button type="button" role="switch" aria-checked={on} className={'cap-switch' + (on ? ' on' : '')} onClick={() => toggleCap(c.id, !on)}><span className="knob" aria-hidden="true"/>{c.name}</button><small>{c.detail}</small></li>; })}</ul>
            </Disclosure>
            <Disclosure title="Limitations"><ul className="plain">{t.limitations.map(x => <li key={x}>{x}</li>)}</ul><p className="muted">{story.human}</p></Disclosure>
          </section>

          <section className="xo-sec why-more" id="why-faq" aria-labelledby="why-faq-h">
            <h3 id="why-faq-h">Frequently asked questions</h3>
            <Understand client={client} t={t} caps={caps} toggleCap={toggleCap} opened={opened} onOpen={id => setOpened(o => [...new Set([...o, id])])} only={['does', 'mcp', 'effort']}/>
          </section>
          <footer className="why-foot"><button type="button" className="btn-ghost" onClick={() => { markRead(); onClose(); }}><ArrowLeft size={16} aria-hidden="true"/> Back to opportunities</button></footer>
        </article>
        {assistant && <aside className="xo-assistant" aria-label="Ask about this solution">
          <header><strong>Ask about this solution</strong><button type="button" className="icon-btn" aria-label="Close assistant" title="Close assistant" onClick={() => setAssistant(false)}><X size={15}/></button></header>
          <p className="xo-fine">Answers come from this solution’s configuration. Suggested changes apply only when you press them.</p>
          <Ask client={client} t={t} caps={caps} toggleCap={toggleCap} alternatives={recommended.filter(m => m.template.id !== t.id)} value="" onAsked={() => undefined} onAlternative={onAlternative && (id => { onClose(); onAlternative(id); })}/>
        </aside>}
      </div>
    </div>}
  </dialog>;
}
