# Verify the changed screen

Use the checks that apply to the edits. Capture a baseline before changing the relevant path, using the same data, viewport and starting state for the replay. If the edit changes access to several peer tasks, replay each affected path. Prefer existing project fixtures and tests. Use sample data or a test environment for actions such as saving, sending or deleting.

## Task and states

- Write down the main task in observable terms. For example, filter to unpaid invoices, open one result, then close the detail view and confirm the filter and focus are still in place.
- Check the action's result and any behavior the edit could affect, such as validation, retained input, selection, focus or feedback. Exercise reachable states on that path, including an error or empty state when relevant.
- Verify changed controls with a keyboard. For dialogs and menus, check how focus enters, moves and returns after dismissal. Where a role, accessible name, or dynamic announcement changed, inspect the accessibility tree and use an available screen reader on the affected path when feasible. Report inspection and screen reader testing separately.
- On narrow or touch layouts, check that edited controls stay reachable, that closely spaced targets are easy to activate, and that hover-only information is available another way. WCAG 2.2 AA uses 24 × 24 CSS pixels or a qualifying exception such as sufficient spacing. Give frequent touch actions more room where the layout allows. Check text wrapping at larger text sizes when the edit affects dense controls or copy.
- For a changed chart, answer one real task question from the finished view and check the answer against the source. Verify the relevant units, comparison period and series labels. Check how users get the same information without relying on color, hover or the graphic alone.

## Loading and responsiveness

- When adding a hero image or font, compare how soon the main content appears and whether it shifts as assets arrive. When adding a script, canvas effect, or heavy motion, repeat the interaction while the effect is active and check for delays or dropped frames.
- Use the project's performance tools when available. Compare like-for-like runs and mention the conditions. Local traces and lab checks describe the tested session. Field metrics require real-user measurements.

## Report the evidence

- Give the action and the observed outcome, such as “Saved the reservation with the keyboard at desktop and narrow widths. The success message appeared and focus returned to Reserve.” Name anything important that remains unverified.
- For screenshot or URL-based static handoffs, report what rendered and where. Identify interaction behavior that the working application still needs to implement or verify.
