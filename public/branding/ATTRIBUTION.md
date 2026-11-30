# Academic Mark provenance

Integrated on 2026-11-30 (Asia/Manila) under the owner's UI-05A/B assignment.

The owner-supplied exports in `C:\Users\admin\Documents\Documents\ThesiSHS-Design-Handoff` are the artwork source. No external logo, screenshot extraction or generated replacement artwork was used; no additional Figma call was made.

| Export | Application asset | SHA-256 (identical bytes) |
| --- | --- | --- |
| `Light.svg` | `thesishs-mark.svg` | `dbcfa1e49fbd0fd40f246bd895aabd1f8d655262c78e6172288bf12e07084d1b` |
| `Dark.svg` | `thesishs-mark-dark.svg` | `f293779593153bec830462579a6aab1f2def26f8e00ce2d8bfabc7e5f1348172` |

Both have a transparent 64 × 64 viewBox and three original paths. Geometry, stroke widths, proportions and supplied colors are preserved. Shared live text uses existing Source Serif 4 / Manrope fonts. The wordmark uses primary text, as in the identity kit; the spark remains gold.

`node scripts/generate-academic-brand-assets.cjs` derives the 16/32/48 px ICO, adaptive SVG browser icon, 180 px Apple icon and 192/512 px PWA icons using the already installed Sharp package. SVG/ICO backgrounds remain transparent; Apple/PWA raster assets have an opaque Paper Scholar backing with 16 units of clear space around the unmodified 64-unit artwork in a 96-unit canvas. No raster metadata or remote resource is embedded.

The manifest retains its original default `any` icon purpose. No maskable purpose was declared previously or added here. Browser favicon appearance follows browser/OS media preference; the in-app symbol follows the application's resolved Light/Dark/System theme. Installed operating-system icon refresh and small favicon acceptance require separate owner/device verification.
