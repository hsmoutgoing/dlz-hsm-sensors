# Catalogue release: from product selection to enquiry

## Research and decisions

On 3 December 2026 the public HSM homepage grouped ten product families and pointed buyers towards selection references and quotes. Its footer gave an address, but the homepage offered no map, article collection, product viewer or introductory film. The repository already had an authenticated enquiry list; this is an upgrade, not a replacement authentication system.

On getnice.com the product families connect to procedure-specific guides, research and product actions. Borrow that reading path, not the retail checkout, third-party imagery, testimonials or medical claims. For HSM the equivalent action is requesting a datasheet or a quote for a particular model.

## Release order

| Stage | Build | Acceptance |
| --- | --- | --- |
| P0 — operations | An Ant Design enquiry desk over the existing session and storage. | Anonymous users cannot read enquiries; a signed-in operator can find an enquiry and inspect its details. |
| P1 — discovery | Crawlable blog index and articles based on the existing catalogue. | Every article has a stable URL, title, description and a route back to an applicable product or enquiry. |
| P2 — evidence | Click-to-load address map, product media and a catalogue introduction. | No map request before the visitor opts in. Non-dimensional schematics must be labelled; real model files must be matched to the exact orderable product. |
| P3 — consistency | Typography, controls and rules shared by the public pages; regression checks. | Photos, specifications and actions align without ornamental card shadows. Verify desktop, phone, keyboard and production build. |

## Public page design

Palette: paper `#ffffff`, instrument ink `#121a22`, catalogue grey `#f7f9fb`, divider `#dfe4ea`, HSM blue `#0b4f8a`. Work Sans for headings and text, system monospace reserved for technical identifiers; use tabular numerals for measurements. Use 4px controls, 8px panels and a 1px divider. Keep specification columns left aligned; product images keep their own proportions.

```
Product:   [photo or user-opened model]   [model / conditions / enquiry]
Article:   [question + short answer]      [relevant instrument]
Contact:   [enquiry, prefilled if known]  [address / map on demand]
Phone:     content first; supporting panel underneath, without horizontal scroll
```

A decorative technical grid and identical floating cards would suggest a generic technology brand. Use existing instrument photographs, real signal names and short selection questions instead. Remove scroll-triggered section movement; keep motion for interactions the reader initiates.

## New-product publication gate

No list of unreleased models or manufacturer-approved new datasheets was supplied. Do **not** create a public SKU from an image filename, infer prices, or copy a competitor’s specifications. Supply one entry per new model: printed model and variant, family, approved datasheet revision, units/ranges and electrical/process connections, product photo with reuse rights, and (if available) matching GLB and MP4. Confirm the item is cleared for publication. Use the password-gated `/admin/catalogue` intake form to download a reviewable JSON draft. After checking the revision and adding the photo, add the approved `product` object to its family in `src/lib/products/` (new SKUs need no fabricated legacy redirect), check model-specific RFQ, search, sitemap, and translations before release.

## Release gate

Run production build, type check, catalogue checks and HTTP regression tests. Open a PR against `main`, inspect CI and deployment preview, then merge and verify the production hostname. Preview success alone does not prove production deployment.
