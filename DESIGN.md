# DESIGN: Design System Rules

The owner has not chosen a visual direction ("we'll think about it"). Every value is TBD. Only the fixed idea and the baseline rules below are recorded.

## Principles
- The page is a 3D, scroll-animated experience that makes the agent feel alive (Chosen).
- Motion shows real agent state, not decoration (Proposed).
- Status must also be readable as plain text (Proposed).

## Visual system
Color, type, spacing, radius, shadows, icons, motion timing, breakpoints: TBD. One token file will be the source of truth once chosen.

## What to avoid
Generic AI-looking patterns: the owner has not said what he means by this. Not defined. Ask before listing any.

## Signature feature
3D scroll page. No rules yet beyond the principles above.

## Components (Planned, unstyled)
Chat thread, plan list, worker status, preview pane, approval overlay, settings drawer. Specs TBD.

## States
Loading, streaming, empty, error, approval pending, worker failed. Each must have a defined look once the design is chosen.

## Accessibility (baseline, Proposed)
Keyboard access for chat and approvals, visible focus, contrast checked after colors exist, reduced-motion switch that stops idle and scroll animation, text alternative for anything conveyed only by the 3D scene.

## Copy rules (Proposed)
Plain words, short sentences, no invented stats.

## Governance
New tokens or components are added here first, then used.

## Open questions
Direction, palette, fonts, the 3D subject, what "generic AI-looking" means to the owner.

## Button spec (Chosen, source: user-provided spec)
Applies to every button.
- Height: 48px on mobile, 40px on desktop.
- Side padding: 24px (half the mobile height).
- Label: 16px Semi Bold, verb first.
- Corner radius: one value everywhere.
- Contrast: 4.5:1 for text, 3:1 for the border.
- States: all 6, not just default.
- Primary: one per screen.
