# Signs of slop

Note the location and impact of each issue. Treat the signs as prompts to investigate. Their fixes are starting points when a pattern obscures content, repeats without a purpose or clashes with the existing system. Preserve patterns that help users complete the task or express the established brand.

## Structure and editorial repetition

- Small uppercase labels repeating the heading, decorative section indices, or the same arrow on every action → keep cues that convey a category, sequence, destination or interaction. Cut the rest.
- Slogan stacks and benefit-only sections → look for what the product actually does, what a person puts in, what comes out, and what they can do next. Use supported examples or link to existing evidence.
- The same box around unrelated kinds of content → check what each boundary communicates. Use a shared list or table for peers, and section-level grouping for a single idea. Keep cards that carry their own selection, action or boundary.
- Every section has the same centered heading and grid → read the headings in order. Check whether they answer the reader's questions in sequence and whether each group's form suits its content.
- A beautiful chart whose series, units or comparison period are hard to identify → identify each from the source and check that a reader can answer the actual comparison. Flag missing context.

## Surfaces and color

- Gradients repeating across unrelated surfaces and actions → reserve emphasis for useful hierarchy or a recognizable brand treatment
- Gradient text with uneven legibility → use a readable fill or change its background. Check the weakest point of contrast
- Colored glows, like `shadow-[0_0_20px_rgba(139,92,246,0.5)]`, `drop-shadow` on emoji or glowing pills → remove, depth from surface steps and hairlines
- Radial color washes or blurred blobs behind content → remove
- Loud borders used for decoration → quiet separators. Keep sufficient contrast for borders that identify controls and states
- Many near identical tints of the same hue for text, like five lavenders → three text roles from one neutral ramp
- Every element highlighted, so nothing stands out → restore a hierarchy. Keep color roles that users recognize
- Glass cards with a white inner highlight and a colored shadow → plain raised surface with a hairline

## Type

- Heavy headings competing across the screen → choose weight and size by hierarchy
- Uppercase labels with wide tracking, like `NAVIGATION` or `PAID THIS MONTH` → sentence case at normal or slightly open tracking
- Similar elements styled at many sizes and weights → make text roles consistent
- Inconsistent formats for comparable numbers → align formats and use tabular figures. Preserve precision that matters to the task
- Negative letter spacing on small text → zero or slightly positive
- The same ornamental italic span on every heading → keep emphasis where it adds meaning or is part of the brand's type treatment

## Icons

- Emoji as nav icons, label decoration or status, like 🏠 📥 🚀 💰 ⚠️ 📈 🔥 😬 → one line icon set or nothing
- Emoji inside pills and counts, like `18 👤` → plain number
- Icons in many sizes and colors → one size, one stroke, text role color
- Icons nudged off the column → same icon box width in every row
- A sparkle ✨ for anything AI → remove or use a plain icon only where it explains something

## Spacing

- Arbitrary values, like `mt-[13px]`, `ml-[7px]`, `h-[31px]` → steps on the 4px scale
- Comparable rows with inconsistent padding or alignment → give them a shared rhythm and space to wrap
- Groups that sit closer to their neighbours than to their own items → smaller gaps inside groups, bigger between them
- Uneven padding inside sibling cards → one padding
- Big empty gaps above a section and cramped space below it → balanced rhythm

## Copy

- Greeting headlines, like `Welcome back, Alex! 👋` → the page or period as the title
- Exclamation marks and `!!` → plain statement
- Changes without a comparison period, like `+12%!!` → name the period from the source or flag it for the handoff
- Wordy placeholders, like `Search anything...` → `Search`
- Hype words, like supercharge, seamless, unlock, magic, revolutionize → what the thing actually does
- Trailing periods on labels and buttons → none
- Fake looking data, like `$123,456` or `[X]` → plausible numbers

## Components

- Glowing pills for routine counts, plans or shortcuts → simpler metadata or a keycap. Keep status easy to distinguish
- `PRO`, `New ✨`, `Beta 🚀` badges everywhere → remove or one quiet text badge
- Every element a full pill, from search to buttons to cards → radius by size, nested radius math
- Chart effects or arbitrary colors that compete with the data → simplify the encoding and keep each series the task needs
- Every chart or stack in several shades of the accent, so nothing leads → neutral steps with the accent only on the one thing that matters
- Mini charts that repeat the same information as the figure → the figure, its label and its change
- Equal cards for information of unequal importance → give the primary view more space. Keep aligned peers for comparison
- Generic placeholder logo effects → simplify the mark within scope and keep the exact product name

