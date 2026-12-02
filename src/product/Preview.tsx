import { useState } from 'react';
import { ArrowUpRight, Check, CirclePlay, ExternalLink, RotateCcw } from 'lucide-react';
import { sampleInteraction, type Solution } from './catalogue';
import { clientLink, type Client } from './model';

export function previewHref(t: Solution, enhanced = true) {
  return '#/preview/' + t.id + (enhanced ? '' : '/base');
}

export function Preview({ t, client, enhanced = true, share = true, simple = false }: { t: Solution; client?: Client; enhanced?: boolean; share?: boolean; simple?: boolean }) {
  const [choice, setChoice] = useState<number | null>(null);
  const [resolved, setResolved] = useState(false);
  const [guided, setGuided] = useState(false);
  const [status, setStatus] = useState('');
  const scenario = choice === null ? null : sampleInteraction(t, choice, enhanced);
  const url = client && !client.website.endsWith('.example') && clientLink(client.website);
  function select(index: number) {
    setChoice(index);
    setResolved(false);
  }
  function reset() {
    setChoice(null);
    setResolved(false);
    setGuided(false);
    setStatus('');
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(new URL(previewHref(t, enhanced), location.href).href);
      setStatus('Local sample link copied.');
    } catch {
      setStatus('Open the sample link and copy the address from your browser.');
    }
  }
  return <section className={'sample sample-' + t.id + (simple ? ' sample-simple' : '')} aria-label="Interactive solution preview">
    <header className="sample-head"><span className="sample-dots" aria-hidden="true"><i/><i/><i/></span><strong>{client?.name || 'Sample client'}</strong><span className="spacer"/>{url && <a href={url} target="_blank" rel="noreferrer" aria-label="Open client website"><ExternalLink size={15}/></a>}<span>Local preview</span></header>
    <div className="sample-body">
      <div className="sample-mark" aria-hidden="true"><span/><span/><span/></div>
      <div><h3>{simple && t.id === 'leads' ? 'Appointment booking' : t.name}</h3>{!simple && <p>{t.surface}</p>}</div>
      {guided && <p className="guide">Walkthrough · {resolved ? '3 of 3 · Review the outcome' : scenario ? '2 of 3 · Try the next action' : '1 of 3 · Choose a sample request'}</p>}
      <div className="conversation" aria-live="polite">
        {scenario ? <>
          <p className="request">{scenario.prompt}</p>
          <p className="reply">{scenario.result}</p>
          {t.id === 'shopify' && <div className="products"><div><span>Trail 16</span><b>16 L · $69</b></div><div><span>Ridge 22</span><b>22 L · $95</b></div></div>}
          {resolved && <p className="reply result"><Check size={16}/>{scenario.outcome}</p>}
        </> : <p className="reply">{simple && t.id === 'leads' ? 'Hi! How can we help?' : 'Choose a sample request to see how the solution responds.'}</p>}
      </div>
      {scenario ? <div className="inline-actions">
        {!resolved && scenario.actionAvailable && <button className="small" onClick={() => setResolved(true)}>{scenario.next} <ArrowUpRight size={14}/></button>}
        {!scenario.actionAvailable && <p className="muted">{t.option} is disabled in this configuration.</p>}
        <button className="text-button" onClick={() => {setChoice(null); setResolved(false);}}><RotateCcw size={14}/> Try another request</button>
      </div> : <div className="example-actions">{t.scenarios.map((item, index) => <button key={item.prompt} onClick={() => select(index)}>{item.prompt}<ArrowUpRight size={14}/></button>)}</div>}
    </div>
    <footer className="sample-foot">
      <button className="text-button" onClick={() => { reset(); setGuided(true); }}><CirclePlay size={16}/> Guided walkthrough</button>
      {share && <details><summary>Share local sample</summary><p>Works where this server is reachable. The link contains no client details.</p><a href={previewHref(t, enhanced)} target="_blank" rel="noreferrer">Open sample <ArrowUpRight size={14}/></a><button className="text-button" onClick={copy}>Copy link</button><span role="status">{status}</span></details>}
    </footer>
  </section>;
}
