# CLANN design system

The [Codex development page in Clann Design System](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-976) is the visual source for the approved mobile light revamp. Inspect the exact frame and layer for each section. This document records the design target. The deployed app and the repository stylesheet describe the implementation at their respective versions. Desktop and dark-mode designs are pending owner-provided references.

## Color

Use semantic Tailwind tokens backed by CSS variables. Values below are reference swatches for the token layer and approved artwork. Components consume roles and inherit icon color where appropriate. Keep official third-party marks in their approved artwork.

### Mobile light roles

| Existing semantic role | Value from Figma | Usage |
| --- | --- | --- |
| `canvas` | `#F9F7FC` | Mobile light page canvas |
| `surface` | `#FFFFFF` | White surfaces, including the navigation and event tickets |
| `raised` | `#EFEAF4` | Subtle neutral surface |
| `chip` | `#F3EAFE` | Purple-tint surface where shown, including the organizer and reminder panels |
| `ink` | `#150F25` | Primary text |
| `ink-2` | `#51465F` | Secondary text |
| `ink-muted` | `#71677F` | Supporting copy |
| `line-input` | `#9486A5` | Input boundary, 3.18:1 against the canvas and 3.38:1 against white |
| `focus` | `#7137B8` | Focus ring, with a contrasting gap or ring where needed |
| `cta` | `#FF6B35` | Orange CTA fill |
| `on-cta` | `#FFFFFF` | White labels and icons on orange CTAs |

Figma uses Purple 700 for the active Home tab, with white foreground, and for footer links. Phase 2 maps the existing shared token names to the Color Guide paints below, inside the light theme at widths under 768 px. Error and success colors keep their existing semantic roles.

| Shared role | Color Guide value | Usage |
| --- | --- | --- |
| `line` | `#DED7E8` | Decorative separators and surface outlines. Use `line-input` for input boundaries. |
| `selected` | `#7137B8` | Selected tabs and controls |
| `on-selected` | `#FFFFFF` | Foreground on selected purple, 7.14:1 |
| `brand` | `#55258C` | Deep purple brand surfaces |
| `cta-hover` | `#E25C2C` | Orange button hover with white foreground, 3.62:1 |
| `cta-text` | `#7137B8` | Small action links on the light canvas, 6.71:1 |
| `ink-disabled` | `#9486A5` | Disabled controls |

White on Orange 400 measures **2.84:1**. Orange 400 on Neutral 50 measures **2.66:1**. The owner confirmed white labels and white icons on orange CTAs. Record these combinations as open accessibility issues for the release review. The target is 4.5:1 for normal text, 3:1 for large text and 3:1 for meaningful control graphics and focus boundaries.

### Color guide swatches

The [color guide](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22758) lists the following paints. A swatch's presence alone leaves its component role and interaction states open.

| Swatch | Hex | RGB channels |
| --- | --- | --- |
| [White](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22763) | `#FFFFFF` | 255 255 255 |
| [Neutral 50](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22769) | `#F9F7FC` | 249 247 252 |
| [Neutral 100](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22775) | `#EFEAF4` | 239 234 244 |
| [Neutral 200](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22781) | `#DED7E8` | 222 215 232 |
| [Neutral 400](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22787) | `#9486A5` | 148 134 165 |
| [Neutral 600](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22793) | `#71677F` | 113 103 127 |
| [Neutral 700](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22799) | `#51465F` | 81 70 95 |
| [Neutral 900](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22805) | `#150F25` | 21 15 37 |
| [Gray 200](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22811) | `#D9D9D9` | 217 217 217 |
| [Gray 600](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22817) | `#737373` | 115 115 115 |
| [Black](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22823) | `#000000` | 0 0 0 |
| [Purple 50](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22830) | `#F3EAFE` | 243 234 254 |
| [Purple 100](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22836) | `#E6D4FC` | 230 212 252 |
| [Purple 200](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22842) | `#D0B5F7` | 208 181 247 |
| [Purple 500](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22848) | `#965CE1` | 150 92 225 |
| [Purple 700](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22854) | `#7137B8` | 113 55 184 |
| [Purple 800](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22860) | `#55258C` | 85 37 140 |
| [Orange 400](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22867) | `#FF6B35` | 255 107 53 |
| [Orange 500](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22873) | `#F96935` | 249 105 53 |
| [Orange 600](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22879) | `#FF631B` | 255 99 27 |
| [Orange 700](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22885) | `#E25C2C` | 226 92 44 |
| [Orange 800](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22891) | `#CB5326` | 203 83 38 |
| [Cream 50](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22898) | `#FFFBE9` | 255 251 233 |
| [Lime 100](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22904) | `#F2FFA0` | 242 255 160 |

## Typography

Use self-hosted Alumni Sans for display headings and Be Vietnam for UI and body copy. The repository has Alumni Sans Medium and SemiBold, plus Be Vietnam Regular, Medium, Medium Italic and SemiBold and their OFL licenses under `frontend/public/brand/fonts/clann-mobile/`. Use these faces with `font-display: swap` and avoid synthetic weights. Reuse the semantic `t-*` classes as the typography is migrated.

