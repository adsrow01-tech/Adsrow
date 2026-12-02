# Adsrow Homepage RWD Requirements & Scope Report

**Phase:** 2 — Requirements & Scope Definition  
**Status:** Phase 2 complete — ready for approval  
**Scope:** Existing React homepage only; planning document, no application changes

## 1. Project objectives

Define an actionable implementation plan for adapting the existing Adsrow homepage to mobile while retaining its brand, content, business data and existing desktop content, layout, styling and functionality. The approved mobile HTML has been directly inspected and is the design source for mobile visual treatment and interaction patterns; its markup is not to be copied into the React app.

### Inputs reviewed and limitations

Reviewed the React homepage, shared header/footer, current styles, FAQ page/content data, and the supplied `C:\Users\thota\Downloads\adsrow-mobile-home-view.html` directly. Its section order, navigation drawer, hero screen presentation, calculator, venue rail, FAQ details, footer and sticky bottom CTA were inspected and mapped to the React homepage below. The reference is a visual/interaction guide only: its copy, prices, claims, statistics, paths, company details and standalone HTML/JavaScript are not authority to change the React site's content or behavior. The explicit decisions in this report govern.

No separate Phase 1 audit artifact was located in the Adsrow project workspace or Downloads during this review. The mapping below is therefore grounded in the inspected React source and the reference; it does not attribute undocumented findings to Phase 1. If the audit contains additional findings that should affect scope, attach it before implementation approval.

## 2. Implementation scope

### Included

- The current homepage route (`/`) and its existing sections, including the global header/navigation and footer as they appear on the homepage.
- Responsive presentation at the viewports in section 8, using the existing React app and predominantly CSS media queries, fluid sizing, Flexbox and Grid.
- Mobile layout, type scale, spacing, cards, section order, navigation presentation and footer layout, guided by the approved HTML reference already inspected.
- Accessibility and touch usability improvements that preserve the existing purpose and behavior of homepage controls.
- A mobile-only homepage sticky bottom CTA following the approved reference pattern, wired to existing React destinations/data and made safe around the final CTA/footer. It is hidden at tablet and desktop viewports.
- A homepage FAQ accordion following the approved mobile design, populated only with exact existing FAQ question/answer content from `src/lib/siteContent.js`. It is additive and scoped so it does not restyle, reorder or otherwise change existing desktop sections.
- Minimum JSX/JavaScript adjustments only where current structure cannot support an approved requirement.

### Excluded

- Responsive redesign of any non-homepage route (including `/network`, `/packages`, FAQs, contact, authentication and dashboard pages).
- The coverage map on the homepage, despite any map-related navigation language in the reference.
- Changes to existing homepage copy, section content, prices, statistics, estimates, impressions or other business data.
- New or invented claims, FAQ answers, package terms, venue coverage or other business content.
- New business interactions, new backend/API behavior, Supabase/auth changes, route changes, a separate mobile site, and unnecessary duplicate components.
- Changing or restyling existing desktop content, layout, styling or functionality. New mobile treatments must be isolated to mobile breakpoints; the approved FAQ is an additive, separately scoped section.
- Phase 3 implementation.

## 3. Existing functionality to preserve

- React Router routes and links; the homepage remains `/`.
- Header active-route behavior, scroll compacting, mobile navigation open/close, keyboard dismissal, “More” navigation behavior where applicable, and account links/actions for signed-in and signed-out users.
- Home hero live-ad animation and reduced-motion handling.
- Homepage animated statistics and section entrance behavior, subject to reduced-motion preferences. Their displayed business claims must not be revised as part of responsive work.
- The ₹99 campaign calculator: screen-count range input, derived display values, animated value updates, estimate disclaimer and prefilled WhatsApp enquiry link. The source-of-truth pricing is `src/lib/siteContent.js`; figures and claims require business validation before any change.
- Existing advertiser FAQ answers used for the homepage accordion, taken from `advertiserFaqs` in `src/lib/siteContent.js`; preserve their exact approved wording and any contact links. Do not use reference-only FAQ answers as replacements.
- The sticky CTA's visibility behavior and actions as approved in scope, while keeping its destinations consistent with existing React routes and existing WhatsApp behavior.
- Venue carousel controls, slide selection, touch/pointer behavior, autoplay and reduced-motion behavior.
- Homepage internal links, contact/WhatsApp CTAs, campaign package comparison links, venue-owner link, and footer links.
- Existing Supabase authentication/session behavior and all non-homepage application behavior.

