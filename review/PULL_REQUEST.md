# Agency workspace and commercial workflow

Local review on `experience-first`. No remote is configured.

The [workspace route map](../docs/WORKSPACE_ROUTES.md) documents the navigation and handoffs. The [acceptance report](../QA_ACCEPTANCE.md) records browser, persona and heuristic results. The [README](../README.md) contains the demo scenarios and launch instructions.

## Screenshots

| Journey | Before | After |
| --- | --- | --- |
| Credentials | [Public signup](workspace/before/self-service-signup.png) | [Provisioned sign-in](workspace/after/02-provisioned-signin.png), [profile setup](workspace/after/04-confirm-profile.png) |
| Workspace | [Client list and navigation](workspace/before/client-list.png) | [Overview](workspace/after/overview.png), [client list](workspace/after/37-clients.png), [Inbox](workspace/after/36-inbox.png) |
| Commercial offer | [Client presentation](workspace/before/client-presentation.png) | [Pricing](workspace/after/12-pricing.png), [presentation editor](workspace/after/presentation-editor.png), [client view](workspace/after/14-client-presentation.png), [conditional approval](workspace/after/35-conditional-approval.png) |
| Delivery and ongoing service | [Immediate Go live](workspace/before/deployment.png) | [Implementation resources](workspace/after/20-project-setup.png), [failed post-deployment verification](workspace/after/34-release-verification-failed.png), [maintenance](workspace/after/24-maintenance.png) |

The [visual reference board](references/reference-board.html) captures the underlying Vercel, Linear, Stripe and Framer examples. The workspace applies compact Vercel/Linear navigation, stronger price hierarchy and a separate branded presentation view. The sticky footer protects the current task, and the sidebar keeps related tasks available across sessions. [Geist typography](https://vercel.com/geist/typography), [GOV.UK task list](https://design-system.service.gov.uk/components/task-list/), [Angular Material stepper](https://github.com/angular/components/blob/main/src/material/stepper/stepper.md)

## Boundaries

Browser-based credentials, simulated assistance and release controls use fictional data. No server credentials, paid APIs or external messages were used. Template candidates require client-specific validation. The official handoff supports repository or ZIP deployment, Studio test cases and authenticated endpoint setup. [Studio test cases](https://docs.nitrostack.ai/docs/studio/test-cases), [Studio deployments](https://docs.nitrostack.ai/docs/studio/deployments), [Cloud dashboard](https://docs.nitrostack.ai/docs/cloud/dashboard)