The [typography inventory](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22195) visibly exposes the following specimen rows. Values are Figma measurements. Auto denotes Figma's font-driven line height. Original casing, zero paragraph spacing and zero paragraph indent apply to these specimens. Check the actual text layer for mixed runs and alignment.

| Figma style | Family | Weight | Size | Line height | Tracking | Decoration |
| --- | --- | --- | --- | --- | --- | --- |
| [T01](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22203) | Alumni Sans | 600 | 72 px | 68.3 px | -2% | — |
| [T02](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22224) | Alumni Sans | 600 | 42 px | 40.8 px | -2% | — |
| [T03](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22257) | Alumni Sans | 600 | 32 px | 25.6564 px | -2% | — |
| [T04](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22272) | Alumni Sans | 500 | 24 px | Auto | 1% | — |
| [T05](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22302) | Alumni Sans | 600 | 22 px | 17.7 px | -2% | — |
| [T06](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22326) | Alumni Sans | 600 | 22 px | 25.6564 px | -2% | — |
| [T07](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22352) | Be Vietnam | 600 | 32 px | Auto | -3% | — |
| [T08](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22370) | Be Vietnam | 500 | 18 px | 27 px | 0% | — |
| [T09](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22403) | Be Vietnam | 500 | 16 px | 24 px | 0% | — |
| [T10](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22436) | Be Vietnam | 500 | 16 px | 68.3 px | -2% | — |
| [T11](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22460) | Be Vietnam | 500 | 16 px | Auto | 0% | — |
| [T12](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22475) | Be Vietnam | 500 | 14 px | 21 px | 0% | — |
| [T13](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22502) | Be Vietnam | 500 | 13 px | 20 px | 0% | — |
| [T14](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22535) | Be Vietnam | 500 italic | 13 px | 21 px | 0% | — |
| [T15](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22550) | Be Vietnam | 500 | 12 px | 18 px | 0% | — |
| [T16](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22583) | Be Vietnam | 500 | 12 px | 18 px | 0% | Underline |
| [T17](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22613) | Be Vietnam | 600 | 12 px | Auto | 0% | — |
| [T18](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22634) | Be Vietnam | 500 | 11 px | 17 px | 0% | — |
| [T19](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22664) | Be Vietnam | 400 | 11 px | Auto | 0% | — |
| [T20](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22694) | Be Vietnam | 500 | 10 px | 17 px | 0% | — |
| [T21](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22709) | Be Vietnam | 500 | 10 px | 18 px | 2% | — |
| [T22](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-22727) | Be Vietnam | 400 | 9 px | 10 px | 0% | — |

The approved web readability minimum is 12 px. T18–T22 record the source sizes of 9–11 px. Raise those sizes for readable UI and verify the line boxes and wrapping against the reference. Preserve the type hierarchy. Allow titles to grow with their content, including the descenders in **A course in Mughal history**.

## Layout and corners

| Reference | Measured geometry |
| --- | --- |
| [Home scroll layout](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-979) | 430 px frame, 20 px side gutters, 390 px content, 24 px top inset and 112 px bottom space in the drawing |
| [Home discovery content](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-980) | 32 px main section gap. The [header/location](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-981) and [Discover rail](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4649) use 16 px internal gaps. |
| [Calendar and notifications group](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-988) and [Profile control](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-994) | 80 px corner radius |
| [WhatsApp reminder](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4639) and [Standard ticket](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4654) | 18 px corner radius |
| [Wide Government ticket](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4670) and [Wide Cultural ticket](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4711) | 14 px corner radius |
| [Organizer panel](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4740) and [benefits inset](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5636) | 14 px outer radius and 7 px inset radius |
| [Full mobile navigation](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-11692) and [compact mobile navigation](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-15498) | Full bar 430 × 75 px, top corners 14 px. Compact bar 151 × 51 px, all corners 14 px. |
| [Calendar overlay](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-19306) | 341 × 425 px reference, 28 px corner radius |

Preserve the measured radii and corner placement via shared radius tokens. Use the nearest 4 px spacing step for off-grid padding and gaps where needed, rounding ties up, and record the adjustment. Preserve the Figma measurement in the reference. Artwork bounds and hit areas have their own roles. Keep controls keyboard accessible and aim for at least 44 × 44 px hit areas. Review at 375 and 430 px and check smaller supported widths for clipping. Use desktop widths for regression checks until a desktop design is supplied.

## Buttons, cards and artwork

