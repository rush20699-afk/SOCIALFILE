# SOCIALFILE implementation plan

## Product scope
SOCIALFILE is a fast, one-handed mobile link organizer for saving social-media URLs with a title and description. The first release stores data locally on-device so the core experience works immediately and survives app restarts. It supports creating and managing categories, browsing by social app or category, searching, editing and deleting saved links, and accepting incoming shared-link deep links into the save sheet.

## Project structure
- `app/(tabs)/index.tsx` — dashboard with the brand header, quick-save actions, stats, category shortcuts, and recent links.
- `app/(tabs)/library.tsx` — searchable link library with app/category filter chips and edit/delete actions.
- `app/(tabs)/categories.tsx` — category manager with counts and create-category sheet.
- `lib/socialfile-store.ts` — AsyncStorage-backed persistence, seed data, types, and CRUD helpers.
- `components/socialfile-ui.tsx` — reusable glass cards, app badges, buttons, sheet, and field primitives.
- `app.config.ts` — SOCIALFILE app metadata and deep-link intent configuration.
- `public/manus-routes.json` — route manifest for the Expo web surface.

## Interaction model
- The primary action is always reachable from the dashboard and library header.
- The save sheet asks for URL, title, description, app, and category; title/app/category are prefilled when possible.
- Incoming URLs such as `socialfile://import?url=...&title=...` open the same save sheet with the URL prefilled. The UI also presents a share-intake callout so the direct-share workflow is discoverable.
- Data is optimistic in the UI and persisted after each create, edit, delete, or category change.
- Destructive actions use a controlled confirmation sheet rather than `Alert.alert`, keeping behavior consistent on web and native.

## Design direction
Three possible directions:
- **Aurora glass desk — 0.06 probability:** quiet translucent layers with cyan/violet glows and editorial spacing.
- **Midnight command center — 0.07 probability:** high-contrast dark panels, dense utility controls, and electric blue accents.
- **Soft prism library — 0.87 probability:** warm midnight base, lilac/cyan glass surfaces, large rounded cards, and calm one-handed navigation.

### Chosen style: Soft prism library

**Design Movement:** Soft prism library: a mobile-first glassmorphism system inspired by premium personal knowledge apps, with translucent cards floating over a deep blue-violet atmosphere.

**Core Principles:**
1. One glance should show what is new, what is organized, and how to save next.
2. Glass surfaces are layered, not decorative: hierarchy comes from blur, contrast, and edge lighting.
3. Touch targets stay generous and thumb-friendly; advanced filters remain compact chips.
4. Metadata is scannable before it is detailed: app, category, domain, and date are always secondary to title.

**Color Philosophy:** A dark navy canvas keeps saved content calm and readable. SOCIALFILE's signature prism violet is paired with aqua for action and mint for confirmation; low-opacity whites create the glass without washing out text.

**Layout Paradigm:** A top-to-bottom dashboard with a floating primary save card, asymmetric stat tiles, horizontally scrolling category rail, and stacked link cards. The navigation bar is a quiet glass dock instead of a heavy chrome frame.

**Signature Elements:**
- Prism gradient halo behind the header and save card.
- 1px translucent white borders with soft inner highlights.
- App badges rendered as small color-coded glass pills, making Instagram, YouTube, X, TikTok, and other sources easy to spot.

**Interaction Philosophy:** Taps should feel immediate and lightweight. Buttons use short spring-like opacity feedback, sheets slide from the bottom, and filter chips change state without navigating away. Empty states always include a direct action.

**Animation:** Keep motion to 160–240ms: fade/translate the sheet from 12px below, pulse the save icon only when a shared link is detected, and avoid looping motion in the content list.

**Typography System:** Use the system sans family. Large title 32/38 with bold weight, section title 18/24 semibold, card title 16/21 semibold, metadata 12/16 medium, and supporting copy 13/19 regular. Keep text mostly sentence case.

**Brand Essence:** A calm, personal shelf for the internet's best links; for people who save everything and want to find it again. Personality: calm, clever, dependable.

**Brand Voice:** Short, warm, and useful. Example lines: “Keep the good stuff close.” and “Saved for the version of you who needs it later.”

**Wordmark & Logo:** A rounded square prism mark with two offset bookmark tabs, suggesting both a file and a saved social post; the wordmark is set in a bold, slightly tracked sans.

**Signature Brand Color:** Prism violet `#8B7CFF`, used for the primary CTA glow and active navigation state.

## Technical constraints
- Preserve the fixed Expo/React Native/TypeScript starter and use React Native components; NativeWind is available, but the glass UI uses `StyleSheet` for reliable translucent surfaces across native and web.
- Use AsyncStorage already present in the starter. Do not add a remote auth requirement for this first release.
- Keep the existing app identifiers and scheme; extend Android intent handling for `text/plain` incoming share links without replacing the generated bundle IDs.
- Update icon assets with a distinct square SOCIALFILE prism mark before checkpointing and set the project logo metadata to a durable HTTPS asset URL.
- Declare both managed development processes (`api` on 3000 and `metro` on 8081), run the database sync once, then use TypeScript checks and HTTP/route checks as the main validation evidence.
