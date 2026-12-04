KATO ISA — PORTFOLIO ICON PACKAGE

The approved K-and-swoosh image was manually vector-traced into flat solid colors.
Navy #0B1426; blue #0055F0. All logo SVGs and PNGs in the four variant folders have transparent backgrounds. The website Apple touch icon has a white background.

light/ = navy K for light backgrounds
dark/ = white K for dark backgrounds
monochrome-black/ and monochrome-white/ = single-color versions
Each folder includes SVG and PNG icons: 16, 32, 48, 64, 96, 128, 180, 192, 256, 512, 1024 px.
website/ = favicon SVG (adaptive light/dark), ICO, fallback PNGs, Apple touch icon, Android icons.

Copy website/ files into your website's public/ directory and add to your HTML <head>:
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">

For a navbar, copy light/logo.svg to public/logo.svg and use:
<img src="/logo.svg" alt="Kato Isa" width="48" height="48">
Use dark/logo.svg instead on dark backgrounds.
