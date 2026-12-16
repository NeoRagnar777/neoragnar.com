# Neo Ragnar design system — “Mono Neon”

Two layers. A restrained **monochrome base** does the structure; a thin **neon HUD
layer** adds the cyberpunk character. Style must never get in the way of reading a
spec or buying a license.

Tokens: [`design/tokens.json`](design/tokens.json) (source of truth) →
[`src/styles/tokens.css`](src/styles/tokens.css) (CSS variables) →
[`src/styles/global.css`](src/styles/global.css) (Tailwind theme + component classes).

## Layer 1 — the mono base

1. **Near-black, white and two greys.** `bg #090909`, `surface #111`, `raised #181818`;
   text `fg #fff`, `fg-2 #8f8f8f`, captions `fg-muted #808080`. No brand-coloured
   backgrounds.
2. **Weight comes from colour, not boldness.** Headings are weight 400; hierarchy is white
   vs grey. Body 450, buttons 550.
3. **The two-tone headline** is the signature: same size and weight, first line white,
   second line grey — `<h2 class="t-h2">Claim<span class="sub">clarification</span></h2>`,
   or the `SectionHead` component.
4. **Hairlines, not shadows.** Structure is 1px `border`. Feature grids are hairline-ruled
   cells with no fill (`.ruled`).
5. **Pills for actions, soft rectangles for content.** Buttons `rounded-full`
   (`.btn-primary` white, `.btn-secondary` grey, `.btn-ghost`); cards `radius-md`
   (`.panel`); controls are 12px-radius rectangles (`.field`).
6. **Air.** 96px section padding on desktop (64px on phones), 1280px container.
7. **Voice.** Short declarative sentences, sentence case, no exclamation marks, no emoji,
   no superlatives. Headline = claim, second line = clarification.

## Layer 2 — the neon HUD

| Element | Class / component | Rule |
|---|---|---|
| Terminal eyebrow | `.eyebrow` (`// 01 PRODUCTS`) | Mono, uppercase, `//` and index in neon. One per section. |
| Cut-corner panel | `.hud` (+ `.hud-scan`) | 16px cut on two corners, gradient hairline, faint scanlines. Use for diagrams and one highlight block per page — not for every card. |
| Corner brackets | `.brackets` + `.bk.tl/.tr/.bl/.br` | Frame a focal element. |
| Grid field | `.grid-bg` | Behind the hero only, masked to fade out. |
| Scan sweep | `.scan-sweep` | Runs twice after load, transform-only. Never loops. |
| Caret | `.caret` | Terminal blocks only; blinks a few times then stops. |
| Glitch | `.glitch` | Logo hover only. |
| Status chips | `.chip-neon/-safe/-warn/-hot` | State, never decoration. |

**Neon colours carry meaning — one each:**
`neon #3ee6ff` signal (focus, active, links, price) · `hot #ff3d8b` loss / limit / stop ·
`safe #8dff6a` protected / break-even / active · `warn #ffc23d` placeholder / draft / caution.
Never use them as large fills; never put body text in `hot` below 16px.

## Product visuals

`ProductVisual.astro` draws original SVG diagrams of a tool's **mechanism** (equity floor
and lock, stepped trailing stop, break-even move and partial closes, on-chart HUD).
They are always labelled “Illustration · not trading data”, use the meaning colours above,
and never show results, balances growing or anything resembling performance. No stock
photos of people; no artwork from games, films or other brands.

## Placeholders must look like placeholders

`coming-soon` and `draft` products get the amber hazard stripe (`.placeholder-stripe`), a
`Coming soon` chip, a warning notice and a Notify-me form instead of a buy button.

## Accessibility and performance rules

- Text contrast ≥ 4.5:1 (all tokens above qualify on `bg`; `fg-muted` is for 14px+ meta).
- Focus: 2px neon outline, offset 2px, on every interactive element.
- Hit targets ≥ 44px. Mobile menu is a native `<details>` and works without JavaScript.
- Motion: only colour, opacity and transform; 75–150ms for UI; decorative motion is
  finite and fully disabled under `prefers-reduced-motion`.
- Fonts are self-hosted (no third-party font requests). JavaScript only in islands that
  need it (filters, forms, cart, purchases).
