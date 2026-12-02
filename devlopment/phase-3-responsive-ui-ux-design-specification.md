# Adsrow Homepage Responsive UI/UX Design Specification

**Phase:** 3 — Responsive UI/UX Design  
**Status:** Corrected — ready for approval  
**Implementation scope:** Existing React homepage only  
**Source of truth:** Approved Phase 2 report, current Adsrow desktop homepage, and the directly inspected `C:\Users\thota\Downloads\adsrow-mobile-home-view.html`

## 1. Design objective

Define how the existing Adsrow homepage adapts across mobile, tablet and desktop. The mobile HTML is the inspected design source for hierarchy and interaction patterns. The existing React homepage remains the authority for wording, section content, pricing, statistics, estimates, business details, routes and functional data.

The design preserves all current homepage content and behavior. The only approved additions are a mobile-only FAQ accordion using exact existing FAQ content and a mobile-only sticky bottom CTA using existing React destinations and business data. The homepage coverage map remains excluded. Individual advertising creatives remain 9:16.

For this specification, **mobile is 320–600px inclusive**. Tablet begins above 600px. The FAQ accordion and sticky bottom CTA are visible only in the mobile range and hidden at every width above 600px.

## 2. Reference and component map

| Design area | Current React implementation | Reference pattern applied |
|---|---|---|
| Header | Shared `Header` rendered by `Layout` | Apply sticky compact mobile header, right-side drawer and WhatsApp shortcut only when `Header` is rendered on the homepage; preserve other routes' header appearance, behavior and navigation |
| Hero | `HomeHero` + `LiveAdScreen` | Copy-first hero followed by one featured live-screen presentation and venue/screen selectors |
| Quick steps | `.home-quick-steps` in `HomePage`: one introductory card followed by three numbered step cards | Compact mobile stack; preserve the non-numbered introduction and all three numbered cards, with no card added, removed or rewritten |
| Proof | `.home-stats-strip` | Three compact metric tiles following the hero/steps |
| Calculator | `Adsrow99Banner` | Full-width calculator card with range control, live figures and CTA |
| Problem / solution | `.home-problem-section` | Short heading and vertically stacked comparison cards |
| Network | `.home-network-section` | Introductory copy followed by three time-of-day cards |
| Venues | `.home-venues-section` + `CardDeckCarousel` | Horizontally browsable venue presentation with clear active item and bounded swipe area |
| Benefits | `.home-benefits-section` + `HomeReasonsHub` | One screen presentation with selectable reasons in a mobile-friendly horizontal/vertical list |
| Advertiser categories | `.home-advertisers-section` | Two-column cards on wide mobile; one column at narrow mobile |
| How it works | `.home-process-section` | Four vertically stacked numbered steps |
| Packages | `CampaignPackagesComparison` | Swipeable/scrollable pack tiles on mobile; multi-column grid on larger widths |
| FAQ | Separate FAQ route has `FaqAccordion` backed by `advertiserFaqs` | Add a mobile-only accordion using exact existing advertiser FAQ data; follow reference's simple expandable rows |
| Venue owner CTA | `.host-banner` | Stacked callout with current copy and current route |
| Final CTA | `.simple-cta` | Copy followed by vertically stacked primary/secondary actions |
| Sticky CTA | No current homepage component | Add reference-style fixed dual action bar on mobile only; hide at final CTA/footer and at tablet/desktop |
| Footer | Shared `Footer` rendered by `Layout` | Apply stacked brand/contact, grouped links and legal-link layout only on the homepage; preserve every item and keep other routes' footer appearance and behavior unchanged |

The coverage map is not an active homepage section and will not be added or reactivated.

`Header` and `Footer` are shared through `Layout`. Every responsive change described for them in this specification is homepage-only and must be scoped to the homepage shell. Do not change their appearance, behavior, link destinations or navigation on any other route.

## 3. Mobile layout specification

### 3.1 Header and navigation