## Landing pages and heroes

- A pill badge above the headline, like `✨ Introducing X 2.0` → remove, or a quiet text link if it is real news
- A headline that could fit any product, like `Supercharge your workflow with AI` → say what the product does for whom
- Gradient or shimmer on the headline → solid text
- Floating blobs, orbs, grids and glowing lines behind the hero → plain background or one real product visual
- Stacked, centered sections that bury the main action or product → change the composition around what visitors need first
- Too many actions competing for the same decision → group the relevant options and clarify their priority. Preserve independent paths users need
- `Trusted by 10,000+ teams`, `Loved by 10,000+`, rows of avatar dots or five stars without a source → ask if it is real, then make it quiet and specific or remove it
- Parallax and elements floating on scroll → static layout, motion only with a purpose
- Feature cards with an emoji, a bold title and a vague line each → make the copy concrete and remove redundant decoration

## Visuals

- Glossy 3D blobs, orbs, liquid chrome shapes or a purple nebula as the hero visual → the product itself or one concrete metaphor for what it does
- Stock robots, glowing brains, circuit lines or holograms for anything AI → remove, or show what the AI actually produces
- Text, fake buttons or a fake logo baked into an image → real text in the page, a clean image without text
- An image that does not blend into the page, with a hard edge and a different black → background matched to the page and a soft mask at the edges
- A visual on every section → one visual where it helps, usually only the hero

## Motion

- `animate-pulse`, `animate-ping` or breathing glows on things that are not live → static
- `transition-all` and `hover:scale` on cards and buttons → color or surface step on hover, a tiny scale down on press
- Bouncy springs and overshoot on simple UI → one ease-out curve
- Everything flying in on load from different directions → one short fade and rise with a small stagger
- Parallax, floating loops and elements that move on scroll → static layout
- Animating width, height, top or left → transform and opacity

## Right to left

The fixes are explained in [rtl.md](rtl.md).

- Arabic or Hebrew text aligned left, or a page without `dir="rtl"` and `lang` → set both on the root and align to the start
- The sidebar, logo and back arrow still on the left of an Arabic screen → mirror the layout with logical properties
- `ml-*`, `mr-*`, `left-*` and `text-left` in an RTL screen → `ms-*`, `me-*`, `start-*` and `text-start`
- Next and back arrows or chevrons pointing the left to right way → mirror directional icons only, keep media controls and objects as they are
- Progress bars filling from the left → fill from the right
- Letter spacing or `tracking-*` on Arabic, often from uppercase label styles → 0
- Fake italic or fake bold on Arabic, or a Latin font falling back to a system Arabic font → a family drawn for Arabic with real weights
- Cairo or Tajawal on everything with nobody choosing it → a family picked for the character
- Western and Arabic-Indic digits mixed on one screen, like `٣` next to `3` → one digit system
- Latin words or numbers pushing punctuation to the wrong side, or a sign jumping to the end, like `12%+` → `<bdi>` or `unicode-bidi: isolate`, `<bdi dir="ltr">` for signed numbers
- Tight Latin line height clipping dots and vowel marks → 1.6 to 1.8 for body, 1.3 to 1.4 for headings
- Latin punctuation in Arabic, like `,` and `?` → `،` and `؟`
- Arabic hype and greetings, like `تجربة ثورية!` or `أهلاً بعودتك! 👋` → what the product does, the page name as the title
- Gradient text, glow or animation on Quranic or other quoted text → plain text in a reading face, exact from a verified source

## Template look

After the passes, look for places a default still overrides the product's own material, brand or workflow.

- A neutral palette and understated type that erase established brand choices → recover the original expressive roles and adjust the specific treatment that caused friction
- A headline that would fit another product if you swapped the name → say what this product does, with its own nouns
- An empty box or generic picture in the hero → show the product if it helps, or compose the hero around the copy and action
- Reusing the same composition across different tasks → reconsider what should lead, what belongs together and what needs room
- Equally important actions competing with a newly oversized primary button → restore peer access and label each path by its task
