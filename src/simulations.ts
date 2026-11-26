import type { Agency } from './model.js';

export const deploymentDuration = 3300;
export const provisionAccount = (company: string) => `demo-${company.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'client'}`;
export const invitationLink = (agency: Agency, origin: string) => `${origin}/#invite/${agency.invitation}`;