- On the homepage only, keep the header sticky at the top with the Adsrow wordmark/logo on the left. Place a WhatsApp shortcut and a 44–48px hamburger control on the right, in that order. Scope this presentation and its behavior so the shared header stays unchanged on every other route.
- Use the current business WhatsApp destination. Preserve the current React route links and authentication actions in the drawer; do not add reference-only routes or replace existing destinations.
- Open a fixed, full-viewport dimmed backdrop with a right-aligned white drawer, sized to about 280–320px and capped at roughly 85vw. Keep the close control at the top and links in a single vertical list with generous row height (at least 48px).
- Group the existing route links, account actions and homepage actions in a clear reading order. Use the existing route structure. Where navigation points to homepage sections, use the existing component targets once implemented; do not add routes.
- Close the drawer with the close control, backdrop click, Escape, or after selecting a destination. Return keyboard focus to the hamburger after close. Set `aria-expanded` and `aria-controls` accurately and give the drawer a navigation label.
- Prevent background page scrolling while the drawer is open. Keep the header controls visible and operable while scrolling; do not let compact-header behavior hide the menu control on mobile.
- The page scrolls normally beneath the sticky header. Smooth scrolling may be used for in-page navigation, while honoring reduced-motion preferences.

### 3.2 Hero and advertising screens

- Use a single-column reading order: existing eyebrow, existing headline, existing supporting copy, primary CTA, secondary CTA, trust line, then the screen presentation. Align text left as in the reference and retain current React wording and CTA destinations.
- Scale the headline fluidly: approximately 34–38px at 320–390px and 38–42px near 430px, with tight line height and balanced wrapping. Do not hard-break copy to force reference wording.
- Stack the two hero CTAs at 320–390px, each full width and at least 48px high. At 430px they may remain stacked for fidelity and touch comfort; do not place them side-by-side if labels wrap.
- Replace the desktop four-screen wall only in mobile presentation with one featured ad screen and a compact selector for the existing screen/venue examples, following the reference hierarchy. Ensure every existing ad example remains reachable. Keep the selector's labels and screens sourced from current React data; add no new ads, venues or claims.
- Each ad's creative viewport must remain exactly 9:16 (±1% measurement tolerance) at every viewport. Device bezel/chin and venue captions sit outside the creative ratio. Use contain-style presentation or a correctly proportioned viewport; never stretch or crop the ad.
- At 320px, keep the screen centered and sized to the available inner width (roughly 160–190px wide depending on the device frame). Put venue selectors below the screen if the screen-plus-list two-column arrangement would make either text or creative too narrow. At 360–430px, a two-column screen-and-selector arrangement may be used only when the creative remains legible and 9:16.
- Preserve reduced-motion behavior. Do not autoplay venue selection when reduced motion is requested; provide direct selector controls and visible current state.

### 3.3 Quick steps and statistics

- Quick steps: the current React section contains four cards: one introductory card (`ADSROW IN 10 SECONDS` / `Simple as 1·2·3`) followed by three numbered step cards (`01`, `02`, `03`). Preserve exactly those four cards and their current order/copy. Stack them as full-width cards across the 320–600px mobile range; keep the intro card visually distinct and align the number, heading and supporting text consistently in the three step cards. Use compact internal padding and natural height as copy wraps. Do not add, remove or rewrite a card.
- Statistics: retain all three metrics and exact labels/values. Show three compact equal-width tiles in one row where labels fit (reference pattern). At 320px, keep a single row with compact type and adequate padding; if actual content becomes clipped, switch to a two-row layout with the third tile spanning the row rather than shrinking type below readable size. Do not change values or wording.

### 3.4 ₹99 calculator

- Keep the existing `Adsrow99Banner` interaction and source data. On mobile, use a short intro heading/description followed by one full-width calculator panel.
- Put the input label and selected screen count together above the range input. Keep the range thumb, track and tick labels easy to touch/read.
- Stack result values as three clear metric cells (2 columns with the third spanning, or one column if labels wrap) and put the 30-day total, WhatsApp booking CTA and estimate disclaimer below. Do not hide output fields.
- Preserve exact current calculations, prices, estimates, disclaimer, animated value behavior, and WhatsApp query payload. Keep horizontal overflow contained to none; the range control must fit the content width.

### 3.5 Problem / solution

- Retain the existing problem heading and paragraph, followed by the four comparison cards in their present sequence.
- Stack cards in one column at 320–430px. Use compact icon + text rows with the solution card visually distinguished by existing brand styling. Do not collapse or omit explanatory copy.

### 3.6 Network showcase

