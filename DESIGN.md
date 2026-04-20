# Design Brief

## Concept
Premium arcade game: Flappy Bird reimagined with an eagle protagonist navigating a parallax city skyline. Dark, sophisticated UI with gold/amber accents and crisp geometric typography.

## Visual Tone
High-energy arcade meets modern minimalism. Bold contrasts between deep navy night sky and golden highlights. Arcade clarity prioritized—high contrast, readable score, clear game states.

## Palette

| Token | OKLCH | Purpose |
| --- | --- | --- |
| Background | 0.12 0 0 | Deep navy night—immersive game environment |
| Primary/Accent | 0.64 0.19 40 | Golden amber—eagle, buttons, highlights |
| Secondary | 0.42 0.15 258 | Steel blue—building contrast |
| Muted | 0.28 0 0 | Dark grey—structural elements |
| Destructive | 0.57 0.24 28 | Warm orange—collision/impact feedback |
| Foreground | 0.92 0 0 | Off-white—text clarity |

## Typography

| Layer | Font | Use |
| --- | --- | --- |
| Display | Bricolage Grotesque | Score, Game Over title, buttons—geometric boldness |
| Body | DM Sans | UI labels, debug info |
| Mono | Geist Mono | Future telemetry/debug console |

## Shape Language
- Game elements: sharp angular (eagle silhouette), circular building windows (lit amber)
- UI elements: 64px rounded pill buttons, subtle card borders
- Spacing: tight arcade density; 8px baseline rhythm

## Structural Zones

| Zone | Treatment |
| --- | --- |
| Canvas | Full viewport, deep navy gradient (night→dawn), parallax city below |
| Score Display | Fixed top-right, bold display font, gold accent, drop shadow |
| Game Over Modal | Center screen, dark card with border, gold button, fade-in animation |
| UI Overlay | Minimal—only score and game-over visible during play |

## Component Patterns
- **Eagle**: Golden silhouette with subtle glow filter, flap animation on input
- **Buildings**: Steel-grey silhouettes, amber window highlights, varying heights for visual rhythm
- **Buttons**: Pill-shaped, gold background, hover opacity transition
- **Modals**: Semi-transparent background, centered card, geometric typography

## Motion
- **Eagle**: flap 0.3s ease-in-out on thrust; fall naturally via physics
- **Buildings**: slide-in 4s linear, continuous loop
- **Parallax**: clouds move 50% speed of buildings for depth
- **Game Over**: fade-in 0.5s ease-in, bounce-scale 0.4s on button press

## Differentiation
Majestic eagle protagonist with distinctive wing silhouette. Buildings rendered as real urban geometry—not abstract pipes. Parallax depth via distinct scroll speeds. Golden eagle accent creates aspirational tone vs. generic flappy bird clone.

## Constraints
- Maintain arcade clarity: 20:1 contrast on game elements vs. background
- No decorative gradients on game canvas—flat color blocking only
- Font sizes: score 32px+, labels 14px, game-over 40px+
- Shadow hierarchy: glow (eagle), subtle drop (score), none on buildings (flat silhouettes)