## 4. Mobile design requirements

- Retain Adsrow logo, brand colors, typography identity, voice and existing homepage content.
- Use the inspected approved mobile HTML as a reference for hierarchy, layout and interaction patterns without transplanting its markup or sample content into React.
- Preserve all current homepage content unless a specific copy/content change is approved. Reflow content for a narrow viewport; do not silently omit content.
- Adapt section layouts, card sizing, headings/body typography, spacing, CTA placement, navigation and footer. Keep reading order and visual hierarchy coherent on small screens.
- Preserve the 9:16 aspect ratio of each individual advertising creative, including within any hero rearrangement or featured-screen treatment. Never stretch or crop creative to achieve the layout.
- Prevent page-level horizontal scrolling at 320px and above. Any intentionally horizontally navigable carousel must remain bounded and usable without causing document overflow.
- Ensure interactive targets are comfortably operable by touch; keep visible focus states and sufficient spacing between adjacent controls.
- Respect `prefers-reduced-motion`; animations and automatic movement must remain usable when motion is reduced.
- Show the sticky bottom CTA only in the mobile layout. Hide it at tablet and desktop viewports, including 768px, 1024px and 1440px test widths.
- Apply the FAQ accordion's approved mobile visual treatment without changing the layout or styling of existing desktop sections. Scope its new styles and behavior to the FAQ component/section.

## 5. Existing versus reference section mapping

The supplied reference HTML was directly inspected; the mapping below records its relevant mobile sections and interactions against the active React homepage. Reference-only copy/data/routes are excluded by the established content-preservation decisions. “No matching React section” identifies an approved addition or an explicit exclusion as stated in its row.