- Keep the current network introduction, title and description above three time-of-day cards.
- Stack the cards vertically at 320–430px with equal visual rhythm and readable labels. At 430px, cards can become a three-column row only if all descriptions remain legible; otherwise keep the stack.
- This is the existing morning/noon/evening network section. Do not add a map or coverage claims.

### 3.7 Venue carousel

- Retain the six existing venue items, images, copy, accessible descriptions and full-network link.
- Follow the reference's horizontal browsing pattern on mobile: a bounded rail of cards with one active/primary card, visible neighboring-card cue, scroll snapping, and a clear position indicator. Keep previous/next controls usable and retain current pointer/touch navigation. Keep the carousel itself as the horizontal scrolling region; the document must not scroll sideways.
- Keep active card text and CTA visible below its image or in a clear card body; allow the card height to grow for wrapped copy. Avoid placing small text over the photo.
- Honor reduced motion by disabling automatic movement/transitions while retaining manual controls. Pause automatic movement while the user interacts, consistent with current behavior.

### 3.8 Benefits / reasons

- Retain all six existing reasons, current creative, labels and copy.
- On mobile, show one featured screen/reason at a time and a horizontally browsable selector list or stacked selector buttons. The active reason is clearly marked with text/state, not color alone. Keep all reasons directly selectable; autoplay must stop when reduced motion is preferred and must not interrupt reading or focus.
- Maintain the ad-screen creative's 9:16 aspect ratio where it represents an individual ad creative. Section decor or device framing does not count as creative area.

### 3.9 Advertiser categories

- Retain all six category cards and exact copy/venue labels.
- Use a two-column grid at 390–430px if headings and labels fit without clipping. Use one column at 320–360px. Cards have equal horizontal gutters and natural content height; do not set fixed heights that truncate categories.
- Keep focus behavior and decorative icons non-interactive.

### 3.10 How it works

- Keep all four existing process steps and the existing “See the Full Process” destination.
- Use a vertical numbered sequence on mobile, preserving order. Each step has an icon/number, title and description with clear spacing; the CTA is full width below the sequence at narrow sizes.
- Do not replace this with the reference's three different step copy.

### 3.11 Campaign packages

- Keep current package names, descriptions, rates, terms, CTA links and audience-fit chips exactly.
- At 320–430px, use a one-card-at-a-time horizontal snap rail with a visible next-card cue, position indicator and all existing package cards reachable. Do not reduce or hide prices/terms. The CTA above the cards becomes full width and stacks with its heading/copy.
- Ensure the final card and audience-fit controls are reachable by touch; no nested horizontal scrolling regions.

### 3.12 FAQ accordion (mobile only)

- Display only from 320px through 600px inclusive. Hide the entire FAQ section above 600px, including all tablet and desktop widths (such as 601px, 768px, 1024px and 1440px).
- Place it after packages and before the venue-owner/final CTA flow, matching the reference's hierarchy. Use the short section heading and simple separated expandable rows from the reference.
- Use only exact existing advertiser Q&A entries from `advertiserFaqs` in `src/lib/siteContent.js`, including any existing contact links. Do not copy, paraphrase or infer answers from the reference HTML.
- Each row is a keyboard-operable button with an accessible name, `aria-expanded`, and a controlled answer region. Show a plus/minus or equivalent clear open state, animate only when motion is allowed, and support opening/closing with touch. Preserve the separate `/faqs` page unchanged.

### 3.13 Venue-owner CTA and final CTA

- Venue-owner callout: retain its current headline, paragraph, venue chips and `/host-a-screen` link. Stack content and full-width button vertically; use the established Adsrow blue-only UI palette with white text and existing approved contrast treatment. Do not add green, mint or teal UI accents.
- Final CTA: retain existing copy and `/contact`/WhatsApp destinations. Center or left-align copy according to the reference's final block hierarchy; on mobile, stack actions full width with the primary action first.
- Keep comfortable scroll clearance above the sticky bar when it is visible.

### 3.14 Sticky bottom CTA (mobile only)

