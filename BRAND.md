# Sendy Brand System

Single source of truth for the **app**, **website**, and **ads/print** so every
surface feels like one brand. Extracted from the logo + ad set in `assets/`
(`sendy-logo.jpg`, `hero-ad.jpg`, `returns-ad.jpg`, `container-mockup.png`).

## Personality
Playful, warm, friendly, retro-modern. A cute mascot does the talking; the tone is
punchy and human. Voice examples: *"Send everything with Sendy," "Sendy makes
returns fun," "The company that delivers™."*

## Mascot
A thick-outlined delivery boy — orange cap + shirt, white face with peachy cheeks,
holding a kraft package. He is the hero of every surface (logo, ads, container,
and the app's animated welcome character in `assets/welcome.mp4`). Use him for
empty states, onboarding, loading, and hero moments.

## Color
| Token | Hex | Use |
|---|---|---|
| Orange (primary) | `#D96727` | wordmark, mascot, CTAs, key accents |
| Orange dark | `#B5531E` | pressed/hover, depth |
| Orange tint | `#FBE3CE` | soft fills behind orange |
| **Sage** | `#D8E6D3` | **primary brand background** (logo + both ads sit on sage) |
| Sage dark | `#C2D6BC` | borders, section dividers on sage |
| Sand | `#F1E7C6` | pale cream-yellow headline accent (the ad headlines) |
| Cream | `#F5EFE6` | warm neutral app background / cards |
| Ink | `#16231B` | green-black: body text, outlines, "LOGISTICS" |

Notes:
- **Sage is the signature surface**, not cream. Lead hero/auth/marketing screens with sage.
- There is **no bright forest green** in the brand. A deep evergreen `#2E6B4F` is the
  only secondary green (used for the driver role); never `#398040`.
- Mascot/illustration outlines are ink black; fills are orange + white + kraft.

## Type
Two-part lockup, mirrored in UI:
- **Display — Fredoka** (chunky, rounded, retro). Wordmark, headlines, screen titles.
  Weights: 500 / 600 / 700.
- **Body — Space Grotesk** (geometric sans, stadium "O"s — matches "LOGISTICS").
  Body copy, labels, buttons. Weights: 400 / 500 / 600 / 700.

In the app these are `fonts.*` in `constants/theme.ts`; load via
`@expo-google-fonts/fredoka` + `@expo-google-fonts/space-grotesk`.
On the web, load the same two families from Google Fonts.

## Shape & motion
- Generous rounding everywhere (cards, buttons, chips) — see `radius` tokens.
- Thick black outlines on illustrations; soft shadows on UI.
- Mascot animates (the welcome video) at brand moments; keep it muted + looping.

## App ↔ Website parity checklist
- [ ] Same hex tokens (orange / sage / sand / cream / ink).
- [ ] Fredoka for display, Space Grotesk for body on both.
- [ ] Sage as the default hero/marketing surface.
- [ ] Mascot present in onboarding / empty / hero states.
- [ ] Evergreen `#2E6B4F` (never `#398040`).
