# Self-hosted application typography

Retrieved 2026-12-07 from the font authors' official repositories. These are
unmodified, complete normal-style variable WOFF2 files, not Latin-only subsets.
No font conversion package or application dependency was added.

| File | Source | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `manrope-variable.woff2` | https://raw.githubusercontent.com/googlefonts/manrope/master/fonts/webfonts/Manrope%5Bwght%5D.woff2 | 53892 | `30b83738add8c9edd9e3450b98036a9a8fb5668d0cbd4eb0ce5fe6761197f21f` |
| `source-serif-4-variable.woff2` | https://raw.githubusercontent.com/adobe-fonts/source-serif/release/WOFF2/VAR/SourceSerif4Variable-Roman.ttf.woff2 | 429100 | `940a76eda1388de39d38c8e7a79bf6ea058a387faee0a9f33c8d25c6ba05e1be` |

Both use SIL Open Font License 1.1. Retain the existing
[`manrope-OFL.txt`](../../public/licenses/manrope-OFL.txt) and the upstream Adobe
[`source-serif-4-OFL.txt`](../../public/licenses/source-serif-4-OFL.txt), obtained
from https://raw.githubusercontent.com/adobe-fonts/source-serif/release/LICENSE.md.
The existing PDF font assets are separate and unchanged.

The previous Google-loader configuration requested Latin preloading, normal style
and variable weights (Manrope 200-800; Source Serif 4 200-900). Its loader also
downloaded other available subsets. Complete local files retain that coverage.
Manrope remains preloaded; Source Serif remains `preload: false`. Both retain
`display: swap`, `--font-manrope` / `--font-source-serif`, and the explicit
Arial/Helvetica/sans-serif and Georgia/Times New Roman/serif fallback chains.

`fallbacks.css` retains the metric-adjusted Arial and Times New Roman faces from
the installed Next 16.4.6 Google loader (`calculateSizeAdjustValues`), ahead of
those explicit chains. Local automatic metric calculation differs, so it is
disabled in favor of these existing metrics. The complete Source Serif file also
contains optical-size variation; root `font-optical-sizing: none` keeps its
default optical size 20, matching the previous weight-only Google Fonts request.
