# HS-Designs

Portfolio website for **HS Designs (Hassan Soliman)**, powered by a lightweight JSON CMS (`projects.json`) and synced with the editable Figma Design System & Prototype.

## Figma File (Editable Design + Prototype + Projects CMS)
- **Figma File:** https://www.figma.com/design/pBqmN21GEA2xHkvzSSwKIc
- **Pages:**
  - `01 — Portfolio Prototype` (Desktop 1440px, Mobile 390px, Menu Overlays, 12 Case Study screens, 116+ prototype links)
  - `02 — Projects CMS` (Visual database for all 12 Featured + 19 Archive projects, live-bound to 160 Figma Variables)
  - `03 — Design System & Components` (Color tokens, typography ramp, interactive component sets)

## Managing Projects (`projects.json` CMS)
All **12 featured projects** and **19 Behance archive projects** live in [`projects.json`](./projects.json):

- **Add a featured project:** Append an entry to the `"featured"` array with `id`, `title`, `category`, `client`, `year`, `deliverables`, `summary`, `image`, `url`, and `"status": "published"`.
- **Hide a project without deleting it:** Change `"status"` to `"draft"`.
- **Update archive links:** Edit the `"archive"` array.
- **Category filtering & Case Study modal:** Automatically generated from `projects.json` (clicking any project opens its case study modal with Previous/Next navigation and a direct Behance link).

## Running Locally
Because the site loads `projects.json` via `fetch()`, run any local static server (or host directly on GitHub Pages):

```bash
npx serve .
```
