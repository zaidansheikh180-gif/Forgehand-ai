# UI_UX_BRIEF: Visual and Interaction Brief

The owner said the design is "we'll think about it". All visual values are TBD. This brief does not choose any.

| Field | Content |
| --- | --- |
| Aesthetic | TBD. Fixed by the owner: a 3D, interactive, scroll-animated page that makes the agent look alive (Chosen). Style direction (dark, light, mood): TBD. |
| Primary Color | TBD |
| Background Color | TBD |
| Text Color | TBD |
| Accent / CTA Color | TBD |
| Font | TBD |
| Border Radius | TBD |
| Shadows | TBD |
| Dark/Light Mode | TBD |
| Reference Apps | None given. TBD. Hive was named as a possible dark look in the interview; the owner replied "we'll think about it", so it is not a reference. |
| Mobile | TBD |

## Experience goals (Proposed)
- The owner can tell at a glance what the agent and each worker are doing.
- Motion reflects real agent state, not decoration. What "alive" means is an open question.

## Key UI patterns (Proposed)
Chat thread, plan list, worker status strip, preview pane, approval overlay. Layout TBD.
Model picker (Chosen by the owner): a Fetch models button with a clearly visible dropdown on the main chat screen, in PC mode and Away mode, to pick which model to work with. The dropdown must be visible, populated after a fetch, and show an error state if the fetch fails.
Side navigation (Chosen by the owner): a ChatGPT-style side navigation on the website, collapsible, with chat history and links to API keys, Settings and Integrations, plus more sections (TBD). The visual design stays TBD. The button spec in DESIGN.md applies to every button in it.

## Accessibility goals (Proposed)
Reduced-motion setting that stops scroll and idle animation; keyboard use for chat and approvals; visible focus; text contrast checked once colors exist; 3D layer must not be the only way to read agent status.

## Signature feature
3D scroll page with an "alive" agent. Only the idea is defined; no specification yet.

DESIGN.md owns reusable rules; this brief must not contradict it.

## Open questions
1. Visual direction, colors, font, light or dark?
2. What should the 3D object or scene be?
3. Which scroll moments matter (what changes as you scroll)?
4. Any reference sites or apps you like?
5. Mobile needed?
6. Side navigation: which sections besides API keys, Settings and Integrations, and how does it collapse on mobile?
