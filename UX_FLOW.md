# Routes and interaction contract

Baseline routing opened one seeded Clients workspace at root. The same store exposed Admin and one global reset. Discover, Prepare and Close each had overlapping forms and ambiguous progress. Template details ended in a technical asset modal. Browser audits also reproduced unsaved quote loss and a non-specific maintenance remediation that passed a check.

In the rebuilt product, scenario-prefixed hash routes preserve browser Back, Forward and refresh. Links inside an authenticated scenario keep its prefix.

```mermaid
flowchart TD
  Root[Demo launcher] --> Signup[Signup and organization setup]
  Root --> Signin[Demo sign-in]
  Root --> Clients[Agency clients]
  Root --> Maintain[Maintain and upsell]
  Root --> Admin[Admin]
  Signup --> Clients
  Signin --> Clients
  Admin --> Manage[Agencies, invitations, templates and contract defaults]
  Clients --> Discover[Discover an opportunity]
  Clients --> Brief[Use a client requirement]
  Clients --> Library[Browse templates]
  Discover --> Fit[Review fit and assumptions]
  Fit --> Prepare[Prepare scope, price and client presentation]
  Brief --> Prepare
  Library --> Prepare
  Prepare --> Close[Record a decision and review agreement]
  Close -->|Revise| Prepare
  Close -->|Acceptance recorded| Build[Build and configure]
  Build --> Launch[Test, deploy and verify]
  Launch -->|Verified release| Maintain
  Maintain -->|Evidence for an extension| Prepare
```

| Route/state | Role and data | Purpose and primary action | Secondary actions, back and recovery |
| --- | --- | --- | --- |
| Root | Presenter; fixture descriptors | Start New agency, Empty workspace, Existing agency or Live client | Sign in, Admin, scoped reset. Confirm before replacing edited scenario data. |
| Signup / setup | Eligible demo user; name and email, then organization name | Create account → Create workspace → Clients | Back to sign-in or launcher. Required fields and duplicate email handled inline. |
| Sign-in / invite | Demo user with known email or invitation | Open the linked workspace | Browse seeded demo accounts, return to launcher, recover from invalid invitation or sign-out. |
| Clients | Agency member; current organization | Add your first client or Add client | Fill demo data in an empty workspace, explore Templates, open a client’s next step. |
| Add client / Discover | Agency member; website, business context or supplied requirement | Find opportunities or Prepare solution | Fill actual form inputs, optional transcript/upload, edit context. No-fit can be deferred. |
| Results / Validation | Agency member; ranked opportunity and confidence | Explore solution → answer up to three questions → Prepare | Alternatives, revise inputs, document uncertainty without forcing a positive answer. |
| Templates / detail | Agency member; business template and assets | Use this template → choose/create client → Prepare | Search, filter four categories, return without changes, inspect source and limitations. |
| Prepare / Economics | Agency member; scope and current quote | Present to client → record decision | Edit solution, inspect architecture, edit assumptions, compare phase. Draft inputs restore on navigation. |
| Close / Agreement | Agency member; feedback, supported scope and price | Review agreement, then record obtained acceptance | Revise rejected or negotiated work, view agreement history, download or print. Current feasibility required. |
| Build / Launch | Agency member with acceptance; configuration and checks | Finish build → Run tests → Deploy → Verify release | Review approved design, request help, guided handoff, remediate, retry. |
| Maintain / release | Agency member; verified or seeded deployment | Troubleshoot issue or Explore extension when justified | Open release, update usage, retest, get help. Preserve approved agreements and deployed work. |
| Team / preferences | Agency member; basic account data | Manage team or save economic defaults | Clients and selected organization remain available. |
| Admin / agency record | Demo administrator; scoped registry | Create agency, manage one agency’s members and invitation | Browse assets and contract defaults separately, recover from missing record, return to launcher. |

Browser implementation order is shell, Discover/Templates, Prepare/Economics, Close/Build, Launch/Maintain, then full review. The workflow reveals one dominant action at the current decision. A state transition either changes routes or shows immediate, persistent feedback.
