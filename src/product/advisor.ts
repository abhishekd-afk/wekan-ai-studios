import { buildHours, callsPerUnit, enabledCapabilities, requiredIntegrations, type Template } from './catalogue';
import type { Match } from './discovery';
import { economics, type Estimate } from './pricing';
import { journeyFor } from './story';

/**
 * A scripted helper for the opportunity page. It answers only from the template specification and
 * what was found about the client; it is not a language model and says so when it can't help.
 * Changes it suggests are proposals: nothing changes until the person applies one.
 */
export type Change = { capability: string; on: boolean };
export type Proposal = { label: string; changes: Change[] };

/** Applies a proposal to whatever the configuration is now, not to the one it was suggested for. */
export const applyChanges = (t: Template, caps: string[], changes: Change[]) => changes.reduce((ids, c) => withCap(t, ids, c.capability, c.on), enabledCapabilities(t, caps).map(c => c.id));
export type AdvisorReply = { text: string; points?: string[]; proposals?: Proposal[]; link?: 'economics' | 'alternative'; alternative?: string };
export type AdvisorContext = { t: Template; caps: string[]; clientName: string; alternatives: Match[]; value: string };

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const withCap = (t: Template, caps: string[], id: string, on: boolean) => {
  const current = enabledCapabilities(t, caps).map(c => c.id);
  return on ? [...new Set([...current, id])] : current.filter(x => x !== id);
};

export type Impact = {
  added: string[]; removed: string[];
  integrationsAdded: string[]; integrationsRemoved: string[];
  journeyChanged: string[];
  hours: [number, number]; tools: [number, number]; calls: [number, number];
  setup: [number, number]; monthly: [number, number]; monthlyCost: [number, number];
};

/** What applying a change would do to the solution, its demo and its economics. */
export function impactOf(t: Template, before: string[], after: string[], estimate: Estimate): Impact {
  const b = enabledCapabilities(t, before), a = enabledCapabilities(t, after);
  const bi = requiredIntegrations(t, before), ai = requiredIntegrations(t, after);
  const eb = economics(t, before, estimate), ea = economics(t, after, estimate);
  const jb = journeyFor(t, before).map(s => s.title), ja = journeyFor(t, after).map(s => s.title);
  return {
    added: a.filter(c => !b.some(x => x.id === c.id)).map(c => c.name),
    removed: b.filter(c => !a.some(x => x.id === c.id)).map(c => c.name),
    integrationsAdded: ai.filter(i => !bi.some(x => x.id === i.id)).map(i => i.name),
    integrationsRemoved: bi.filter(i => !ai.some(x => x.id === i.id)).map(i => i.name),
    journeyChanged: [...ja.filter(s => !jb.includes(s)), ...jb.filter(s => !ja.includes(s)).map(s => 'No longer: ' + lower(s))],
    hours: [buildHours(t, before), buildHours(t, after)],
    tools: [b.length, a.length],
    calls: [callsPerUnit(t, before), callsPerUnit(t, after)],
    setup: [eb.setupPrice, ea.setupPrice],
    monthly: [eb.monthlyPrice, ea.monthlyPrice],
    monthlyCost: [eb.monthlyCost, ea.monthlyCost],
  };
}

/** Suggested questions for this configuration, starting with its most likely objection. */
export function promptsFor(t: Template, caps: string[]) {
  const integration = requiredIntegrations(t, caps).find(i => enabledCapabilities(t, caps).some(c => c.needs === i.id && !c.core)) ?? requiredIntegrations(t, caps)[0];
  const optionalOff = t.capabilities.find(c => !c.core && !enabledCapabilities(t, caps).some(e => e.id === c.id));
  return [
    integration ? `What if my client doesn’t use ${integration.examples.split(/,\s*/)[0]}?` : 'What if they don’t use a calendar?',
    optionalOff ? `What if we add ${lower(optionalOff.name)}?` : 'What can I change?',
    'How long would it take to build?',
    'What could go wrong?',
  ];
}

