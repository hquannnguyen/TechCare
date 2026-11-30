---
name: TechCare
description: A calm, structured service workspace for warranty and repair decisions.
colors:
  canvas: "#FAF9F5"
  parchment: "#F2F0EA"
  surface: "#FFFFFF"
  ink-950: "#141413"
  terracotta-600: "#C45D3A"
  stone-200: "#E7E5E4"
  stone-300: "#D6D3D1"
  stone-500: "#78716C"
  stone-600: "#57534E"
  stone-700: "#44403C"
typography:
  headline:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "clamp(28px, 2.5vw, 36px)"
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: "-0.025em"
  metric:
    fontFamily: "Lora, Georgia, serif"
    fontSize: "36px"
    fontWeight: 500
    lineHeight: 1.35
  title:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 600
    lineHeight: 1.5
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "14px"
    lineHeight: 1.65
  label:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.4285714286
  data:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    lineHeight: 1.3333333333
rounded:
  badge: "6px"
  control: "8px"
  feedback: "10px"
  card: "12px"
spacing:
  2: "8px"
  3: "12px"
  4: "16px"
  5: "20px"
  6: "24px"
  8: "32px"
components:
  button-primary:
    backgroundColor: "{colors.ink-950}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-950}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-success:
    backgroundColor: "{colors.ink-950}"
    textColor: "{colors.surface}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-danger:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-950}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.stone-600}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "10px 16px"
  input-field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink-950}"
    rounded: "{rounded.control}"
    padding: "12px 14px"
    width: "100%"
  nav-item:
    textColor: "{colors.stone-600}"
    rounded: "{rounded.control}"
    padding: "12px"
  status-badge:
    backgroundColor: "{colors.parchment}"
    textColor: "{colors.stone-700}"
    rounded: "{rounded.badge}"
    padding: "5px 9px"
  card:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
---

# Design System: TechCare

## Overview

**Creative North Star: "Bàn tiếp nhận sửa chữa"**

TechCare presents repair work as a calm, structured service desk. Warm paper surfaces and restrained serif headings frame practical forms, records, and decisions. White containers and small tonal changes separate information without making every block compete for attention.

The existing implementation uses a single terracotta accent with ink actions, readable UI text, and monospaced operational data. The supplied TechCare logo remains an unchanged image; its white CSS frame controls presentation. Its provenance is recorded in `frontend/public/brand/PROVENANCE.md`.

**Key Characteristics:**
- Warm canvas and parchment support white, stone-bordered containers.
- Lora introduces pages and large KPI counts; Jakarta carries the interface; mono identifies operational data.
- Terracotta marks focus, selected icons, charts, and quiet attention surfaces.
- Responsive records and short interaction feedback support repeated service work.

This document records source implementation in `frontend/tailwind.config.js`, `frontend/src/index.css`, `frontend/src/workspace.css`, and the shared components. It does not assert a completed visual or accessibility audit. Frontmatter is normative for the recorded primitives; the sidecar contains extensions and isolated component previews.

## Colors

The palette combines warm neutrals with one muted terracotta accent.

### Primary

- **Terracotta** (`terracotta-600`): selected navigation icons, chart emphasis, focus indicators, timeline progress, and translucent attention surfaces. Tint opacity varies by purpose: navigation uses 10%, active status uses 8%, and attention surfaces use 5%.
- **Ink** (`ink-950`): primary text and solid primary actions. The success button shares the primary action treatment.

### Neutral

- **Canvas**: application background and table-row hover.
- **Parchment**: sidebar, neutral badges, input disabled surfaces, and quiet hover backgrounds.
- **White surface**: cards, fields, dialogs, toasts, and the logo frame.
- **Stone**: separators, secondary text, and neutral icons. Cards use stone-200 at 85% opacity; fields use stone-300. Stone-500 carries muted metadata, stone-600 secondary copy, and stone-700 neutral status text.

The sidebar tagline and authentication footnotes use stone-600; chart legend labels use ink independently of the series color.

