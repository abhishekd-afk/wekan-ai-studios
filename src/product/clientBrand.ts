import { hostOf } from './discovery';

/**
 * The client's own visual identity for the simulated application. Only identities studied from a public source are listed;
 * any other client gets the neutral product styling. The outer WeKan interface never uses these.
 */
export type ClientBrand = { primary: string; deep: string; label: string; action: string; soft: string; font: string; source: string };

const brands: Record<string, ClientBrand> = {
  // Computed styles of starhealth.in (navy header bars, bright-blue field labels, orange action button, Manrope), checked 6 Dec 2026.
  'starhealth.in': { primary: '#273a89', deep: '#192a70', label: '#1f4fd8', action: '#ee744d', soft: '#eaebf3', font: 'Manrope, Geist, Inter, system-ui, sans-serif', source: 'Colours and type studied from starhealth.in, 6 Dec 2026' },
};

export const brandFor = (host?: string): ClientBrand | undefined => brands[hostOf(host ?? '') ?? ''];

/** CSS custom properties that theme the simulated application frame. */
export function brandStyle(host?: string): Record<string, string> {
  const b = brandFor(host);
  return b ? { '--cb-primary': b.primary, '--cb-deep': b.deep, '--cb-label': b.label, '--cb-action': b.action, '--cb-soft': b.soft, '--cb-font': b.font } : {};
}
