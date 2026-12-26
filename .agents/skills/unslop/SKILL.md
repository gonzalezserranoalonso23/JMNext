---
name: unslop
description: Audit and refine an existing frontend that feels generic, cluttered or AI-generated. Use for requests to unslop, polish or redesign an existing app, dashboard or landing page from code, a screenshot or a live URL. Derive the direction from the product and preserve its identity and workflows.
license: CC-BY-4.0
metadata:
  author: Connor Love
  site: https://connorlove.com
---

# Unslop

Maintained by [Connor Love](https://connorlove.com).

Licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Unslopping makes an existing screen clearer and more specific to its product. Look for anything that gets in the user's way, from a misleading control to generic copy or competing visual emphasis. Preserve the product's identity, real content and workflows.

Removing slop is only half the job. Ground the screen in the product's actual content, tasks and voice, wherever users benefit from that specificity.

Spend visual emphasis where it serves a task, communicates meaning, or expresses the brand. Preserve the color, type, density and motion that already do that work. A restrained screen can still be generic when its structure and language could describe any product.

Work like a designer doing a redline pass, one layer at a time, across the whole screen.

## What good looks like

- **Hierarchy that matches the work.** Give the main task priority when one dominates. Give peer tasks equal access and comparable information equal visual weight.
- **A recognizable product.** Use the product's own language, content and identity. Show real product material or clearly labeled sample output when it helps someone decide or act.
- **Clear controls and content.** Keep navigation, labels and states easy to scan at the screen's working density.

Which visual styles tend to work, and which fail, is in [references/visuals.md](references/visuals.md). Finished examples to learn from are in [references/refs.md](references/refs.md), and code treatments like drawing an image in glyphs are in [references/effects.md](references/effects.md).

## Run it

1. **Look at the screen.** Find the files that render it. If you can run the app or open the file in a browser and take a screenshot, do it, so you judge what people see and not only the code.
   - Only a link to a live site, no code? Inspect the live page for the audit. For implementation, save it with `node <skill folder>/scripts/snapshot.mjs <url> unslop/original.html` and work on a copy. A local HTML file works in place of the URL. Add `--dark` or `--light` to match the theme the user sees. It also saves `original.live.png`, a screenshot of the live page, so render the saved copy and compare the two before you start. The script scrolls through the page first, so lazy-loaded sections and images are captured. Describe script-drawn animations from the live page when the static copy loses them.
   - Only a screenshot? Use it as the visual baseline. Rebuild it in static HTML first only if a rendered original is needed for comparison or recording.
   - For a redesign from either source, describe the result as a static handoff for the site owner.
2. **Audit.** Identify the main tasks, what success looks like, and which parts of the existing design support them. Read the page in order as well as inspecting individual components. Use [references/signs.md](references/signs.md) for structural, editorial and visual clues, and [references/rtl.md](references/rtl.md) for RTL work. Record the baseline state, actions and observed results when feasible. Rank findings by impact, starting with blockers, then task friction and cosmetic inconsistencies. For each substantial issue, name where it occurs and what it costs the user. Flag existing defects outside scope in the handoff.
3. **Decide how much to change.** Let the impact and scope of the findings determine the work.
   - **Targeted polish.** Fix what the audit found. Keep the existing brand and section order. A single serious defect can call for a focused fix even when the screen looks polished.
   - **Substantial redesign.** Use the relevant passes when multiple layers obscure the task or the composition itself causes friction. Reorder sections within the requested redesign scope when the audit shows a concrete benefit to the task. Preserve the content, workflow and dependencies between sections.
   - **Already works well.** Say so and limit changes to any specific refinement requested by the user.
4. **Set the direction.** Use the five prompts below. Share the direction early for a substantial redesign. For an audit-only request, deliver the findings and direction here. Proceed with edits when the user requested implementation and the product gives a clear direction. Pause when the user asked to approve the direction or a material brand or scope decision needs their input.
5. **Use the passes.** Address in-scope blockers first. Use the passes below in the order that makes related changes easiest to verify.
6. **Check.** Use the checklist below. Read [references/verification.md](references/verification.md) when changing interactions, responsive structure, or assets that affect loading or responsiveness. Repeat the baseline task and inspect the result at the affected sizes and states.
7. **Report** the direction, the meaningful changes, the observed check results and any important gaps. Include an image prompt if it helps the handoff.
8. **Record a video when requested.** Follow [references/story.md](references/story.md). If requested up front, capture each pass as you go.

Use [references/tokens.md](references/tokens.md) when the project needs a starting scale. An established design system and the needs of the task take precedence over these defaults.

## Direction

For a substantial redesign, ground the direction in these five prompts. For a focused fix, state the affected task and the existing design choice or convention that should guide the edit.

- **Product.** Who uses this screen and what task or decision it supports, in one plain sentence.
- **Character.** Describe the voice or character using evidence from the product, brand assets, or audience. Say how it should affect a specific choice.
- **World.** Start with the artifacts users actually work with, such as an invoice, a field recording or a delivery record. Borrow a material or visual treatment when it helps express the product.
- **Moments.** Name the content and actions that should lead. Decide where users need a single starting point and where their tasks are peers.
- **Signature.** Use a detail that helps comprehension or strengthens identity when one belongs. A useful data view, a recognizable type treatment, or a line of copy can carry it.

When the composition is the problem and two plausible directions exist, compare them with real content before choosing. For example, a landing page could lead with sample output or with the task users want to start. Choose based on what visitors need to understand or do, and explain that tradeoff.

Preserve the product name and wordmark. Build around established brand assets, design-system conventions and interaction patterns. Look for evidence in the app, tokens and brand files. An expressive color or effect can belong to the brand even when it resembles a common AI default.

## 1. Spacing

- Use the project's spacing scale or start with a 4px grid. Keep optical adjustments and let content wrap when rows or controls need more room.
- Give comparable rows and cards consistent padding and alignment. Allow their heights to grow for longer labels or larger text.
- Space shows grouping. Space inside a group is smaller than space between groups, so a list reads as one block and sections read as separate ones.
- Things line up. Icons sit in one column, labels start on one line, numbers align right in one column. Nothing is nudged off the line with a stray translate or odd margin.
- Set padding and row height for the working density. Give touch controls room, keep section labels close to their items and allow long labels to wrap.
- Remove one-off values that break the rhythm, like `mt-[13px]` or `py-[11px]`, and replace them with steps from the scale.

## 2. Color

- Start from the established palette. When the app lacks one, a neutral ramp with distinct text and surface roles is a useful baseline for repeated work. Tinted or branded surfaces can work when they preserve readable contrast and clear hierarchy.
- Use distinct text roles so readers can tell primary content from secondary information.
- Use color for hierarchy, meaning and brand expression. Preserve a saturated palette or multiple accents when they support those roles. Keep semantic states distinct within that palette.
- Check each edited text role against the background it actually sits on, including captions, status text, accent fills, overlays and hover or selected states. Aim for WCAG AA, with at least 4.5:1 for normal text and 3:1 for large text.
- Give semantic colors a stable meaning across the affected states, such as red for errors.
- Remove gradients, washes or glows that compete with content or repeat without purpose. Keep an established or purposeful treatment when it supports hierarchy and stays legible.
- Use quiet hairlines for decorative separation. Give essential control boundaries, focus and selected indicators, and meaningful graphics at least 3:1 contrast against adjacent colors. Pair semantic color with a label, shape or other cue.
- Use surface, edge or shadow treatments when they make grouping or elevation clearer.

## 3. Icons

- Replace decorative emoji used as controls or labels with the project's icon set, or remove redundant icons. Preserve emoji that belong to the content or an intentional brand voice.
- Use consistent icon sizes and strokes within comparable controls. Preserve accessible names when replacing icons or trimming visible labels.
- Let icons inherit text color by default. Use a distinct color where it reinforces a meaningful state or category.
- The icon box has the same width in every row and the gap to the label is fixed, 8 or 10, so labels align.
- Drop icons that add nothing, like an emoji in every card title or before every section label. Categories that need color get a small status dot.

## 4. Copy

- Make the product and audience understandable from the headline and supporting copy together. A distinctive headline can stay when nearby copy gives it a concrete meaning. Use facts already supported by the product.
- Cut gratuitous exclamation marks and keep punctuation that serves the brand voice or meaning.
- Replace a generic greeting with the page name or time period when that helps orient the user.
- Short labels. `Search`, not `Search anything...`.
- A change says what it compares to when the source provides the baseline, like `+12% vs last month`. Flag an unknown comparison period for the handoff.
- Use the project's punctuation conventions. Short labels and buttons usually read cleanly without a trailing period.
- No hype words like supercharge, seamless, unlock, magic, revolutionize or game-changing, and no `AI-powered` on everything.
- Claims that cannot be checked, like `Loved by 10,000+ teams` or `10x faster`, become quiet and specific if the user confirms they are real, and are removed otherwise. Ask, and list them in the report.
- Mock data looks real, with plausible numbers and names, never `[X]` or `123,456`.
- Badges like `PRO`, `New ✨` or `Beta 🚀` go away unless the product really needs them, and then they are quiet text.

## 5. Type

- Keep established type when it serves the brand and task. Change it when there is a specific readability, hierarchy or identity benefit. Use the project's type roles or choose a small set suited to the content.
- Start with a small type scale and a few weights. Use size, weight and color where they clarify hierarchy or express the established brand.
- Default to sentence case for routine labels. Preserve established conventions that fit the content and remain readable.
- Small text never gets negative letter spacing. Readability on small text means bigger, a bit bolder or slightly looser. Tight tracking is only for large display text.
- Use `tabular-nums` for aligned figures. Format comparable values consistently and preserve the precision and units a task needs.

## 6. Layout

- Adjust alignment and proportions around the task. When a redesign calls for reordering sections, keep the visual, reading and focus order coherent.
- Size the app shell around the work. A full-width shell suits dense dashboards. A narrow column can help with forms or reading. Keep useful navigation and task conventions.
- Choose hero composition by what people need to see or do first. A scene, a product demo, a focused form or a copy-led hero can each work. Use a split or centered composition when it suits the content and reading order.
- Balance the text and visual together. Leave a calm area for text over a scene and check that it stays legible at each crop.
- Keep useful alternatives together. Let a primary action lead when the task has one. Keep independent, equally important paths similarly easy to reach.
- Use a box when a group needs a boundary, selection state or independent interaction. Shared headings, alignment and spacing can group related content in a list, table or section.
- Keep navigation predictable. On small screens, use the existing responsive pattern or choose one that keeps the essential destinations easy to reach.
- Compose the first screen around the main task or message. Let the content determine the height and keep the next useful section easy to reach.
- On small screens, follow a sensible reading and focus order. Simplify a decorative preview if needed. Keep real data and actions available through reflow or local scrolling for content that needs two dimensions.

## 7. Details

- Keep radius consistent within component families. Let brand, nesting, and the boundary's purpose guide the treatment.
- Style counts and metadata for their importance. A badge can help when users need to spot a state quickly.
- Keyboard shortcuts become small keycaps.
- Give each chart a question to answer. Make units, time range, baseline and series identifiable wherever the task needs them. Compare peers on aligned scales when applicable. Test the comparison with real values or clearly labeled sample data and flag missing source context.
- Highlight the series or period that answers the main question. Distinguish peer series with direct labels, line styles or markers as well as color. Keep meaningful values and comparisons available in text or a table when the chart is the only visual expression of that information.
- Start a stat card with a label, figure and comparison period. Keep a sparkline when the trend helps someone interpret the figure. Remove graphics that repeat the number or fill space.
- Group repeated items in a consistent grid when readers compare them. Vary block sizes when different content or priorities call for it.
- Choose the chart form for the question. Lines can show trends, bars can compare magnitudes, and a table works well when exact values matter.
- Give active and selected items a consistent, distinguishable state. A subtle surface step needs an additional visible indicator when it is too faint on its own.
- Hover and focus states exist and stay inside the palette. A visible focus ring for keyboard users.
- The signature detail from the direction appears where it belongs and nowhere else.

## 8. Visuals

- Remove decorative filler that competes with content or could belong to any product. Keep imagery with a clear role in the product's identity or explanation.
- When a visual helps the landing hero, use it to show something true about the product.
- Lead with data, controls or the real materials people work with on app screens. Use imagery where it helps users recognize, understand or compare content.
- Prefer an existing product view, photo, screenshot or useful sample output when it answers the visitor's question. If a scene adds context or character, make room for readable text at all crops. Build previews with the project's components and clearly illustrative data.
- When a particular visual decision is unresolved, use [references/refs.md](references/refs.md) to study a quality such as crop, contrast or placement. Choose the subject and layout from the product.
- If an asset is unavailable, use a complete text or product-led composition. Record any proposed visual in the handoff.
- How to pick the subject, the prompt recipe and how to place the image are in [references/visuals.md](references/visuals.md). Read it before this pass.

## 9. Motion

- Remove motion that loops for no reason, like `animate-pulse` or `animate-ping` on things that are not live, shimmer on headings, breathing glows, floating elements and parallax.
- Remove `transition-all`, bouncy springs, `hover:scale` on cards and anything that moves more than a few pixels on hover.
- Keep motion that explains something. A hover is a quick color or surface change, a press is a tiny scale down, a menu fades and rises a few pixels from where it opens, a changed number tweens.
- Transition color, background, border, opacity and transform, and name them, like `transition-colors` or `transition-[transform,opacity]` in Tailwind, instead of a catch all. Never animate width, height, top, left, margins or large blurs, they stutter on weak devices.
- One easing curve and a few durations across the screen, from the tokens. Short for feedback, a little longer for things that enter.
- At most one entrance on load, a short fade and rise for the main content with a small stagger. Not every card flying in from a different side.
- Honor `prefers-reduced-motion` for edited motion. Keep the same content, controls and state feedback with nonessential movement removed.

## Preserve

- Preserve the exact product name and established logo. A placeholder mark can be simplified within the requested scope.
- Keep the product's features, workflows and substantive content within the requested scope. Replace illustrative placeholders only where the replacement helps explain the product, and keep sample data clearly identified.
- Keep features, claims and data grounded in the source. Use the product direction to justify new visual treatments.

## Checklist

- [ ] **Product and craft.** The name, real claims and content meaning are preserved. Spacing, labels, type and color support the intended hierarchy and the existing system.
- [ ] **Distinctiveness.** If swapping the name leaves the page equally plausible for another product, check whether the content, sequence or composition can express the actual task more clearly. Keep familiar controls and layouts wherever they help users.
- [ ] **Responsive layout.** Inspect desktop and narrow layouts for structural changes, including reflow at 320 CSS px where applicable. Check long labels, readable media crops and access to all essential actions and data. Confine any necessary two-dimensional scrolling to the component.
- [ ] **Contrast and semantics.** Verify the edited foreground and background pairs in their actual states, including text over images. Preserve accessible labels, meaningful image alternatives and visible, unobscured keyboard focus. Honor reduced motion when the edit touches animation.
- [ ] **Behavior.** Replay the baseline path and confirm its outcome. Exercise keyboard navigation, changed controls and relevant states such as loading, empty or error. Use the project's available tests. For static handoffs, verify the layout and identify interactions that need wiring or verification.
- [ ] **Performance, when affected.** Check whether new assets, fonts or effects delay visible content, shift the layout or slow interactions. Use comparable before-and-after measurements when available.
- [ ] **Right to left.** When applicable, check document direction, logical alignment, directional icons and mixed text according to [references/rtl.md](references/rtl.md).