**The Single Accent Rule.** Use terracotta as the only chromatic UI accent; communicate statuses with their labels and icons as well as tone.

**The Ink Action Rule.** Use white text on ink for solid primary actions. White text on the pinned terracotta is approximately 4.22:1, so it is not the solid small-text primary button treatment.

## Typography

**Display Font:** Lora, Georgia, serif. **Body Font:** Plus Jakarta Sans, system-ui, sans-serif. **Data Font:** JetBrains Mono, ui-monospace, monospace.

Lora brings a measured editorial character to headings and count summaries; Jakarta keeps dense controls and records direct. The three families load through the font stylesheet in `frontend/index.html`.

- **Page headline:** the fluid headline role in frontmatter, reduced to 28px below the small breakpoint. Authentication headings use 34px, reducing to 29px on small screens; the supporting authentication introduction uses a larger fluid serif heading.
- **KPI count:** the metric role, reduced to 30px on small screens. Money summaries use mono instead of the serif count face.
- **Dialog title:** Lora at 24px and weight 500.
- **Section title:** the title role. Device and empty-state headings use nearby 18–19px UI sizes.
- **Body:** the body role; tables use 13px and supporting metadata commonly uses 11–12px. Page descriptions cap at 70ch.
- **Field labels and buttons:** the label role. Labels remain sentence case.
- **Operational data:** the data role with tabular numerals for request codes, serials, timestamps, and currency; larger monetary totals keep the same family.

**The Data Type Rule.** Use monospaced, tabular figures for operational identifiers and money; preserve Lora for page titles and large KPI counts.

## Layout

The desktop shell has a sticky, full-height sidebar (248px), a topbar (minimum 72px), and a flexible main region. Main content is centered with a maximum width of 1500px and 36px padding. Page headings place the title and available actions on a wrapping row. Standard form groups use 20px gaps; paired fields become two columns from 640px.

Authentication uses a two-column introduction/form composition with a minimum 400px introduction column occupying 46% of the width. Form content caps at 420px, or 520px for registration. Below 1024px the introduction is hidden and the form receives a compact logo above it. The application sidebar is replaced by a modal drawer at the same threshold.

At 1100px and below, content padding reduces to 28px; detail and chart layouts stack, and the four-part metric strip becomes two columns. Below 768px device cards and profile content become one column. Below 640px main padding becomes 24px 18px, the topbar minimum becomes 64px, filters stack, and text inputs use 16px text. Request/device tables become labeled record grids below 1280px; their column headers remain visually hidden and their cells display data labels.

The shared spacing scale is used with component-specific padding: cards commonly use 20–30px, section headers 20px 24px, and mobile cards approximately 20–22px. Containers use `min-width: 0` and wrapping to accommodate long identifiers and text.

## Elevation & Depth

Depth is primarily tonal: parchment against canvas, white cards, and quiet borders. Cards retain a very light ambient shadow. Dialogs and toasts use stronger soft shadows to communicate an overlay rather than a new decorative surface.

### Shadow Vocabulary

- **Card:** `0 2px 8px rgb(20 20 19 / 0.025)`.
- **Floating dialog:** `0 20px 60px rgb(20 20 19 / 0.14)`.
- **Toast:** `0 8px 28px rgb(20 20 19 / 0.10)`.
- **Input focus:** `0 0 0 3px rgb(196 93 58 / 0.12)` together with a terracotta border.

The dialog backdrop uses ink at 35% opacity. The modal's inner card removes its own border and shadow so the overlay has one enclosing surface.

## Shapes

Controls and navigation use the control radius; cards and dialogs use the card radius. Status badges are compact rounded rectangles, while toasts and attention notes use the feedback radius. Avatars and timeline points are circles. Borders are thin (1px). The mobile navigation drawer has square corners.

The logo is the supplied raster (`frontend/public/brand/techcare-logo.png`), copied unchanged from `D:/Downloads/TechCare_logo.png`. A white frame with a 3.4 aspect ratio and 5px corners clips its surrounding image whitespace through CSS. Do not redraw or recolor its contents.

## Components

