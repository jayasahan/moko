# Design system

The visual direction is Swiss brutalism with restrained fluid interaction: strong type, tight grids, thin borders, deliberate space, minimal decoration, and electric chartreuse as the single brand accent.

Core tokens are defined in `entrypoints/sidepanel/style.css`: warm paper `#f4f1e8`, near-black `#141511`, chartreuse `#c6ff00`, muted surfaces/lines, square geometry, and offset hard shadows. Dark mode reverses paper and ink while retaining the accent. Typography uses system UI plus Noto Sinhala/Tamil fallbacks and never downloads remote fonts.

Components require visible focus, keyboard operation, 44-ish-pixel primary targets where practical, reduced-motion support, narrow 280px resilience, and sufficient contrast. Screenshots are reviewed at narrow/wide and light/dark settings before a version checkpoint.
