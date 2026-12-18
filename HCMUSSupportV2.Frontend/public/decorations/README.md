# Seasonal decorations – designer brief

Seasonal and ceremony artwork for Support HCMUS, in the style of the four reference renderings
(soft pastel washes, rounded shapes, flat colour with a few gradients, nothing photo-real).
The SVGs in each folder are **placeholders that set size, layout and palette**. Replace them file by file, keeping the
same names.

```
decorations/
  themes.json          names, dates, palette per theme (the app reads this)
  preview.html         open in a browser to see every theme in its slots
  tet/                 Tết Nguyên Đán      – mai, đèn lồng, lì xì
  tot-nghiep/          Lễ tốt nghiệp       – hoa phượng, mũ cử nhân, bằng
  trung-thu/           Tết Trung thu       – trăng, đèn ông sao, bánh trung thu
  nha-giao/            Ngày Nhà giáo 20/11 – hoa, sách, bút
```

## Slots (same five files in every theme)

| File          | viewBox       | Where it sits                                   | Rules |
|---------------|---------------|-------------------------------------------------|-------|
| `hero.svg`    | `0 0 960 320` | Top-right of the page header, behind the title  | Left ~40% fades to transparent (page title sits there). Keep the main subject in the right 60%. |
| `corner.svg`  | `0 0 280 280` | Bottom-left of the sidebar                      | Anchored bottom-left; ground/hill touches the bottom and left edges. The upper-right stays light, so menu items above it remain readable. |
| `card.svg`    | `0 0 200 120` | Bottom-right of each stat card                  | Anchored bottom-right. Low contrast: the number on the card must stay the most visible thing. |
| `motif-1.svg` | `0 0 64 64`   | Empty states, section headers, scattered accents | Single object, centred, reads at 24 px. |
| `motif-2.svg` | `0 0 64 64`   | Same as motif-1                                  | A second object from the same theme. |

Keep the viewBox exactly as given; the app positions art by these boxes.

## Technical rules

- **Vector only** in these slots: no embedded `<image>`/base64, no `<text>` (all wording lives in the UI so it can be translated and kept accessible), no fonts, scripts, `<foreignObject>` or external links.
- **Transparent background.** No full-bleed rectangle.
- **Size:** `hero` ≤ 30 KB, `corner` ≤ 15 KB, `card` and motifs ≤ 8 KB. Before delivery, run the files through SVGO (or export from Figma with "outline text", no "include id attribute" bloat).
- **Prefix every `id`** with the theme short code (`tet-`, `tn-`, `tt-`, `ng-`) and slot, e.g. `tet-hero-lantern`. The app may inline several SVGs on one page, and duplicate ids would clash.
- Colours: start from the theme's `palette` in `themes.json`; keep the soft pastel feel of the renderings.
  If you change a theme's main colours, update `palette` too.
- Reuse with `<use href="#…">` instead of copy-pasting repeated shapes (petals, confetti); this keeps files small.
- Check at 50%, 100% and 200% zoom, and at 375 px wide (mobile shows only the right part of `hero`).

## Raster images (later)

Some themes may later get raster artwork (photos, painterly illustrations). These will be **optional extra files**
next to the SVGs, never replacing them:

- `hero@2x.webp` (1920×640) with an `.avif` sibling if possible; ≤ 150 KB.
- The SVG stays as the fallback and for small screens.
- Brief for these will follow separately.

## Adding a fifth theme

Copy any theme folder, rename it, add an entry in `themes.json` (id = folder name), replace the five SVGs.
Ideas: Khai giảng (tháng 9), Ngày thành lập Trường, Ngày hội Khoa học, Giáng sinh, Quốc tế Phụ nữ 8/3.
