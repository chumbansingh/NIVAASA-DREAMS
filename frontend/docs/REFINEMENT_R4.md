# Refinement R4 — Header, brand lockup and homepage motion

## Scope
Apply on top of R3 and retain all R2 profile, validation and authentication changes. Frontend-only. No new dependencies, database migrations or API changes.

## Design changes
- Original stacked logo and its source image are unchanged. The navigation uses a new horizontal arrangement derived from the original symbol and wordmark, with transparent backgrounds and a lighter dark-theme variant. Both have the same 480 × 144 intrinsic canvas and preserve the proportions of the original symbol and lettering. The desktop lockup is 166 × 49.8 CSS pixels; smaller screens use 150 or 136 pixels of width.
- Header height is 74 px on desktop and 68 px at mobile/tablet widths (plus the one-pixel border). Primary links are separate from account and consultation actions. Theme and menu controls retain 44 px targets.
- Signed-in users have a native Account disclosure with their workspace, own profile and sign-out. The all-device logout confirmation remains. Temporary-password users retain the password setup restriction; engineers see Workspace instead of an inaccessible consultation action.
- Mobile navigation opens at 1180 px and below. Opening focuses the first link, Escape closes the account disclosure first and then the navigation, outside clicks and focus leaving the header close the menu.
- Headline is arranged in three line groups, uses responsive typography, and has a staggered clipped entrance. Supporting copy and buttons follow. Image settles from 1.115 scale over 1.55 seconds with a subtle gradient reveal. It is not hidden and keeps the responsive source set and fetchPriority.
- Offscreen section elements get a prepared state before the IntersectionObserver brings them into view. Content initially in view or above the viewport is not moved backwards. No animation dependency, scroll-event loop or infinite decorative animation. Reduced-motion preference disables motion.
- Theme persistence and shared semantic surface, text and control colours remain from R3. The original logo used elsewhere (footer, etc.) is unchanged.

## Install
From the project root, stop the frontend and extract Nivaasa_Refinement_R4.zip over the repository. Review git diff before committing. No npm install or migration is required.

```bash
cd "$HOME/Documents/GitHub/NIVAASA DREAMS/frontend"
npm test
npm run lint
npm run build -- --manifest
node scripts/verify-build.mjs
npm run dev
```

Expected: 62 frontend tests pass, no ESLint errors. Verify that the original R3 theme initialization still persists the selection across refreshes. Check both themes and the three actual account roles using your running backend. The full production build must be tested locally.

## Verification executed
- 62/62 frontend tests (58 existing + four new header/motion checks) passed.
- ESLint ran via its Node entrypoint against the reconstructed frontend and passed.
- React components transpiled in an isolated Chromium harness using real React, the actual new components/styles and embedded local image assets; routing and authentication were mocked. Tested theme switching, both logo variants, image load, current role links for client/engineer/admin, forced-password restriction, scroll reveals, mobile menu focus and Escape, outside-pointer dismissal, reduced motion, and width/overflow checks at 320, 390, 768, 1024, 1180, 1181, 1280 and 1440 CSS pixels. No uncaught page errors in that run.
- Desktop light/dark and dark mobile screenshot previews from the harness; sampled animation GIF from the actual CSS animation timeline.
- Vite production build attempted; blocked by the missing Linux-native @rolldown/binding-linux-x64-gnu in the supplied dependencies. Live routing, API authentication, font rendering with the production font resources and Vite asset delivery need local verification. The preview harness does not use the actual Vite app, live PostgreSQL or production router.
- No backend code changed or live backend tests rerun in this frontend-only refinement.

## Local visual acceptance
Inspect header and logo at desktop, tablet, and mobile widths in both themes. Verify Account opens, closes, and links to the correct profile/workspace. Verify consultation routes still require authorization. Refresh homepage with reduced motion off to see the entrance, then scroll to the expertise, project imagery, process and consultation sections. With reduced motion on, content should be stationary and visible. Check browser console, keyboard navigation, all existing dashboard pages, and actual production build.

## Release boundary
R4 is visual refinement only. Email mailbox ownership verification, verified recovery and administrator MFA remain unresolved production release requirements.