### Buttons

Buttons are compact, firm actions with a minimum height of 44px and an 8px icon/text gap. Primary and success use ink with white text; secondary uses white with a stone border; danger uses ink text and a translucent terracotta border. Ghost actions use muted text with a transparent border. Hover behavior is limited to fine pointers: primary opacity lowers to 90%, secondary/ghost surfaces become parchment, and danger receives a faint terracotta tint. Disabled primary, secondary, danger, and success buttons use 50% opacity.

Primary, secondary, danger, and success buttons press to 97% scale over 140ms using `cubic-bezier(0.23, 1, 0.32, 1)`. Ghost buttons have no scale press rule. Keyboard focus has a terracotta outline (2px) offset by 3px.

### Inputs / Fields

Fields are white with stone borders, a minimum 46px height, and 12px 14px padding. Focus replaces the border with terracotta and adds the soft focus ring. Invalid fields also use the terracotta border, accompanied by ink error text. Disabled fields use parchment with muted text. Forms use client validation and display server-provided error messages through the existing error helper.

### Cards / Containers

White, gently rounded containers use the card border and shadow vocabulary. Padding belongs to the content pattern rather than the base card. Tables use parchment-tinted header rows and fine horizontal dividers; hover adds canvas tone. Empty and error states pair a clear message with the next available action.

### Navigation

Navigation uses 13px medium-weight Jakarta, 12px padding, 12px icon gaps, and a minimum 46px height. The active item has an ink label, semibold weight, a terracotta 10% surface, and a terracotta icon. Inactive hover uses translucent white. A keyboard-visible skip link targets the main region. Mobile navigation reuses the sidebar contents inside a native dialog drawer, closing after a destination is selected.

Profile access is a single account link in the upper-right topbar. Desktop shows name, role and avatar; mobile retains a 44px avatar target with an accessible name. The sidebar footer contains the repair workflow guide and logout, without a duplicate profile entry. The guide uses the shared dialog and returns keyboard focus to its launcher (the menu button when opened from the mobile drawer).

### Status and Warranty Labels

Status badges combine a small line icon with explicit text. Neutral statuses use parchment and stone; quoted and in-progress states use an 8% terracotta surface, ink text, and a terracotta icon. The compact variant reduces padding and text size. Warranty and severity labels stay compact and largely neutral; critical severity also includes an alert icon.

### Dialogs and Feedback

The shared modal uses native `dialog.showModal()`, body scroll locking, and focus restoration on cleanup. Escape and backdrop clicks call the close handler unless the modal is busy. Dialogs cap at 620px wide and 90dvh high (92dvh on small screens), with a 32px total viewport gutter. The drawer caps at 300px wide and uses the full viewport height.

Dialogs and drawers enter over 220ms; toasts use 180ms opacity/translation feedback. Toasts sit at the bottom right with responsive gutters. Operational pages and navigation have no entry animation. Login alone has a one-time opacity/12px vertical entrance (420–480ms), with process steps staggered by 50ms; the form settles immediately on focus. Its mobile logo and form are centered as one group, without demo-account controls. The reduced-motion media query disables animations and transitions, including the loading spinner.

### Service Data Patterns

The metric strip separates count summaries with thin rules, switching from four to two columns. Charts use terracotta, ink, and stone with a visible data disclosure. The repair timeline uses a quiet vertical divider, neutral dots, and a terracotta latest point. Request identifiers remain links; table records turn into labeled grids at narrower widths.

## Do's and Don'ts

### Do:

- **Do** use the pinned warm palette and existing stone neutrals.
- **Do** preserve the three font roles and tabular operational data.
- **Do** pair status tone with text and icons.
- **Do** keep visible focus, modal scroll locking, and reduced-motion support.
- **Do** preserve the supplied logo image and its provenance.

### Don't:

- **Don't** introduce another chromatic UI accent.
- **Don't** use white small-text primary actions on the pinned terracotta.
- **Don't** add page-entry animation to routine navigation.
- **Don't** treat component preview tonal ramps as additional runtime palette tokens.
