# Agency Kit transformation

## Product decisions

- Put a working preview before identity. The first-time path asks for client name and website, requests business context when needed, and leads with a single supported match. The optional agency name and simulated Google action appear at save. A production Google sign-in would require an OAuth client and server-side token validation. The lower-commitment order is a design choice to test with founders. [Google Identity Services integration](https://developers.google.com/identity/siwg/integrate)
- Use the preview as both the sales aid and the link between discovery and configuration. The seven templates expose a real sample interaction before choosing a client. The workspace shares the preview with economics, build, deployment and maintenance. The catalogue uses Lovable’s preview-and-reuse principle with an original visual design. [Lovable templates](https://lovable.dev/templates) · [Lovable preview toolbar](https://docs.lovable.dev/features/preview-toolbar)
- Place assumptions and exceptions next to decisions. The main cost view shows one-time and monthly totals. Setup rates, usage sensitivity, prerequisites, sample failure controls and operational history sit behind disclosure controls. The value action is available at entry, and access checks appear when needed for delivery. These choices apply progressive disclosure and the Easy and Timely parts of EAST. Anytail could not be identified as a relevant product and was excluded. [Nielsen Norman Group](https://www.nngroup.com/articles/progressive-disclosure/) · [Behavioural Insights Team](https://www.bi.team/publications/east-four-simple-ways-to-apply-behavioural-insights/)
- Use MCP as a potential integration layer for scoped resources and tools. It can serve the seven named surfaces through their respective permission and API requirements. Provider documentation verifies test cases and deployment as platform primitives. It does not establish that each template, calendar action, catalogue widget or integration is prebuilt and production-ready. The prototype runs locally without provider credentials. [MCP servers](https://modelcontextprotocol.io/docs/learn/server-concepts) · [Studio capabilities](https://docs.nitrostack.ai/docs/studio/overview) · [Shopify Storefront API](https://shopify.dev/docs/api/storefront/latest)
- Use editable cost assumptions. The published provider Pro plan is $30 per organization per month with an included request allowance. A per-client allocation, model spend, integration cost and assistance quote depend on the deployment and agency. The prototype keeps them illustrative and assigns no official rate. [Published cloud pricing](https://nitrostack.ai/cloud/pricing)

## Architecture and failure prevention

Client facts and provenance → template recommendation or agency selection → shared preview and configurable scope → estimate → required access and local tests → versioned release and verification → maintenance and projected billing.

- A hostname is rarely enough for a fit. Browser-readable excerpts, pasted context and known Shopify-owned hostnames are signals. Recommendations are deterministic and keyword-based. Missing/negative context can return no match.
- Available preview actions and test expectations come from the same template definition. Tests bind to a scope fingerprint. An unsupported connection, missing access approval or failed test blocks staging. Recovery preserves configuration. An older verified version remains available while a draft changes.
- Estimate changes recompute labour, assisted cost, model usage, gross profit and margin. One-time and monthly costs use different inputs. Each staged release snapshots the estimate and configuration. Billing uses verified releases. Sample usage stays distinct from forecasts.
- Onboarding, empty workspace and demo use separate storage keys. Repeated selections reopen the existing solution for that client and template. Earlier records stay in separate storage. Import copies identifiable clients and can export old commercial and project history on request. The previous launcher, pitch, negotiation and agreements are absent from the served interface. Historical Git and browser records remain available.

## Review

See the [before-and-after images](../review/transformation/README.md). The scripted browser review covers founder discovery and preview, technical/template-first use, the existing-requirement path, assistance estimates, failed test/deploy/verification recovery, returning state, mobile overflow, billing and import. This evidence represents simulated personas and browser automation. Time to value under human use, real agency purchasing behaviour, full keyboard/screen-reader accessibility and real integrations remain untested.

No additional business or pricing decisions required approval in this iteration. Production authentication, externally shared previews, vendor rates and live infrastructure are separate future integrations. The workspace stores one active solution per client and template. Additional variants would require a label and an explicit duplicate action to avoid unintended releases.

### Verification outcomes

| Area | Result | Evidence |
| --- | --- | --- |
| First value and resume | PASS | Chrome used the Fernwood sample before the simulated Google action, then checked that client edits and the setup estimate persisted on refresh. |
| Discovery and reuse | PASS | Chrome exercised a website fallback, an intercepted readable homepage, the no-fit path, both interactions in all seven demos, and client-first, template-first and known-requirement entry. |
| Economics and billing | PASS | Domain checks independently calculated positive, negative and missing-revenue margins, high usage, scoped changes and assistance. Chrome verified dependent costs and client-level billing. |
| Delivery | PASS | Chrome checked unsupported access, test failure, deployment failure, verification retry, a stale draft and an earlier verified release. Domain checks cover duplicate actions. |
| Data retention | PASS | Browser tests cover isolated prototype states, CSV duplicate protection and export, and retrieval of earlier client records. |
| Partial accessibility | PASS for exercised checks | Chrome checked focus entry and narrow-screen overflow. Visual inspection covered desktop and mobile. |
| Real production and human outcomes | NOT TESTED | OAuth, paid assistance, real integration permissions, release health, invoices, real traffic, keyboard-only and screen-reader audits, and benchmark timing with people. |

The previous AWL QA report remains a historical record. The commands in the root README exercise the new application and preserved domain regressions.