| Reference | Mobile light treatment |
| --- | --- |
| [Browse all events](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4738) | Full content width, 47 px reference height, 14 px radius, Orange 400 fill and white Be Vietnam 16/24 px Medium label. |
| [Submit your event details](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5664) | 200 × 44 px Home reference, 14 px radius, Orange 400 fill, white Be Vietnam 12/18 px Medium label and white 24 px icon. |
| [Register Now](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5935) | 390 × 60 px reference, 14 px radius, Orange 400 fill, white Be Vietnam 16/24 px Medium label and white 24 px icon. |
| [Standard ticket](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4654) | 260 px wide, 18 px corners, 172 px poster area and 12 px padding around ticket details. Use for standard rails as shown in the approved section. |
| [Wide ticket](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-4670) | 357 px wide, 14 px corners, 199 px poster area and white detail area. Used in the Government and Cultural references. The detail area fits the full title. |
| [Saved-event card example](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-6926) | Use this frame for the Saved grouping. Confirm the general list/grid card reference before designing screens outside the supplied frames. |
| [Explore More / Upskill More!](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5675) | Two-line footer tagline, Alumni Sans SemiBold T02 on Neutral 50. Its inspected fill is Orange 400. See the owner question below. |

### Shared mobile light controls

The `/design-system` page shows the Phase 3 components when light mode is active below 768 px. The shared button family includes the measured action heights above, the white orange-outline [Save & Remind](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5931) specimen, and the purple [Google button](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-20288). Google uses the existing sign-in flow. The save specimen demonstrates appearance only.

The [sign-in field](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-20282) and [Saved search field](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-6916) both use the 52 px height and 14 px corners. Keep accessible labels and validation on working fields. The [category chip](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5886) and [audience chip](https://www.figma.com/design/M6sXx3hBjeNalikzhzKYQH/Clann-Design-System?node-id=125-5928) use Purple 100 and Purple 700. Audience and tab labels use the approved 12 px readability minimum.

The live mobile light navigation links to Home, Search and Saved. Calendar remains in the Home header. The navigation switches to the centered compact bar at 80 px of scroll and restores the full bar below 40 px. The compact bar centers 16 px icons inside 48 px tall tap targets with at least 8 px of clearance. Its labels are visually hidden and still provide accessible names. The full bar shows the labels.

Use shared button variants and form primitives. Preserve accessible names, labels and visible keyboard focus, handle loading and disabled states, and keep live actions tied to existing behavior. Use Phosphor for revamped interface icons and preserve the exact size, weight and position from the relevant design. Keep official provider marks as assets.

Share event data, save/share/register behavior and image rendering across card variants. Render the event's actual poster or approved fallback through `EventImage`. Use only the visible fields in the chosen reference. In particular, the wide ticket details take their fields from the wide Figma frame. Let titles wrap and increase the details height when needed. Constrain the poster artwork independently so title descenders remain visible.

Use the approved artwork from Codex development. Keep its original graphic effects inside the artwork. Prefer vector SVG for vectors, and use a crisp WebP or 2×/3× export for raster illustrations when needed. Use the actual design's logo, illustrations and icons, with meaningful alternative text where applicable.

## Verification and guardrails

- The existing design scan stays active. Run `npm run lint:design` from `frontend/`. Its rule labels R4, R6 and R9 refer to color literals, spacing and unsupported style patterns respectively. The scan also checks arbitrary text sizes and translucent panels. `frontend/design-system.allowlist.json` records exact, reviewed exceptions. Resolve any mismatch between a confirmed Figma value and the checker through an explicit, scoped change in the implementation phase.
- Use the established frontend tests, production build and applicable offline checks for runtime changes. Verify keyboard reachability, reduced motion, contrast, image clarity, long titles, narrow layouts, and loading, empty and error states where relevant.
- Keep routes, working handlers, API contracts, authentication, data and existing test IDs. Future feature UI can be present with truthful states and no fabricated result or unsupported network call. Apple Sign-In is deferred. Keep existing organizer submissions connected to their current flow.
- Review each local section with the owner before pushing. Get separate approval before merge, deployment, or deletion of unused files. See [Rules.md](Rules.md) and [Phases.md](Phases.md).

## Owner decisions before implementation

1. **Footer orange.** The Home, Event Detail, Saved and Profile tagline layers read `#FF6B35`, the same swatch as the inspected orange buttons. The owner mentioned a different footer orange. Which swatch or updated node should be used for the tagline? Retain a separate semantic footer role so the two can change independently.
2. **Contrast and interaction states.** Keep white CTA labels and icons as confirmed. Review the measured contrast before release. Confirm additional states where a frame does not specify them, including pressed, loading and destructive controls.
3. **Typography.** The guide heading says 37 configurations, while the visible inventory contains T01–T22. Are T23–T37 in another guide or are the extra configurations screen-specific? Confirm the intended 68.3 px line height on T10 (16 px text), and identify any Satoshi or mixed-font text that should stay distinct during the Alumni Sans/Be Vietnam rollout.
4. **Card and screen references.** Confirm a list/grid card and frames for the Events list, Search, Complete Profile, Organizer form, legal pages, Not Found and Admin when those sections are scheduled. Confirm whether the featured artwork is a fixed asset or a changing event banner.
5. **Responsive and interaction behavior.** Review the 80 px and 40 px scroll thresholds and confirm the expected calendar overlay dismissal interactions. Supply desktop and dark references when those design phases begin.
