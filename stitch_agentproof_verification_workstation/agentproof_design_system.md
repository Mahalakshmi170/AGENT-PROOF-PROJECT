---
name: "AgentProof — Claymorphic Engineering Workstation"
description: "Tactile claymorphism, editorial minimalism, and industrial skeuomorphism for an AI decision verification platform."
---

## Overview

AgentProof ("Every AI decision needs proof") is an engineering workstation for software teams verifying what AI agents recommend, what humans approve, and what developers actually implement. The interface feels like a calibrated physical instrument crafted in soft clay: inflated Soft Porcelain clay cards resting on Warm Ivory drafting surfaces, paired with a Dark Sage claymorphic navigation panel and sculpted recessed code inspection bays.

Every surface, dual-layer inner highlight/shadow, and motion serves a concrete engineering state—agreement, pending review, conflict, or verified evidence—never decoration.

## Colors

The palette is dominated by **Warm Ivory**, **Soft Porcelain**, and **Industrial Graphite**, with **Muted Sage** as the signature brand and approval accent. Status colors (**Muted Sage** for approved/verified, **Antique Amber** for pending/review, **Muted Terracotta** for conflicts/mismatches, and **Steel Blue** for research/informational telemetry) are used strictly where their meaning applies and are always paired with an icon and text label. Text on Sage, Amber, and Ivory always uses dark ink for crisp legibility.

```yaml
colors:
  warm-ivory: "#EAE8E0"
  on-warm-ivory: "#252A2F"
  soft-porcelain: "#F5F3EC"
  on-soft-porcelain: "#252A2F"
  industrial-graphite: "#20252B"
  on-industrial-graphite: "#E8EBE5"
  secondary-surface: "#343B42"
  on-secondary-surface: "#E8EBE5"
  deep-panel: "#292F36"
  on-deep-panel: "#E8EBE5"
  code-editor: "#181D22"
  on-code-editor: "#E8EBE5"
  muted-sage: "#8FA895"
  on-muted-sage: "#1B1C17"
  dark-sage: "#627D68"
  on-dark-sage: "#FFFFFF"
  clay-sage: "#334C3A"
  on-clay-sage: "#E8EBE5"
  clay-sage-elevated: "#4A6451"
  on-clay-sage-elevated: "#FFFFFF"
  sage-soft: "#DAF8DF"
  on-sage-soft: "#1D3625"
  antique-amber: "#C99B65"
  on-antique-amber: "#252A2F"
  amber-soft: "#FFEEDE"
  on-amber-soft: "#472A00"
  muted-terracotta: "#B96F69"
  on-muted-terracotta: "#1B1C17"
  terracotta-soft: "#FFEDEB"
  on-terracotta-soft: "#551F1C"
  steel-blue: "#829CAC"
  on-steel-blue: "#1B1C17"
  steel-soft: "#E2F3FF"
  on-steel-soft: "#193341"
  primary-text: "#252A2F"
  secondary-text: "#5A605A"
  muted-label: "#747B7C"
  light-text: "#E8EBE5"
  card-border: "#D2D0C7"
  card-shadow: "#B9B6AC"
  highlight: "#FFFFFF"
```

## Typography

**Manrope** anchors headings and numerical telemetry with geometric precision. **Inter** carries interface labels, table cells, and reasoning prose. **JetBrains Mono** renders decision identifiers, JSON keys, file paths, and evidence diffs with tabular alignment. All metrics, timestamps, and counts use `tabular-nums`.

```yaml
typography:
  display-lg:
    fontFamily: "Manrope"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 42px
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Manrope"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Manrope"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 30px
    letterSpacing: -0.3px
  headline-md:
    fontFamily: "Manrope"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.15px
  title-sm:
    fontFamily: "Manrope"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 19px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.6px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

A persistent `256px` **Industrial Graphite** (`#20252B`) sidebar anchors desktop and laptop viewports (`>= 1024px`) and collapses to a slide-over drawer with a top bar on tablet and mobile (`< 1024px`). The main **Warm Ivory** (`#EAE8E0`) workspace uses a 12-column CSS Grid with `24px` gutters and `32px` outer padding on desktop (`16px` on mobile), built on a strict `4px` / `8px` spatial scale.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 24px
```

## Elevation & Depth

Surfaces communicate physical depth through soft claymorphic inflation—combining a diffuse outer drop shadow with dual inner top-left highlight and bottom-right core shadows:
- **Claymorphic Raised Card (Default):** `Soft Porcelain` (`#F5F3EC`) surface with `0 12px 24px rgba(32,37,43,0.08)`, top-left inner highlight `inset 4px 4px 8px rgba(255,255,255,0.88)`, and bottom-right inner core shadow `inset -4px -5px 10px rgba(185,182,172,0.35)`.
- **Card Hover:** Elevates `3px` (`-translate-y-0.5`) with a deeper floating shadow and brighter top-left inner highlight.
- **Card Active / Pressed:** Presses inward (`translate-y-0`) with inverted inner clay shadows (`inset 3px 4px 8px rgba(185,182,172,0.45)`).
- **Dark Sage Clay Navigation:** `Clay Sage` (`#334C3A`) panel with `0 14px 28px rgba(32,37,43,0.22)` and `inset 4px 4px 10px rgba(255,255,255,0.20), inset -5px -6px 12px rgba(15,28,19,0.45)`.
- **Recessed Technical Bays:** Code editors (`#181D22`), upload tracks, and verification scanners sit sculpted into the clay surface using soft inner shadows.

## Shapes

Plump, sculpted claymorphic corner radii give cards, panels, and buttons a tactile molded profile while keeping tables and code bays structured. Cards and panels use `14px–20px`; buttons and inputs use `10px`; pill shapes (`9999px`) are reserved for status chips and indicators.

```yaml
rounded:
  xs: 8px
  sm: 10px
  DEFAULT: 14px
  md: 16px
  lg: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is tactile, mechanical, and purposeful (`150ms–350ms`), respecting `prefers-reduced-motion`.
- **Directional Arrow Hover Lighting:** Navigation arrows, card arrows, and external-link icons brighten, shift `2px–3px` in their pointing direction, and emit a restrained sage halo (`rgba(98,125,104,0.28)`).
- **Selective Shimmer Sweep:** A soft diagonal warm-white light sweep (`rgba(255,255,255,0.16)`, `1.8s–2.2s`) triggers only on featured cards, active agent panels, primary buttons, and loading skeletons—never simultaneously across all elements.
- **Physical Button Press:** Primary and secondary buttons depress `1px` on active press with an inset shadow.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  card-lift:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-enter:
    duration: 280ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
  shimmer-sweep:
    duration: 2000ms
    delay: 0ms
    timingFunction: ease-in-out
```

## Voice & Content Strategy

Copy is direct, technical, and evidence-first. Sentence case is used for headings, navigation, and button labels; uppercase (`label-sm` with tracking) is reserved for small section kickers and table column headers. Actions are verb-led ("Run Verification", "Approve Decision", "Record Resolution"). Never use marketing buzzwords or vague status text—always pair status colors with an icon and explicit label (e.g., `Conflict`, `Approved`, `Pending Review`, `Verified`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** pair every status color (Sage, Amber, Terracotta, Steel Blue) with a clear icon and text label.
- **Do** use dark text (`#252A2F` or `#1B1C17`) on Sage, Amber, and Ivory surfaces.
- **Do** keep tables, code editors, and technical diffs clean and flat inside their recessed bays.
- **Don't** use neon purple, heavy multi-stop gradients, backdrop-blur glassmorphism, or oversized rounded corners (`> 24px` on cards).
- **Don't** run shimmer animations continuously on every card at once.
