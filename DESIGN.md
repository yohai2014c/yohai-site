# Design system

## Product surface
Yohai Is a Dev is a creator-owned portfolio with supporting games, community, account tools, and an owner command center. The same visual language applies across the main app and standalone account access.

## Visual direction
A precise, tactile digital workshop: quiet dark mineral surfaces, warm pale text, restrained acid-lime as the signal color, and cool slate for supporting information. The design emphasizes the work and the task instead of glowing effects, decorative glass, or generic dashboard chrome.

## Palette
- Main canvas: `#090d13`
- Raised surfaces: `#111a25` and `#162230`
- Primary text: `#edf2f7`
- Supporting text: `#a1afbf`
- Muted text: `#758496`
- Signal accent: `#c5f36b`
- Supporting semantic colors: muted blue, lavender, soft red, and warm amber
- Borders: low-contrast cool slate

## Typography
- Display and page titles: Space Grotesk
- Interface and reading text: Inter
- Code, timestamps, and measured metadata only: JetBrains Mono

## Layout grammar
- Desktop: stable left navigation, restrained top utility bar, and a wide content canvas.
- Mobile: persistent bottom navigation, compact top utility bar, single-column content, and touch-sized controls.
- Page openings use clear titles and short supporting descriptions.
- Work and game collections use content-led cards with varied hierarchy, not nested card scaffolds.
- Forms and owner tools prioritize labels, scanability, and clear action states.

## Component behavior
- Navigation uses inline SVG icons and keeps existing `data-nav` behavior.
- Project cards render real Supabase records and preserve owner-only edit/delete actions.
- Game cards open the existing game stage; the stage remains a separate, focused work area.
- Admin tabs retain their existing IDs and access controls.
- Contact messages remain submitted to the existing Supabase table and visible only to staff in the admin inbox.
- Account access shares the same color, surface, typography, input, and button language.

## Accessibility and responsive behavior
- Visible keyboard focus, semantic labels, and native controls.
- High-contrast primary and supporting text.
- Reduced-motion preference is respected.
- Navigation and grids adapt to tablet and mobile widths without horizontal overflow.
- Dynamic content remains inserted through existing DOM-safe render functions.

## Scope and preservation
This pass changes presentation across the full website, including the home, projects, games, community, profile, admin, settings, contact, about, and account access surfaces. It does not intentionally change authentication, authorization, Supabase queries, project CRUD, game logic, community behavior, contact submission, or admin message handling.