| Reference Section / requested feature | Existing React Section | Required Action | New Functionality? |
|---|---|---|---|
| Mobile header and drawer | `Header` in global `Layout`; current responsive panel uses route/auth links, while the reference has a dedicated drawer with anchor links and CTAs | Adapt existing component to the reference drawer pattern where feasible; keep current routes, auth links/actions, active state, Escape/close behavior and approved homepage content. Do not copy reference-only `/partner-form` paths or drawer marketing copy. | Interaction pattern adaptation; existing navigation/auth behavior must be preserved. |
| Hero, proof and ad screen | `HomeHero` + `LiveAdScreen`; `.home-stats-strip` | Adapt hero to the reference's prominent live-screen composition while preserving current React copy, statistics, animation and other content. Each ad creative remains 9:16. | Existing animation/stat count-up preserved; no new business claims. |
| How it works | `.home-quick-steps` (three action cards plus intro) and `.home-process-section` (four steps) | Adapt the reference's compact steps treatment while retaining all current homepage content and wording; do not replace four existing steps with the reference's three steps or copy its prose. Preserve existing CTA route. | No new interaction. |
| ₹99 offer / pricing calculator | `Adsrow99Banner` (`.ar99-calc`) | Adapt layout and input/results to mobile. Keep current pricing, values, formulas, estimate disclaimer and current WhatsApp payload exactly. Reference content is not a data source. | Existing interaction; preserve. |
| Problem statement | `.home-problem-section` | Adapt layout/cards to the reference's condensed problem treatment while preserving the complete existing React content. | No. |
| Venue selection / carousel | `CardDeckCarousel` in `.home-venues-section` | Adapt the existing carousel card/controls to the reference's horizontally browsable venue presentation. Keep existing venue data, accessible controls, pointer/touch behavior and reduced-motion handling; avoid page overflow. | Existing interaction; preserve. |
| Reasons / benefits | `HomeReasonsHub` in `.home-benefits-section` | Adapt existing visual and cards responsively; preserve complete existing content and motion preference behavior. | No. |
| Advertiser categories | `.home-advertisers-section` | Reflow all six current categories and copy; do not substitute the reference's category list. | No. |
| Package comparison | `CampaignPackagesComparison` | Adapt current homepage presentation and route links; preserve package content and all prices/data exactly. | No. |
| FAQ accordion | No active homepage FAQ; separate `/faqs` route uses `FaqAccordion` and `advertiserFaqs`/`venuePartnerFaqs` from `src/lib/siteContent.js`; reference uses expandable FAQ details | Add the accordion using the approved mobile reference's presentation/interaction pattern and exact existing FAQ entries (relevant advertiser questions). Do not copy or paraphrase reference sample answers. Keep the existing FAQ route intact. Scope the new section/styles so existing desktop sections retain their order, layout, styling and behavior. | Yes, approved addition; exact existing content only. |
| Venue-owner and final CTAs | `.host-banner`, `.simple-cta` | Adapt layout while preserving current copy, current contact/WhatsApp destinations, and homepage content. Reference's `/partner-form` destination is not an existing React route and must not be introduced. | No. |
| Sticky bottom CTA (mobile only) | No existing homepage sticky CTA; reference includes a fixed dual-action bottom bar, hidden near the final CTA | Add the approved sticky CTA pattern with current React contact/WhatsApp actions and existing content/data. Show only at mobile layout widths; hide at tablet and desktop widths. Keep it within viewport width, respect bottom safe area, provide content clearance, and hide when the final CTA/footer is reached. | Yes, approved mobile-only addition; validate visibility, destinations and overlap. |
| Coverage map | No active homepage section; map markup is commented out | Exclude from the homepage. Do not activate the commented map or add coverage-map content. | Explicitly excluded. |
| Footer | Global `Footer` in `Layout` | Adapt columns/contact/legal links for mobile; preserve existing React footer content and destinations rather than reference-only company details. | No. |

## 6. Functional requirements

1. All current homepage controls and links remain operable by mouse, keyboard and touch at supported sizes.
2. The mobile menu opens and closes reliably; selecting a link closes it and navigates to the same route as before. Focus remains visible and Escape closes the menu.
3. The pricing slider accepts the same values and produces the same values/WhatsApp enquiry payload as the current implementation. Responsive changes must not change calculations or displayed business data.
4. Carousel navigation remains usable by its existing controls and touch/pointer interaction. Automatic movement continues to respect reduced-motion behavior.
5. Ad creative retains a 9:16 aspect ratio and remains legible; motion remains reduced when requested by the device.
6. Add a homepage FAQ accordion backed by verified existing FAQ entries in `src/lib/siteContent.js`; answers and contact links must match the source content exactly. The `/faqs` route remains unchanged.
7. Add the approved mobile-only sticky bottom CTA pattern with existing React destinations/data. It remains visible during the mobile page flow and hides at the final CTA/footer; it is absent at tablet and desktop widths, respects safe-area insets and does not cover content or controls.
8. Do not add the coverage map. Authentication, Supabase integration, route handling, forms, and non-homepage interactions remain unchanged.

## 7. Technical requirements

- Continue using the existing React application and shared components.
- Use CSS media queries as the primary responsive mechanism. Choose content-driven breakpoints based on actual wrapping, fit and interaction needs; do not add a query for every test width by default.
- Use Flexbox, Grid, `minmax()`, `clamp()` and other fluid sizing patterns where they fit the existing structure.
- Scope new or adjusted homepage styles to homepage/component classes where possible. Inspect existing rules in `src/globals.css` and imported stylesheets before adding declarations; avoid broad selectors that affect other routes.
- Make JSX changes only where the current structure cannot express the approved design. Do not duplicate desktop/mobile components unnecessarily.
- Preserve existing routes, Supabase integration, authentication and application behavior.
- Preserve all existing desktop content, layout, styling and functionality. Keep new responsive styles scoped so mobile rules do not leak to tablet/desktop. At desktop, the approved FAQ may appear only as its own additive section using scoped styles; it must not move, restyle or alter existing sections. The sticky CTA must be hidden.
- Keep content/data changes separate from responsive layout changes and obtain business validation for claims or pricing.

