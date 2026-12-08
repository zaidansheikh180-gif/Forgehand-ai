# APP_FLOW: Navigation and Journeys

Everything here is Planned. Screen split depends on PRD open question 4 (is chat inside the 3D page?).

| Field | Content |
| --- | --- |
| Pages List | SCR-001 Home: 3D scroll page (Proposed). SCR-002 Agent workspace: chat, plan, worker status, live preview (Proposed). SCR-003 Approvals: prompts for shell commands and deletes, shown as an overlay (Proposed). SCR-004 Settings: gateway URL, workspace folder, max workers (Proposed). Whether SCR-001 and SCR-002 are one page: TBD. Side navigation destinations (Chosen, exact list TBD): chat history, API keys, Settings, Integrations. Each becomes a screen once the list is settled. |
| Navigation Type | TBD. Proposed: scroll-driven single page for the experience, with the workspace as a section or a second route. Side navigation (Chosen by the owner): a ChatGPT-style, collapsible side navigation on the website with chat history and links to API keys, Settings and Integrations, plus more sections (TBD). |
| First Screen | SCR-001 Home (Proposed). |
| Auth Flow | None. Single local user, no login (Proposed, follows "just me"). GitHub and app connections have their own flow: TBD, Blocked. |
| Core User Journey 1 (JRN-001) | Build an app. Preconditions: gateway running, base URL set, workspace folder set. Steps: 1 Owner types a task. 2 Agent shows a plan. 3 Owner approves the plan (Proposed). 4 Workers write files; preview updates. 5 Each step ends in one git commit (branch policy for generated projects: TBD). 6 Owner sees the finished preview. Outcome: working project in the workspace folder. Requirements: FR-001 to FR-005, FR-007. |
| Core User Journey 2 (JRN-002) | Approve a risky action. Trigger: a worker wants to run a shell command or delete a file. Steps: 1 Work for that step pauses. 2 Overlay shows the exact command or path and which worker asked. 3 Owner approves or denies. 4 Result is logged in shared memory. Denied: worker replans. Requirement: FR-006. |
| Empty States | No project yet: prompt to describe a task. No gateway configured: link to Settings. No preview yet: placeholder text. Copy TBD. |
| Error States | Gateway unreachable; model returns 429 or error (router retries, then show a message and keep the task state); worker fails (show which one, offer retry); git commit fails; file write outside workspace refused. Exact wording TBD. |
| Redirects | None known. TBD. |

## State matrix (Proposed)
Initial, loading (model thinking), streaming, success, empty, invalid settings, service error, approval pending, approval denied, worker failed with retry. Retrying a model call is safe; retrying a shell command needs a new approval.

## Overlays
- Approval overlay: opens on risky action; blocks that worker only; no close by backdrop or Escape (counts as deny, Proposed); keyboard focus trapped; mobile behavior TBD.
- Settings drawer: Proposed.

## Journey to test links
JRN-001 to TEST-001 (end to end small app), JRN-002 to TEST-002 (no command runs without approval). Details in IMPLEMENTATION_PLAN.

## Open questions
1. One page or two (3D experience vs workspace)? Blocks screen list.
2. Does the owner approve plans before writing, or only risky actions? Blocks JRN-001 step 3.
3. Mobile support needed? TBD.
4. What does the 3D page show while the agent works (state mapping)? Blocks DESIGN.
5. Which sections besides API keys, Settings and Integrations go in the side navigation, and does it replace the Settings drawer? Blocks the screen list.
