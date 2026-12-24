# Nivaasa Dreams — Refinement R3
## Premium motion and persistent light/dark mode

Prerequisite: the R2 refinement has been applied and its migration 005 has passed locally. This is a frontend-only overlay; it does not include a backend, change authentication, alter database schema, or change dependency versions.

### Implementation
- A shared semantic palette for page backgrounds, elevated surfaces, text, muted text, links, controls, outlines, focus, and neutral/success/error states. The original logo retains a white plate and the branded navy hero and footer retain intentionally light lettering.
- A sun/moon button remains in the header on desktop and mobile. Its accessible name is “Dark mode” and its pressed state indicates whether dark mode is active.
- The non-sensitive preference is stored under `nivaasa.theme` on the current browser origin. The first visit follows the operating-system preference; an explicit choice takes precedence. Changes in another tab are synchronized. Where storage is blocked, the current page still supports switching but cannot guarantee persistence across reloads.
- A tiny same-origin bootstrap runs in the head before the application module. It establishes the root theme and native color scheme without requiring a CSP exception or storing any authentication data.
- Homepage hero text uses a short staggered entrance. The hero image settles from a small scale transform without delaying loading. One IntersectionObserver observes section headings, cards, process steps and the final call to action, and stops observing each item after entry. Content remains visible without the observer. The existing responsive images, high-priority hero image and lazy-loaded pages are unchanged.
- Focus, hover, arrow and card micro-interactions are restrained. The animation CSS respects prefers-reduced-motion. Touch users are not dependent on hover.
- All active public pages, authentication forms, profile, client/engineer/admin workspaces, notifications, error states, tables/cards and native controls share the revised tokens. Unused legacy components were not rewritten.
- The build verifier now checks the theme bootstrap exists in the compiled output.

### Installation (from the project root)
Stop the frontend development server. Review `git status --short` before applying the overlay. Back up or commit intentional local edits.
```
unzip -o "$HOME/Downloads/Nivaasa_Refinement_R3.zip" -d "$HOME/Documents/GitHub/NIVAASA DREAMS"
cd frontend
npm test
npm run lint
npm run build -- --manifest
node scripts/verify-build.mjs
npm run dev
```
No new migration or npm installation is required for an already installed R2 project.

### Actual checks performed
- Reconstructed the source by applying the original archive and previously delivered patches through R2.
- 58 frontend Node tests passed, including the existing 51 and seven added theme/motion tests.
- ESLint passed with zero errors.
- Parsed the modified CSS; all referenced `--nd-*` tokens were defined.
- Tested contrast ratios of the primary text, muted text, brand/link text, action buttons and status foreground/background tokens in both palettes against 4.5:1.
- The Vite build was attempted and failed to start because the archived dependencies do not contain the required Linux-native Rolldown binding. Browser navigation to the isolated preview server was blocked by the environment; no successful visual or live integration test is claimed. The full app needs local rendering checks.
- No backend changes were made; previous backend test results were not re-run here.

### Local visual acceptance checklist
1. Open the home page in light mode and scroll slowly. Confirm hero, cards, images and headings animate once, with no flashes or permanent hidden content.
2. Toggle dark mode using the header sun/moon control. Refresh, navigate among public pages, open a second tab and check persistence. Switch back to light.
3. Check Sign In, Sign Up, password change and consultation/contact forms, including invalid inputs, disabled fields, selects, date/time inputs and submission feedback.
4. Sign in separately as a client, engineer and administrator. Verify the complete profile, all dashboard tabs, cards, status badges, audit details and notifications in both themes. Confirm business workflows behave unchanged.
5. Use the theme button on a 320px and 390px viewport; check mobile menu interaction, Escape and keyboard focus. At 768, 1024, 1280 and 1440px check header spacing and no horizontal overflow.
6. Enable Reduce Motion at OS/browser level and reload; motion should be disabled without hiding content.
7. Check both browser dev tools and production preview for console errors. The full Vite build and manifest verifier must pass.
8. Test with browser storage blocked; switching should still work for the loaded page, but choice may not survive refresh.

### Remaining requirements
R3 only addresses visual experience. It does not implement real mailbox ownership verification, email-based recovery, privileged-account MFA, external audit services, or a full security/accessibility/performance audit. Keep deployment on hold until the agreed security checks are complete.