## 8. Responsive testing requirements

Review the homepage at **320px, 360px, 390px, 430px, 768px, 1024px and 1440px**. These are checkpoints, not mandated breakpoints. Also check both open and closed mobile navigation, interactive states, reduced-motion preference, and a representative authenticated header state.

At each viewport verify: no document-level horizontal overflow; readable text and intact hierarchy; no overlapping or clipped content; images and each 9:16 creative retain intended proportions; cards and CTAs fit; carousel remains contained; calculator controls/results are visible; header/footer remain usable. Check sticky CTA visibility at mobile widths and confirm it is absent at 768px, 1024px and 1440px. At 1440px verify all existing desktop content, composition, styling and behavior have not regressed; confirm the FAQ addition is isolated to its own section.

## 9. Acceptance criteria

- **Reference fidelity:** The mobile homepage follows the inspected reference's approved layout and interaction patterns while retaining all existing React homepage content, copy and brand. Reference-only content, claims, paths, prices and company details are not introduced.
- **Navigation:** At widths where the mobile menu is used, the toggle has an accurate accessible name and expanded state; menu links navigate correctly; Escape closes the menu; the menu does not obscure or trap the page unexpectedly; touch targets are at least 44×44 CSS px where practical, with no target below 40×40 CSS px absent a documented exception.
- **Responsive layout:** All seven specified viewport widths render without document-level horizontal scrolling, clipped essential content or overlapping controls. Carousels may scroll within their own bounded region where that is the intended interaction.
- **Typography and spacing:** Text remains legible without forced desktop-scale headings; body copy is at least 16 CSS px on mobile except compact labels/captions with a clear reason; spacing is consistent and supports distinct sections and touch controls.
- **9:16 screen visuals:** Each individual advertising creative retains a 9:16 ratio (tolerance ±1%) at every tested size; no creative is stretched or unintentionally cropped.
- **Interactive components:** Calculator outputs and enquiry content match current logic for every supported screen count; carousel controls and gestures work; reduced-motion preference suppresses nonessential animation/autoplay; all existing CTAs retain their destinations. The FAQ accordion follows the inspected mobile design, toggles by keyboard and touch, exposes correct expanded/controls relationships, and every answer matches an existing FAQ source entry exactly. FAQ styles do not change existing desktop sections. Sticky CTA actions navigate to existing destinations, respect safe-area insets, have at least 44×44 CSS px touch targets, and do not overlap content or controls.
- **Sticky CTA visibility:** CTA appears only at mobile layout widths, is absent at 768px, 1024px and 1440px, and transitions out of view when the final CTA/footer is in view; it does not obscure content, create a layout jump, or block carousel/calculator controls.
- **Accessibility/touch:** All functionality is keyboard accessible with visible focus, meaningful accessible labels, sufficient contrast, and touch target sizing above. No essential information depends on hover.
- **Desktop regression:** At 1440px, all existing homepage content, section order, layout, styling, navigation, footer, carousel, calculator and functionality remain equivalent to the pre-change baseline. The FAQ appears only as an additive section with isolated styles; the sticky CTA is not displayed. No other existing desktop section changes.
- **Existing application:** All routes continue to resolve; Supabase/auth flows and non-homepage pages remain operational and unchanged in scope. No pricing, reach, impression or other business claim changes without written approval and validated data.

## 10. Risks and dependencies

