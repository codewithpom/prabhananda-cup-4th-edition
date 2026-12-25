# Design

A calm, legible school sports programme: dark with yellow, not an esports template.

## Colour (tokens in `src/index.css`)
- `surface` page, `raised` cards and dialogs, `line` decorative borders.
- `text` body, `muted` secondary. Do not fade text with opacity.
- `accent` yellow for the primary action and highlights; text on an accent fill is `text-surface`.
- `danger` errors and destructive actions; `live` only for a match in progress.

## Type
- `font-display` (Space Grotesk) for headings, `font-sans` (Inter) for everything else.
- `font-mono tabular-nums` for scores, times and stats only.
- Nothing below `text-xs` (12px). No arbitrary `text-[..px]` sizes.
- Sentence case. No italic caps, no tracked eyebrows above headings.

## Layout
- Design at 320px first. Breakpoints: `xs` 384px, then Tailwind defaults.
- Touch targets at least 44x44 (`min-h-11 min-w-11`).
- Use `px-safe`, `pt-safe`, `pb-safe` on fixed or edge-to-edge bars (needs `viewport-fit=cover`).
- A deliberate horizontal scroller carries `data-hscroll`.

## Motion and focus
- CSS motion is cut by `prefers-reduced-motion`; wrap the app in `<MotionConfig reducedMotion="user">` for `motion`.
- Never remove the focus ring (`outline-none`) without an equal replacement.

## Components (`src/components/ui/`, default exports)
`Button`, `Field`, `Dialog`, `TeamCrest`, `SectionHeading`, `StatusBadge`. Use these before writing new ones.

## Content
No invented crests, mottoes or facts. Show missing data as missing.
