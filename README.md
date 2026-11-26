# NitroStack Agency Kit

Find an opportunity for an existing client and take it through preparation, agreement, delivery, launch and maintenance in a local demo.

## Run locally

Use Node.js 20 or later.

```sh
npm ci
npm run dev
```

Open [NitroStack Agency Kit](http://127.0.0.1:5173/). For the production build, run `npm run build` and then `npm run preview`.

The launcher offers **New agency**, **Empty workspace**, **Existing agency**, **Live client** and **NitroStack Admin Portal**. Each scenario keeps its own progress in this browser. **Return to demo launcher** changes scenarios. **Reset current scenario** restores the selected fixture after confirmation. In **Existing agency**, the workspace switch gives access to the three seeded agency accounts.

## Demo script

1. **Find and sell a Shopify opportunity.** Start **Existing agency** in Northstar Digital. Choose **Add client → Find something to sell**, select Bloom & Co., then **Find opportunities**. Explore guided product discovery and inspect the fit questions. Prepare the solution, open **Review pricing** and compare the $4,000 fee with the $1,500 internal delivery cost. Use **Present to client** to show the shortlist and walkthrough. Record **Needs further discussion → Price**. Review pricing and scope, compare a smaller phase, retain the catalogue MCP and defer the comparison widget. Apply a 16-hour, $2,500 phase.
2. **Agree terms and release.** In Prepare, review permissions and technical feasibility and save a demo assessment with the access owner and approved source. In Close, record **Approved**, generate the contract, then record the client's acceptance. In Build, provision the demo account, apply approved configuration and finish the checklist. In Launch, confirm credentials, ownership and production readiness. Run tests, deploy to demo Cloud and **Verify release and go live**. Maintenance shows the saved release and the sample evidence for an order-status extension.
3. **Recover a logistics deployment.** In **Existing agency**, switch to Atlas Systems and use **I have a client requirement** for Swiftline Logistics. Open the Carrier Tracking and Dispatch Exceptions architecture. Save a developer consultation, review feasibility and accept an agreement. In Launch, run before confirming access to see the access check fail. Record remediation and retry. Under **Simulation controls**, try a failed deployment, then retry and verify.
4. **Deliver without an engineering team.** Switch to Meridian Advisory and use the Cedar & Finch requirement. Compare **Talk to a developer** with **Get implementation help**. Each saves a separate contextual request and shows what to do while availability is unconfirmed. Revise the custom scope and quote before accepting terms. In Build, upload the [Cedar & Finch checklist](demo/cedar-intake-checklist.md) and use a sample repository URL such as `https://github.com/example/cedar-intake`.
5. **Restore a live client.** Start **Live client** for Harbor Home. Review the access issue and the $37 over-budget gap. Run maintenance tests, record the authorized remediation, confirm the access and configuration check, then retest and mark the issue resolved. Use the 64 sample order-status inquiries to explore an extension. Return to **Maintain & Upsell** and open the preserved release.
6. **Manage an agency.** Open **NitroStack Admin Portal**, create an agency, add a member, and review its local invitation. Try a catalogue change from **MCP templates** or review agreement defaults. Use **New agency** separately to rehearse signup and organization setup.

Lumen Dental is available in the existing Northstar Digital workspace for the simulated one-click route.

## Verify and review

```sh
npm run build
npm run typecheck
npm test
npm run test:browser
```

Keep the local server running for browser tests. The suite uses an installed Chrome executable. Set `CHROME_PATH` for an alternate executable, `BASE_URL` for a different server, and `SCREENSHOT_DIR` to choose a screenshot location.

See the [acceptance results](QA_ACCEPTANCE.md), [route and flow map](UX_FLOW.md), [product decisions](DECISIONS.md), and [local pull request review](review/PULL_REQUEST.md).

## Demo boundaries

- Signup, invitations and role separation use browser storage and fictional records. Invitations open on the same origin and browser profile that created them.
- Matching uses submitted text, attached UTF-8 material and seeded website observations. Arbitrary website crawl and binary document extraction are unavailable.
- Technical templates carry documented dependencies and illustrative asset references. One-click provisioning, assistance, test runs, deployments and monitoring are simulated. Contract acceptance is a local record of the client's external decision.
- No external credentials, billable accounts, email services or deployment APIs are needed. For a real delivery, verify the client’s permissions, asset readiness and current account pricing.
