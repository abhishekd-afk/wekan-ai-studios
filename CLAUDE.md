# WeKan AI Kit working notes

The current application is a React and Vite local prototype, branded WeKan AI Kit. NitroStack is the underlying infrastructure and is named only in technical and pricing contexts. Start from [README](README.md) and the [product transformation notes](docs/PRODUCT_TRANSFORMATION.md).

- Entry and routes are in `src/product/App.tsx`. The app opens into onboarding: client → reading → questions → extra → opportunities → economics → save. There are three isolated storage scopes (onboarding, clean workspace, demo), switched from the top-right Prototype menu. Onboarding saves into its own workspace at `#/saved`.
- `src/product/catalogue.ts` is the source of truth for the seven templates. `pricing.ts` owns economics, `discovery.ts` evidence and ranking, `intake.ts` the adaptive questions, `conversation.ts` the demo scripts and traces, `advisor.ts` the scripted helper, `billing.ts` portfolio and client ledgers, `samples.ts` all Fill demo data, and `model.ts` records, drafts, tests, deployment and health. UI screens (`Onboarding`, `Opportunity`, `Diagram`, `Demo`, `Earnings`, `Workspace`, `Solution`) read these modules and never duplicate their rules. The visual layer is `wekan.css`, loaded after `product.css`.
- `server/site-reader.mjs` is the only network access. It is a Vite plugin for public homepages with SSRF guards, available under `npm run dev` and `npm run preview`.
- Keep estimated, fictional sample and production data separate and labelled. Never present simulated sign-in, connections, traces, tests, deployments, usage or invoices as real. Only published rates may be called published; everything else is illustrative. Fill demo data never submits. Time shown to users must be measured.
- Passing critical tests is required to deploy. Only verified live releases count in billing.
- Proposals, agreements and negotiation stay out of the served app. Earlier prototype stores stay untouched; clients can be copied in.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`. The browser suite needs the dev server and Chrome.
