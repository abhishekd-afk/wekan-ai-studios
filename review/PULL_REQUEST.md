# Reconstruct the NitroStack Agency Kit experience

**Branch** `experience-first`. Base `main` at `09fa987`. This is a local review. The repository has no configured remote.

## Scope

The launcher opens four repeatable agency scenarios and the Admin portal. The original single-workspace landing route becomes a client workspace with scoped accounts, reset and navigation. Proactive discovery, an explicit brief and template selection reach the same preparation flow. The template library now has 25 commercial offers across four categories, with representative walkthroughs for Shopify shopping, document intake, shipment status and CRM access. Pricing keeps agency inputs private, accepted terms preserve their history, and verified demo releases carry into incident recovery and evidence-based expansion.

Review the [product contract](../PRODUCT_SPEC.md), [sitemap and flow](../UX_FLOW.md), [reconstruction decisions](../DECISIONS.md), [acceptance and persona results](../QA_ACCEPTANCE.md) and [demo script](../README.md).

## Before and after

| Journey | Before | After |
| --- | --- | --- |
| First visit and onboarding | [Seeded root](before/root.png), [invitation](before/invitation.png) | [Launcher](after/01-launcher.png), [signup](after/02-signup.png), [organization setup](after/03-organization-setup.png) |
| Agency workspaces and client entry | [Empty workspace](before/empty.png), [client home](before/nitro-baseline-home.png) | [Empty workspace](after/04-empty-workspace.png), [client list](after/05-existing-clients.png), [client entry](after/06-client-entry.png) |
| Opportunity and templates | [Library](before/nitro-baseline-library.png) | [Recommendation](after/07-discovery-results.png), [fit check](after/07b-validation.png), [templates](after/08-templates.png), [Shopify offer](after/09-template-detail.png) |
| Preparation and pricing | [Preparation](before/nitro-baseline-preparation.png), [economics](before/nitro-baseline-economics.png) | [Preparation](after/10-solution-preparation.png), [pricing](after/11-pricing.png), [client presentation](after/12-client-presentation.png), [laptop presentation](after/12b-client-presentation-laptop.png) |
| Decision and agreement | [Feedback](before/nitro-baseline-feedback.png) | [Negotiation](after/13-negotiation.png), [agreement](after/14-agreement.png) |
| Delivery and release | [Assistance](before/nitrostack-delivery-before-assistance.png) | [Build](after/15-build.png), [testing and deployment](after/16-test-and-deploy.png) |
| Live recovery and expansion | [Maintenance](before/nitrostack-delivery-before-maintenance.png) | [Restored service](after/17-maintenance.png) |
| Agency administration | [Admin](before/admin.png) | [Agency record](after/18-admin.png) |

The [visual reference board](references/reference-board.html) shows public examples and links to sources. Linear informed client rows and the sidebar. Stripe informed the hierarchy of fees, costs and profit. Vercel informed visible release prerequisites and retry. Geist informed the action hierarchy. Framer informed the space reserved for the preview and the placement of advanced controls. Compare the [board capture](references/reference-board.png) with the final table above and the [narrow launcher](after/19-narrow-launcher.png).

## Checkpoints

| Commit | Scope and evidence |
| --- | --- |
| `09fa987` | Baseline app and browser captures. |
| `7b5c7ca` | Scoped launcher, account setup and workspace routes. Isolated browser pass covered auth, empty state and reset. |
| `72aade8` | Two discovery routes, fit validation and commercial templates. Browser pass covered recommendation, known brief and use-template transition. |
| `5405da4` | Outcome preview and pricing. Browser pass covered finance calculations, draft retention and export. |
| `3063a61` | Meaningful feedback, phased terms, archived agreements and assisted delivery. Browser pass covered stage gates and help. |
| `ccc97c0` | Test remediation, deployment retries, resolution and follow-on scope. Verified in logistics and live client flows. |
| Final review | Representative walkthroughs, Chrome acceptance cases and screenshots. See `git log --oneline main..experience-first` for the final commit. |

## Dependencies and validation limits

The Kit runs entirely on localhost. Browser identity, client configurations, approval, assistance, test runs, deployment and maintenance are recorded or simulated. Template readiness, permission scopes, commercial terms and pricing need verification in the real client account. The corrected Research 1A–1D materials were available, and the separate Claude reconciliation could not be located. Independent agent review was partial and the remaining paths were exercised in fresh browser contexts. See the [acceptance report](../QA_ACCEPTANCE.md) for test coverage and untested areas.
