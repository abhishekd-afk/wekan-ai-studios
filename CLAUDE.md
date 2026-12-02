# Agency Kit working notes

The current application is a React and Vite local prototype. Start from [README](README.md) and the [product transformation notes](docs/PRODUCT_TRANSFORMATION.md).

- Current entry and routes are in `src/product/App.tsx`. The prototype has three independent browser storage scopes. The onboarding scope carries its work into a saved workspace.
- `src/product/catalogue.ts` is the seven-template source of truth. `src/product/model.ts` binds scope, assumptions, release readiness, and operational state. Preview, testing, and billing read this model.
- Preserve separation between estimated, fictional sample, and production data. Access approval and passing local tests are required to stage a sample release. Only a verified sample release counts toward active billing projections.
- Keep proposal, agreement and negotiation screens outside the served application. Earlier records remain in their original local stores. The older engineering and demo notes document the previous prototype.
- Run `npm run typecheck`, `npm run build`, `npm test` and `npm run test:browser`. The browser suite requires the running dev server and an installed Chrome.