export function advise(ctx: AdvisorContext, question: string): AdvisorReply {
  const { t, caps, clientName } = ctx;
  const q = question.toLowerCase();
  const enabled = enabledCapabilities(t, caps);
  const optional = t.capabilities.filter(c => !c.core);
  const mentioned = t.integrations.find(i => [i.name, ...i.examples.split(/,\s*/)].some(n => q.includes(n.toLowerCase().split(' ')[0])) || q.includes(i.id));

  if (/(don.?t|doesn.?t|do not|without|no) (use|have)|what if they (don|do not)/.test(q) || (mentioned && /without|no |don/.test(q))) {
    const integration = mentioned ?? requiredIntegrations(t, caps)[0];
    if (!integration) return { text: `This configuration doesn’t depend on any outside system, so ${clientName} doesn’t need one.` };
    const dependent = enabled.filter(c => c.needs === integration.id);
    const named = integration.examples.split(/,\s*/).find(n => q.includes(n.toLowerCase()));
    const others = integration.examples.split(/,\s*/).filter(n => n !== named);
    const optionalDependent = dependent.filter(c => !c.core);
    const points = [
      ...(others.length ? [`Alternative: ${others.join(' or ')} ${others.length > 1 ? 'work' : 'works'} the same way. The provider is chosen when ${clientName} connects it, so nothing else changes.`] : []),
      ...(optionalDependent.length ? [`Or remove ${optionalDependent.map(c => lower(c.name)).join(' and ')}: requests are handed to a person instead.`] : []),
      ...(dependent.some(c => c.core) ? [`${dependent.filter(c => c.core).map(c => c.name).join(' and ')} can’t work without one of: ${integration.examples}.`] : []),
    ];
    return {
      text: dependent.length ? `${dependent.map(c => c.name).join(' and ')} ${dependent.length > 1 ? 'depend' : 'depends'} on a ${lower(integration.name)}.` : `Nothing in this configuration depends on a ${lower(integration.name)}.`,
      points,
      proposals: optionalDependent.length ? [{ label: 'Remove ' + optionalDependent.map(c => lower(c.name)).join(' and '), changes: optionalDependent.map(c => ({ capability: c.id, on: false })) }] : undefined,
    };
  }
  if (/alternativ|instead|other option|something else|what else|other solution/.test(q)) {
    if (!ctx.alternatives.length) return { text: `Nothing else fits ${clientName} as clearly from what we found. You can still browse all seven templates.`, link: 'alternative' };
    return { text: `Other options that fit ${clientName}:`, points: ctx.alternatives.slice(0, 3).map(m => `${m.template.name} — ${m.reasons[0]?.label ?? m.template.tagline}`), link: 'alternative', alternative: ctx.alternatives[0].template.id };
  }
  if (/how long|time|hours|effort|difficult|hard|complex|build it|who builds/.test(q)) {
    const hours = buildHours(t, caps);
    return { text: `About ${hours} hours of build effort for this configuration (${enabled.length} capabilities, ${requiredIntegrations(t, caps).length} connections).`, points: [...t.build, 'No developers? Implementation Assistance can build most of it; Developer Consultation guides your own team.'] };
  }
  if (/wrong|risk|fail|limit|can.?t|cannot|downside|concern|problem/.test(q)) {
    return { text: 'What to be upfront about:', points: [...t.limitations, 'Every capability has a test that must pass before deployment, and failures go to a named person.'] };
  }
  if (/mcp|protocol|tool call|how does it work|architecture|technical/.test(q)) {
    return { text: 'The assistant never touches systems directly. An MCP server lists the exact tools it may call, each with its own inputs and permissions.', points: [t.howItRuns, 'The same tools can serve several surfaces, for example a website chat and ChatGPT.'] };
  }
  if (/data|privacy|secure|security|gdpr|permission|access/.test(q)) {
    const needed = requiredIntegrations(t, caps);
    return { text: needed.length ? `${clientName} approves exactly this access before anything is connected:` : 'This configuration doesn’t connect to client systems.', points: [...needed.map(i => `${i.name}: ${lower(i.scope)}`), ...(enabled.some(c => c.consequential) ? ['Consequential actions wait for a person to confirm.'] : [])] };
  }
  if (/custom|change|add|remove|brand|tone|tailor|modify|adapt|configur/.test(q)) {
    const named = optional.find(c => q.includes(c.name.toLowerCase().split(' ').slice(-1)[0]) || q.includes(c.id));
    const pool = named ? [named] : optional;
    return { text: named ? `Here’s what changes if you ${enabled.some(e => e.id === named.id) ? 'remove' : 'add'} ${lower(named.name)}:` : 'These parts are optional. Preview a change to see what it affects:', proposals: pool.map(c => { const on = enabled.some(e => e.id === c.id); return { label: (on ? 'Remove ' : 'Add ') + lower(c.name), changes: [{ capability: c.id, on: !on }] }; }), points: named ? undefined : ['The assistant’s name, tone and approved answers are set during the build.'] };
  }
  if (/price|cost|charge|earn|margin|profit|fee|budget/.test(q)) {
    return { text: 'The economics step works this out from usage, hosting, AI consumption and your time, and everything there is editable.', link: 'economics' };
  }
  if (/worth|value|roi|why would|convince|benefit|pay for/.test(q)) {
    return { text: `${t.outcome} On the starting assumptions that’s ${ctx.value}. Confirm those numbers with ${clientName}; they’re estimates, not promises.` };
  }
  if (/chatgpt|openai/.test(q)) {
    const note = t.limitations.find(l => /chatgpt/i.test(l));
    return { text: note ?? 'This template runs on the client’s own surface. The same MCP tools could later be offered as a ChatGPT app, subject to review.' };
  }
  if (/who|use it|users|customers|staff/.test(q)) return { text: `${t.users} use it through the ${lower(t.surfaceLabel)}. ${t.buyer} usually buy it.` };
  return { text: `I can only answer from this template’s specification and what we found about ${clientName}. Try asking about alternatives, build effort, risks, data access or what you can change.` };
}