- Show a fixed, full-width bottom bar only from 320px through 600px inclusive. Use the reference's two-action arrangement and existing React destinations/business data (current WhatsApp action and current campaign/contact action); do not use reference-only paths or prefilled pricing claims.
- Use two buttons in a balanced grid, each at least 48px high, with concise labels that match the existing React action purpose. Account for `env(safe-area-inset-bottom)` and keep the bar within viewport width.
- Add mobile content clearance equal to the bar's rendered height plus safe-area inset so the last page content and controls can be scrolled above it.
- Hide the bar when the final CTA or footer enters view; show again when the user scrolls back into the main content. Also keep it absent while the mobile navigation drawer is open. The hide/show transition should not shift document layout.
- Never display the sticky bar above 600px. Confirm it is absent at 601px, 768px, 1024px and 1440px.

### 3.15 Footer

- On the homepage only, preserve the current Adsrow logo, brand description, location, company/support/phone details, all current Explore and For Business links, campaign CTA, copyright and sign-off. The Footer is shared through `Layout`; scope any responsive footer treatment to the homepage shell and leave its appearance/content/behavior on every other route unchanged.
- Stack brand/contact first, then link groups in a two-column grid at 390–430px. At 320–360px, use stacked groups or a carefully spaced two-column list if no item wraps awkwardly. Keep every link visible and touch-operable; do not collapse content behind an unapproved accordion.
- Keep the bottom copyright/sign-off in a clear stacked row. Add safe-area/page clearance so sticky CTA hiding at the footer does not obscure the final links.

## 4. Tablet behavior

Tablet layouts (601–1050px) on the homepage should use available width to reduce excessive vertical scrolling while retaining mobile content order and touch usability. They should not simply scale the mobile design up or squeeze the desktop design down. Shared `Header` and `Footer` adjustments at these widths must also be limited to the homepage; all other routes retain their current presentation and navigation.

- **Header:** At intermediate widths, use the compact route menu/drawer when the full desktop navigation cannot fit naturally; keep logo, menu control, and auth/account access available. Preserve active routes and current auth actions.
- **Hero:** Use a balanced two-column layout when both columns have enough room: copy and actions on one side, a proportioned screen presentation on the other. Keep each creative 9:16. Avoid the four-screen composition becoming too small; prefer a clear featured screen and selectors if space is constrained.
- **Steps/statistics:** Quick steps use two columns; statistics remain a three-item row.
- **Calculator/problem/network:** Calculator can use copy and controls/results in two columns. Problem section can use copy beside comparison cards. Network intro sits above three cards or beside them only when labels remain readable.
- **Venue/reasons:** Keep the horizontally browsable pattern and touch controls. Allow larger card widths and show a neighboring-card cue; retain the same items and active state.
- **Categories/process/packages:** Categories and packages use two-column grids. Four process steps use two columns. Preserve the full copy and action links.
- **FAQ/sticky CTA:** Both are hidden at every width above 600px, including throughout the tablet range. Specifically verify absence at 601px, 768px and 1024px.
- **Footer:** Use two-column link groups with the brand/contact column spanning as needed; maintain natural wrapping.

Use content-driven transition points rather than fixed per-device queries. The existing site already changes some layouts around 600–680px, 820px, 980px and 1050px; implementation should consolidate/adjust only where the actual component fit requires it, without changing desktop behavior.

## 5. Desktop preservation specification

- At 1440px, preserve all current homepage content, ordering, copy, spacing, typography, colors, card treatment, imagery, animation, navigation, footer, routes and interactive behavior.
- Keep the current desktop hero composition, existing two-column/three-column grids and carousel presentation. Mobile-only transformations must be activated only within mobile layout rules and must not leak into desktop selectors.
- The FAQ and sticky CTA are hidden at all widths above 600px, including desktop. Neither addition changes desktop content flow, section order, layout, styling or functionality.
- Any shared component styles introduced for mobile must be scoped to the homepage/component and the mobile range. Existing desktop styles remain the controlling presentation outside that range.

## 6. Type, spacing and visual rules

### Typography guidance for mobile additions/overrides

The app uses Manrope for display/section headings and DM Sans/Manrope body tokens. Keep that identity and hierarchy.

