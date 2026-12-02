# Agency Kit working notes

The current application is a React and Vite local prototype. Start from [README](README.md) and the [product transformation notes](docs/PRODUCT_TRANSFORMATION.md).

- Entry and routes are in `src/product/App.tsx`. The app opens into onboarding. There are three isolated storage scopes (onboarding, clean workspace, demo), switched from the top-right Prototype menu. Onboarding saves into its own workspace at `#/saved`.
- `src/product/catalogue.ts` is the source of truth for the seven templates. `pricing.ts` owns economics, `discovery.ts` recommendations, `conversation.ts` the demo scripts, and `model.ts` records, tests, deployment and health. UI screens read these modules and never duplicate their rules.
- `server/site-reader.mjs` is the only network access. It is a Vite plugin for public homepages with SSRF guards, available under `npm run dev` and `npm run preview`.
- Keep estimated, fictional sample and production data separate and labelled. Never present simulated sign-in, connections, tests, deployments, usage or invoices as real. Only published rates may be called published; everything else is illustrative.
- Passing critical tests is required to deploy. Only verified live releases count in billing.
- Proposals, agreements and negotiation stay out of the served app. Earlier prototype stores stay untouched; clients can be copied in.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`. The browser suite needs the dev server and Chrome.
