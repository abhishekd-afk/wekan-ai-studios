import { ArrowLeft, Printer } from 'lucide-react';
import { useStore } from '../lib/store';
import { go } from '../lib/router';
import { defaultSlides, journeyLink } from '../lib/journey';
import { Button } from '../ui';
import { SlideView } from './journey/Proposal';
import { NotFound } from './NotFound';

/** Client view of the presentation: every visible slide, print-ready. Agency costs and margins never render here. */
export function Presentation({ id }: { id: string }) {
  const s = useStore(); const p = s.proposals.find(x => x.id === id && x.orgId === s.session.orgId);
  if (!p) return <div className="content"><NotFound what="proposal" back="clients" /></div>;
  const c = s.clients.find(x => x.id === p.clientId)!;
  const slides = (p.journey?.slides ?? defaultSlides(s, p)).filter(x => !x.hidden);
  return <div className="present" style={{ background: 'var(--bg)', minHeight: '100vh' }}>
    <div className="present-bar no-print"><Button variant="ghost" icon={<ArrowLeft size={15} />} onClick={() => history.length > 1 ? history.back() : go(journeyLink(p, 'proposal', 'presentation'))}>Back</Button>
      <span className="muted">Client view for {c.name} · your costs and margins are hidden</span>
      <Button variant="primary" icon={<Printer size={15} />} onClick={() => print()}>Print or save as PDF</Button></div>
    <div className="present-slides" style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 20px 80px', display: 'grid', gap: 28 }}>
      {slides.map(sl => <div key={sl.id} className="deck-stage" style={{ breakInside: 'avoid', ['--deck' as string]: p.journey?.brand?.accent ?? '#2563eb' }}><SlideView p={p} slide={sl} /></div>)}
    </div>
  </div>;
}
