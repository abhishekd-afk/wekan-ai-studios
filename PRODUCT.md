# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Agency founders who sell and deliver AI solutions to their own clients. They are busy and often not deeply technical; many have never built an AI product. They arrive with one client in mind (or none, and try the sample) and need to know quickly what they could sell, whether it would work, what it would cost and how to ship it. (From the README and the pre-mortem; not separately confirmed.)

The founder's client is a second, indirect audience: they see the shared interactive experience, walkthrough video, solution brief and estimate, never the workspace.

## Product Purpose

WeKan AI Studios (Wekan's Agency Kit) is an existing, functional product. From a client's website it finds the AI solutions the agency could sell, lets the founder experience a working solution in a sandbox, then carries each one through a project's four stages: Discovery, Proposal, Implementation and Operations (routes `discover`, `sell`, `deliver`, `live`). Solutions run as MCP servers on NitroStack.

Success is a founder who goes from a client's website to a solution they believe in, can explain, can price and can ship, without hesitation or doubt about what's real.

**The product structure, user journeys, features and business logic are finalized and must not change.** Design work refines how the product looks, reads, moves and responds; it doesn't add, remove or reorder functionality.

## Positioning

One continuous flow from a client's public website to a solution the client has already experienced, priced on published rates where they exist, with only verified live releases billed. Everything simulated, estimated or sample is labelled as such. (From the README, `CLAUDE.md` and `docs/DECISIONS.md`.)

## Operating Context

- Onboarding: website → reading → understanding → opportunities (with the full-screen experience and "Why this solution?") → reveal → simulated Google sign-in, ending in a project.
- Workspace: Home, Clients, Projects, Templates and Billing, plus Settings and Help.
- Projects: Discover (client, questions, understanding, solutions, scope), Sell (economics, proposal, approval), Deliver (setup & access, build, test, review, deploy, verify) and Live (overview, analytics, versions, monitoring, configuration, access, usage, history).
- The proposal is a versioned bundle of the four sales assets. The founder shares it outside the app and records the client's decision in it.
- Prepared scenarios: Star Health Insurance (a labelled summary of its public homepage, with hypothetical opportunities) and Medline (fictional sample). Any other website is read live.
- Three isolated prototype states (onboarding, clean workspace, demo), switched from the Prototype menu, with Fill demo data and restart controls.
- Local React and Vite prototype. The only network access is the public homepage reader.

Full detail: `CLAUDE.md`, `README.md`, `docs/PRODUCT_TRANSFORMATION.md`, `docs/JOURNEY.md`, `docs/DECISIONS.md`.

## Capabilities and Constraints

- Seven templates (`src/product/catalogue.ts`). Economics, discovery, intake, conversations, sandboxes, billing, proposals and scope each live in their own module, and screens never duplicate their rules.
- No contracts, e-signature, negotiation, CRM or sending from the app. Authorization is simulated OAuth or a "request from the client" message; real credentials are never requested.
- Sign-in, connections, traces, tests, deployments, usage and invoices are simulated and never presented as real. Only published rates are called published. Time shown to users is measured.
- Paid extras are never preselected. Passing critical tests is required to deploy. Production waits for the client's recorded approval of the current proposal.
- The insurance desk states no policy terms, premiums, eligibility or underwriting outcomes, and requires no real health or personal data.
- No external web fonts or third-party network calls.
- Reduced motion is honoured everywhere.

## Brand Commitments

- Name: WeKan AI Studios, with the official WeKan logo (`public/brand/wekan.svg`, drawn unchanged by `Brand.tsx`) and "AI Studios" beside it. Never generate another logo or wordmark.
- NitroStack is named only in technical and pricing contexts and in the intro's credit line with its customers' logos (`public/brand/nitrostack-customers/`). These are NitroStack's customers, not Studios'.
- No testimonials, deployment statistics or badges.
- A client's own visual identity appears only inside the simulated app it is shown for (Star Health: colours and type, never its logo, labelled an independent preview). The WeKan shell never takes it on.
- Voice: plain, direct and calm, with complete sentences. Technical terms only where the founder needs them.

## Evidence on Hand

- Official WeKan logo; NitroStack customer logos.
- Recorded walkthroughs of the simulated demos (`public/walkthroughs/`).
- The Star Health public-homepage summary (prepared 6 Dec 2026) and the grounded policy facts with source links in `src/product/insurance.ts`.
- The existing design system: `DESIGN.md` and `src/product/wekan.css`, with later layers in `refinement.css`, `onboarding28.css` and `workspace28.css`.
- No customer testimonials, case studies, usage statistics, press or real client results exist. Never fabricate them.

## Product Principles

1. **Craft, not change.** Every atomic element (type, spacing, line height, icons, copy, colour, hierarchy, motion, transitions and interaction states) is deliberately designed. Structure, journeys and logic stay as they are.
2. **Least effort to the next decision.** Minimal cognitive load, recognition over recall, progressive disclosure, and intelligent defaults that never preselect anything paid.
3. **Instant, honest feedback.** Every action responds immediately and truthfully. Nudges guide toward the next useful step without pressure or false claims.
4. **Clean and modern, with quiet delight.** No decoration without purpose, and no generic AI design artifacts (gradient blobs, sparkles, glowing orbs, stock-AI imagery, filler copy).
5. **One focal point, one primary action.** Each screen opens with one headline and has one primary action.

## Accessibility & Inclusion

- Honour `prefers-reduced-motion`: illustrations stand still and transitions are minimal.
- Full keyboard operation, visible focus, Escape closes dialogs and focus returns to where it came from.
- Labelled controls and live regions for status changes.
- Layouts work at desktop sizes (1280–1728 wide) and on phones (390 wide) without horizontal scrolling.