| Risk / dependency | Potential impact | Mitigation / decision |
|---|---|---|
| Phase 1 audit findings are not available as a separate file in the reviewed project workspace/Downloads | This report cannot cite audit-specific findings or defects | The reference has been inspected directly; attach the audit if its findings need to be represented before implementation approval. |
| Global CSS has accumulated responsive rules and overrides | Cascade conflicts or accidental changes to non-homepage pages | Inspect selector ownership and cascade before each change; keep new selectors narrow and verify other routes for regressions. |
| Header has scroll compacting, breakpoint-specific menu behavior and auth-dependent content | Small-screen overflow, unexpected menu close/visibility, regressions for signed-in users | Validate header at 320–430px, around existing 820/1050px transitions, and in both auth states. |
| Homepage calculator and animated metrics contain business data | Responsive work could expose or accidentally alter unverified price/reach/plays claims | Preserve values and formulas; business owner validates data before any content/data changes. |
| 9:16 creative requirement and hero rearrangement | Reflowing the current hero's multiple screens may distort, crop or reduce legibility of individual creatives | Preserve every individual creative at 9:16 through any approved hero composition. |
| Carousel has autoplay, dragging, buttons and motion preferences | Touch conflicts, accidental page movement, or loss of discoverability | Preserve existing behavior and explicitly test button/swipe interaction and reduced-motion mode. |
| Unnecessary JSX restructuring | Interaction regressions, duplicated behavior or larger review surface | Prefer styling existing markup; change JSX only against a specific approved requirement. |
| Desktop regression | Mobile-specific rules may leak into desktop/tablet layout | Compare before/after at 1440px and inspect shared selectors and surrounding breakpoints. |
| Sticky CTA and homepage FAQ are additions to current React homepage | Sticky bar may cover content or appear on desktop; FAQ styles could unintentionally affect existing desktop sections or adopt reference-only answers | Both additions are approved in this scope. Restrict sticky CTA to mobile and hide it at 768px, 1024px and 1440px; scope FAQ styles to its own section and use exact existing FAQ source entries. Test visibility, overlap and keyboard/touch operation. |

**Dependencies:** the approved mobile reference was available and directly inspected. The separate Phase 1 audit file was not found and should be attached if its details need inclusion. FAQ content is sourced from `src/lib/siteContent.js`; CTA actions must use existing React destinations and business data. No content/pricing/statistics/business-data change is authorized.

## 11. Recommended implementation sequence (after approval)

1. Use the directly inspected mobile HTML and current desktop site as visual references. Inventory responsive selectors, existing behaviors, and the Phase 1 findings recorded during the earlier audit.
2. Adapt shared header/navigation and homepage spacing/layout while preserving routes, auth states and existing content.
3. Adapt the hero and verify each advertising creative remains 9:16; then adapt existing steps, metrics and calculator without changing copy or business data.
4. Adapt problem/network, venue carousel, benefits, categories, process and package sections, retaining all existing React content and controls.
5. Add the approved FAQ accordion using only exact existing FAQ source entries. Keep the separate FAQ route intact.
6. Add the approved sticky bottom CTA using current React destinations/actions; handle safe-area spacing and hide it near the final CTA/footer.
7. Adapt venue-owner/final CTA and footer. Do not add the coverage map or copy reference-only routes/content.
8. Review all seven viewports, navigation states, FAQ/CTA interaction, calculator, carousel and reduced-motion behavior; resolve overflow and touch issues.
9. Compare 1440px desktop against baseline and confirm routes, Supabase/auth and non-homepage pages remain unaffected.

## Decisions and approval status

The following scope decisions are established by the user and reflected in this report: preserve all existing homepage content/copy/pricing/statistics/business data; include a sticky bottom CTA; include an FAQ accordion using verified existing FAQ content only; exclude the coverage map; preserve each individual ad creative at 9:16; restrict implementation to the homepage; preserve desktop appearance, React architecture, routes, Supabase and authentication.

The mobile reference file was supplied and directly inspected; reference-to-React mapping is complete. No separate Phase 1 audit file was located in the project workspace or Downloads, so this report does not claim additional audit-specific findings. The agreed scope decisions above are complete, and no scope decision remains open.

**Approval requested:** Approve this corrected Phase 2 report and its homepage-only implementation scope. Phase 3 remains unstarted and should begin only after approval.
