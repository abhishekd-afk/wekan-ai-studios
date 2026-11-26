# NitroStack Agency Kit

The Agency Kit helps agencies discover opportunities, prepare a credible offer, close an agreement, build, launch, and maintain an AI solution for an existing client. The prototype uses client records and editable assumptions in the browser.

## Start locally

Use Node.js 20 or later.

```sh
npm ci
npm run dev
```

Open [the local Agency Kit](http://127.0.0.1:5173/). To serve the production build, run `npm run build` and then `npm run preview`. No service credentials are needed for the demo.

The workspace switch is at the top of the sidebar. **Agency preferences** sets defaults for new proposals. **Admin portal** manages agencies, onboarding, MCP assets and contract defaults. **Reset demo data** restores the original demo records after confirmation.

## What changed

| Stage | Working experience |
| --- | --- |
| Discover | Two starts with a short client context form. Known briefs show extracted excerpts for review. Proactive results lead with one recommendation, up to two alternatives, and validation questions. |
| Prepare | Library connects use cases, blueprints and technical assets with source, readiness and permission information. The client proposal combines scope, an illustrative walkthrough, optional architecture details and editable economics. |
| Close | Share, copy, download or print a client-safe preview. Record the decision and objection, compare and apply a phased offer with retained assets, and review previous scope and quotes. Agreement generation requires a current technical assessment. |
| Build | Accepted agreements unlock setup, implementation resources and checklists. Custom delivery takes documentation and a repository reference. Developer consultation and implementation assistance each save reviewed context locally. |
| Launch | Verify organization, billing, access and readiness. Record remediation for failed tests, rerun, and deploy or use the NitroCloud handoff. A separate release verification step is required to reach Live. |
| Maintain & Upsell | Review usage, cost, health, responsibilities and tests. Record an issue or remediation and review costs against budget. Evidence of adjacent demand can start one follow-on proposal while retaining the released solution. |

The [decision register](PRODUCT-DECISIONS.md) records the commercial trade-offs, verified product capabilities, discrepancies and implementation dependencies.

## Demonstration guide

Start from a freshly reset demo workspace. Each scenario is fictional. Use **Get assistance** in the client header whenever a decision needs support.

1. **Alder & Beam · Northstar Studio.** From Clients, click **Discover what I can sell**, choose Alder & Beam, continue, and click **Find opportunities**. Present **Guided product discovery** and its validation questions. Click **Prepare this solution** to show the selected catalogue MCP and comparison widget. Open the architecture and play the walkthrough. In **Economics**, show the $1,500 direct cost, $4,000 fee and 62.5% margin. In **Client decision**, record **Further discussion → Price**. Use **Review scope and pricing → Compare a smaller phase**, keep the catalogue MCP, defer the widget, enter a 16-hour / $2,500 proposal and apply it. Review permissions in Prepare and save the technical assessment. Approve the revised offer, generate and accept the agreement, and follow the release steps below. In **Maintain & Upsell**, review the 22 order-status inquiries in the sample baseline and prepare a follow-on, then return to the preserved release.
2. **Acme Logistics · Bridgepoint Software.** Switch workspace, click **I already have a client requirement**, choose Acme, and analyze the existing brief. Prepare the shipment tracking offer with the carrier and dispatch MCPs. Save a developer consultation for access and mappings. Record the reviewed assessment, quote the project and accept the agreement. Complete Build. In Launch, run one test with access unchecked or select **Simulate functional test failure**, record remediation and rerun. Simulate a failed deployment, retry and verify the release.
3. **Nova Software · Clearfield Advisory.** Switch workspace and open Nova. In Discover, review the requirement and **Define a custom solution**. In Prepare, the technical assessment starts unresolved. Save a developer consultation and a separate implementation assistance request. Revise the release scope and economics, confirm the simulated assessment, approve the proposal and accept the agreement. In Build, upload [the included Nova runbook](demo/nova-release-runbook.md), link a sample GitHub URL such as `https://github.com/example/nova-release`, and complete the checklist. Test, deploy and verify the release.
4. **Harbor Home · Northstar Studio.** Open the deployed client. Review **Degraded**, sample usage and the $37 over-budget gap. Run maintenance tests to reproduce the access problem, save a consultation, enter `Restored merchant-approved catalogue access` as the troubleshooting action, and rerun tests. Mark it resolved. Review the 64 sample order-status inquiries and prepare a follow-on while retaining the catalogue release. Lumen Dental additionally demonstrates the simulated one-click route.

### Shared release steps

In Prepare, open **Review permissions and technical feasibility**, record the source and access owner, confirm the checkbox and save. In Close, select **Approved**, save feedback, generate the agreement and record the client’s external acceptance. In Build, provision the demo account, apply configuration, complete the required checklist and continue to Launch. Confirm access, client ownership and billing, and production readiness. Run tests, deploy to demo Cloud and **Verify release and go live**.

## Failure paths

| Case | Recovery in the product |
| --- | --- |
| Inaccessible website, missing context or no suitable opportunity | Use pasted content, a brief or an attachment. Add one useful process detail, choose another process, or defer. |
| Existing software meets the need | Defer or update client context with evidence of a complementary gap. Existing coverage blocks a new preview until the context is revised. |
| Missing template, dependency, or technical expertise | Review configurable assets or choose a custom path. Review permissions and dependencies and save a consultation or implementation assistance request. |
| No value evidence or unprofitable quote | Review qualitative outcomes, add a pilot baseline, or compare scope and price. The economics view shows direct cost, break-even and target price. |
| Price objection, additional requirements or rejection | Record the concern and compare revised terms, or close the current proposal while retaining client context. |
| Scope or quoted charges change after agreement | Generate the current agreement and record renewed acceptance. Existing live release snapshots remain available. |
| Credentials or tests fail | Use the client’s authorized Cloud setup. Record remediation, retest and pass all launch gates. |
| Cloud deployment or release verification fails | Preserve settings and test results, retry, review the endpoint or use the documented Cloud handoff. |
| Live issue or high running cost | Compare usage and budget, record troubleshooting, run tests, resolve or request help. Follow-on work depends on documented demand. |
| Assistance is unavailable | Save the reviewed request locally. Use product documentation, agree a smaller scope, or keep the work paused. |

## Verification

The production build, strict TypeScript checks, all 10 domain tests and all eight Chrome workflow groups passed. Chrome reported no uncaught runtime exceptions. Browser checks covered the four named scenarios, the additional one-click route, workspace isolation, unavailable catalogue assets, remediation and retry, and viewports from 390 to 1440 pixels.

Run the production build, TypeScript, domain suite and Chrome workflow suite with the app running.

```sh
npm run build
npm run typecheck
npm test
npm run test:browser
```

The Chrome suite uses an installed Chrome executable. Set `CHROME_PATH` for a different installation or `BASE_URL` for a different port. It prints the screenshot directory. There is no standalone lint script. The stricter TypeScript check for unused declarations is `npx tsc --noEmit --noUnusedLocals --noUnusedParameters`.

The tested financial examples include $1,500 direct cost and a $4,000 fee yielding $2,500 gross profit and 62.5% margin, a $1,000 fee yielding a $500 loss and −50%, and a 40% target price of $2,500. Other cases cover direct expenses, zero price, contribution after presales, maintenance contribution, private pricing and payback gating. Native operating-system print dialogs and external provider behavior are **NOT TESTED**.

## Prototype limits

- Matching, brief extraction, calculations, proposal revisions, isolation in the UI, file retention, agreement review, export and workflow gates run locally. Association and retention use the current browser and origin. Production identity and tenant authorization require a backend.
- Website references use seeded observations or content supplied by the agency. Arbitrary website retrieval is unavailable. Supported UTF-8 files are read locally. Other files are attached for reference, subject to the per-file and browser storage limits.
- Technical assets are illustrative adapters or references to documented capabilities. Fixture readiness and one-click behavior are simulated. Merchant and tenant access, fees, plan limits and deployment readiness must be verified for the real project.
- Invitations, assistance availability, contract acceptance, provisioning, credentials, tests, Cloud deployment, releases and monitoring are simulated or manually recorded. GitHub URLs are stored and validated for format. No live service, provider, email or payment is called by these flows.
- Platform costs are editable planning assumptions. Public pricing, app billing and credit usage references are linked in Economics. Confirm the applicable account and plan before quoting.
- Follow-on suggestions connect recorded order-status demand to related commerce scope in this version. The source numbers are labelled as fictional or manually recorded.