| Role | Mobile target | Notes |
|---|---:|---|
| Hero H1 | 34–38px at 320–390px; up to 42px at 430px | Tight leading; natural line wrapping; preserve exact text |
| Section H2 | 26–32px | Use a fluid scale; avoid desktop-sized headings on narrow screens |
| Card H3 | 18–21px | Allow two-line headings and natural card height |
| Body copy | 16–17px | Line height around 1.5–1.65; no fixed-height truncation |
| Supporting labels | 13–15px | Use for category labels, stats captions and venue metadata |
| Eyebrow/caption | 12–13px | Short, clear, sufficient contrast; do not use for essential body information |
| Controls | 15–16px | Button/link line height and labels remain readable |

These are mobile design targets, not permission to change desktop type sizes. Respect browser zoom and user text scaling.

### Color system

- Use only the established Adsrow blue brand palette for newly specified interface accents and controls, with white text and the existing approved neutral/contrast treatments.
- Do not introduce green, mint or teal UI/design colors for buttons, active states, icons, indicators, borders or section accents.
- Preserve the current supplied advertising creative artwork exactly. Its embedded campaign colors are content, not new interface palette choices; do not recolor or alter the creatives.

### Spacing and surface system

- Use a 4px base rhythm: common gaps 8, 12, 16, 20, 24, 32, 40 and 48px.
- Mobile side gutters: 16px at 320–390px; 18–20px at 430px. Keep at least 12px between separate card edges and 16px between unrelated controls.
- Mobile section spacing: generally 40–56px vertical, reduced to 24–32px between tightly related subsections. Avoid compressing sections so much that the reference hierarchy is lost.
- Cards use existing Adsrow palette, border/radius language and contrast. Keep card padding about 16–20px mobile; do not introduce new color families or decorative patterns.
- Keep button/interactive hit areas at least 44×44px; primary mobile CTAs and sticky actions should be at least 48px high.

## 7. Image and aspect-ratio rules

- Every individual advertising creative viewport is 9:16 at all tested sizes (±1%). The hardware frame, bezel/chin, venue label and controls sit outside that ratio.
- Do not stretch, crop, mask text/QR areas, or derive a new campaign image. Keep current creative content and any screen controls outside the creative bounds.
- Venue photography preserves its current image intent and focal point. Crop only the existing venue photo to its card frame with a deliberate focal position; never crop the live ad creative.
- Logos remain uncropped and proportional. Icons may scale within their existing shape.
- Avoid fixed heights that distort media; size the frame from its width/aspect ratio and allow surrounding copy to flow.

## 8. Interaction and accessibility behavior

- Preserve all existing routes, auth states, Supabase behavior, CTA destinations, calculator logic, venue controls and carousel content.
- Mobile drawer: button semantics and labels, expanded state, Escape/backdrop/close/link handling, focus return, and background scroll lock.
- Hero screen selectors: visible active state, keyboard operation, accessible selected state, all existing screen examples reachable, no autoplay under reduced motion.
- Calculator: label remains associated with range control, screen count and derived outputs remain visible, dynamic values are announced accessibly, and focus remains visible.
- Venue carousel: native touch scrolling/swiping is bounded to the rail; previous/next controls remain available; no essential action depends on hover.
- Benefits selector: keyboard and touch selection, visible current state, no focus stealing from automatic changes.
- FAQ: mobile-only; exact data; one question toggles its answer, expanded state is announced, answer links remain operable, reduced motion disables animated expansion.
- Sticky bar: mobile-only; no overlap with content, browser safe area, drawer, FAQ answers or focused controls; hide at the final CTA/footer.
- Honor `prefers-reduced-motion` across hero, stats, benefits, carousel and CTA transitions. Keep all content and manual controls available when movement is reduced.
- Maintain visible focus indicators and readable contrast using the current Adsrow design tokens.

## 9. Mobile / tablet / desktop comparison

| Area | Mobile (320–600px) | Tablet (601–1050px) | Desktop (1051px+, reviewed at 1440px) |
|---|---|---|---|
| Header | Homepage-only sticky logo + WhatsApp + hamburger; right drawer | Homepage-only compact nav/drawer when full nav does not fit | Existing header/navigation unchanged on all routes |
| Hero | Copy-first stack; single featured screen with selectors; stacked CTAs | Balanced copy/screen two-column where content fits | Existing hero composition unchanged |
| Steps | One intro card then three numbered cards, stacked | Two-column grid retaining the intro card and three numbered cards | Existing four-card desktop layout unchanged |
| Statistics | Three compact tiles; wrap only if content clips | Three-column row | Existing presentation unchanged |
| Calculator | Intro then full-width control/results card | Copy and calculator can sit side-by-side | Existing layout unchanged |
| Problem/network | Copy and cards stacked; network cards stacked | Copy beside problem cards; network cards can form a row | Existing layouts unchanged |
| Venues/reasons | Bounded horizontal browsing; one active item | Larger horizontal cards and controls | Existing desktop carousel/reasons layout unchanged |
| Categories/process/packages | 1–2 columns; horizontal snap package rail | 2-column grids | Existing grids unchanged |
| FAQ | Visible accordion, exact existing Q&A (320–600px only) | Hidden above 600px | Hidden |
| Sticky CTA | Fixed dual action, safe-area aware, hides near final CTA/footer (320–600px only) | Hidden above 600px | Hidden |
| Footer | Homepage-only stacked or two-column links; all content retained | Homepage-only two-column layout | Existing footer layout unchanged on all routes |

## 10. Responsive transitions

These recommendations define behavior; they do not prescribe implementation code or require one media query per tested viewport.

- **Mobile composition:** 320–600px inclusive. One-column content, mobile drawer, featured hero screen, mobile-only FAQ and sticky CTA. The FAQ and sticky CTA stop displaying above 600px.
- **Narrow-to-wide mobile adjustment:** Around 390–430px, use two-column advertiser category cards only if copy fits; keep one-column fallbacks at 320–360px. The mobile-only FAQ and sticky CTA are hidden starting at 601px.
- **Tablet composition:** 601–1050px, depending on component fit. Use two-column content/cards and compact navigation where needed; preserve the mobile reading order and touch interaction. The FAQ and sticky CTA remain hidden.
- **Desktop composition:** Existing desktop design outside the responsive transitions. Do not introduce desktop restyling as part of this scope.
- Let text length, card fit and control reach determine exact breakpoints. Check for intermediate widths around each actual transition to catch wrapping/overflow.

## 11. Design validation checklist

Review at the required viewport widths and record pass/fail per section. Also check 600px and 601px to verify the mobile-only feature boundary:

- **320px:** No horizontal document scroll; logo, WhatsApp and menu fit; drawer content fits; hero copy and 9:16 creative readable; CTAs full width; stat labels not clipped; cards stack; sticky bar does not cover content.
- **360px:** Verify text wrapping, touch gaps, calculator values, range/tick readability, venue card swipe, packages and FAQ rows.
- **390px:** Verify intended two-column category card threshold and section gutters; active hero/reason/venue indicators remain clear.
- **430px:** Confirm wider mobile composition does not introduce awkward empty space or force unreadable multi-column cards; sticky bar remains mobile-only and safe-area aware.
- **600px:** Last width in the mobile range; FAQ and sticky CTA are visible and fit without covering content.
- **601px:** First width above mobile; FAQ and sticky CTA are hidden. Tablet layouts begin adapting without clipping.
- **768px:** Treat as tablet. Two-column layouts should emerge naturally; FAQ and sticky CTA remain hidden; navigation remains usable; 9:16 creative remains intact.
- **1024px:** Verify tablet-to-desktop transition, current route/auth controls, readable grid widths, and absence of mobile-only FAQ/sticky CTA.
- **1440px:** Compare against the existing desktop baseline. Existing content, section order, layout, styling, animation, navigation, carousel, calculator, footer and routes must remain unchanged; FAQ and sticky CTA are hidden.

At all sizes, test keyboard and touch interactions, reduced-motion preference, drawer open/closed states, FAQ open/closed within 320–600px, and sticky bar at main content and final CTA/footer within 320–600px. Confirm both features are hidden at 601px and above. Check signed-in/signed-out header states and calculator/venue controls. Validate that each individual creative—not only its outer screen frame—measures 9:16.

## 12. Approval status and implementation boundary

This is a design specification for review. It does not change application files or start implementation. Existing content and data remain authoritative; the mobile HTML contributes only approved visual hierarchy and interaction patterns. Phase 4/5 work must wait for approval of this specification. Phase 2 scope decisions remain in force, including homepage-only scope, no map, no route/backend/auth changes, and exact preservation of desktop behavior.

**Approval requested:** Approve the Phase 3 Responsive UI/UX Design Specification before implementation proceeds.
