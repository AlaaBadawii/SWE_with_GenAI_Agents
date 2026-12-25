# Developer Getting Started

This guide covers prerequisites, installation, configuration, scripts, verification, and troubleshooting for developing **LedgerFlow** (`exercises/01-expense-tracker`).

---

## Prerequisites

- **Node.js** (verified with `v24.14.0`; Node 18.17+ is required by Next.js 14)
- **npm** (verified with `11.9.0`; lockfile is `package-lock.json`)
- A modern desktop or mobile browser with `localStorage` enabled

---

## Installation & Running Locally

All application code and dependencies live inside `exercises/01-expense-tracker`:

```bash
cd exercises/01-expense-tracker
npm install
```

### Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. On first visit, the app automatically seeds 15 sample expenses into `localStorage` so charts, filters, and exports can be exercised immediately.

### Build & Run for Production

```bash
npm run build
npm run start
```

`next build` compiles TypeScript, runs ESLint, and statically prerenders `/` (`27.1 kB` route size, `114 kB` First Load JS).

---

## Available npm Scripts

Defined in [`package.json`](../../package.json):

| Script | Command | Purpose |
| :--- | :--- | :--- |
| `npm run dev` | `next dev` | Starts the Next.js development server with Fast Refresh on port `3000`. |
| `npm run build` | `next build` | Runs type/lint checks and generates the production build in `.next/`. |
| `npm run start` | `next start` | Serves the production build from `.next/`. |
| `npm run lint` | `next lint` | Runs ESLint with `next/core-web-vitals`. |
| `npm run typecheck` | `tsc --noEmit` | Runs strict TypeScript typechecking without emitting files. |

---

## Configuration Files

LedgerFlow requires **no environment variables** (`.env` files are not used because there are no backend services or external API keys).

| File | Key Settings |
| :--- | :--- |
| [`next.config.mjs`](../../next.config.mjs) | Enables `reactStrictMode: true`. |
| [`tsconfig.json`](../../tsconfig.json) | `strict: true`, `noEmit: true`, `moduleResolution: "bundler"`, path alias `@/*` mapped to `./src/*`. |
| [`tailwind.config.ts`](../../tailwind.config.ts) | Scans `./src/{pages,components,app}/**/*.{js,ts,jsx,tsx,mdx}`; extends `fontFamily.sans` (`Inter` fallback stack) and custom `boxShadow.soft` / `boxShadow.card`. |
| [`postcss.config.mjs`](../../postcss.config.mjs) | Enables `tailwindcss` and `autoprefixer`. |
| [`.eslintrc.json`](../../.eslintrc.json) | Extends `next/core-web-vitals`. |

---

## Testing & Verification

No automated unit or end-to-end test framework (e.g., Jest, Vitest, Playwright) is currently configured in `package.json`. Before committing changes, run the static verification suite and perform manual checks:

```bash
cd exercises/01-expense-tracker
npm run typecheck && npm run lint && npm run build
```

### Recommended Manual Verification Checklist

1. **CRUD & Validation**: Add an expense with invalid values (empty description, negative/3-decimal amount, invalid date) to verify inline error messages; then add, edit, and delete a valid expense and reload the page to confirm `localStorage` persistence.
2. **Analytics & Filtering**: Confirm KPI cards, 6-month trend bars, and category donut chart update immediately; click a donut segment to toggle category filtering; test search, date presets, and sort options.
3. **Export System**:
   - Trigger **Quick CSV (All)** and **Quick CSV (Filtered)** from the header split button.
   - Open the **Export Drawer**, test all 4 templates (`Detailed Ledger`, `Tax Report`, `Monthly Summary`, `Category Analysis`) across `CSV`, `JSON`, and `PDF`, verify **Use dashboard filters**, verify Table and Raw/PDF previews, and confirm new entries appear under the **History** tab.
   - Test a description starting with `=SUM(A1:A2)` in CSV output to confirm it is prefixed with `'` (CWE-1236 mitigation).
4. **Storage Reset**: Use **Clear all data** and **Load sample data** in the footer, and verify reload behavior.

---

## Troubleshooting

| Issue | Cause | Resolution |
| :--- | :--- | :--- |
| **Port 3000 already in use** | Another local server is bound to `3000`. | Run `npx next dev -p 3001` (or `npx next start -p 3001`). |
| **"Unable to read expenses from localStorage"** or **"Could not save changes to localStorage"** | Browser storage is disabled (e.g., strict privacy mode), corrupted, or exceeds quota. | Enable site storage for `localhost`, or open DevTools -> Application -> Local Storage and inspect/remove `expense-tracker:v1:expenses` and `expense-tracker:v2:export-history`. |
| **Sample data does not reappear after deleting everything** | Clearing all expenses saves `[]`, distinguishing an empty ledger from a first visit (`null`). | Click **Load sample data** in the page footer, or delete the `expense-tracker:v1:expenses` key in DevTools and refresh. |
| **Non-Latin characters show as `?` in exported PDF** | `pdfExporter.ts` uses built-in PDF Type1 Helvetica (ASCII-only with NFKD diacritic transliteration). | Use **CSV** (UTF-8 with BOM) or **JSON** (UTF-8) when full Unicode preservation is needed. |
| **Stale build errors after switching git branches** | Cached `.next` build artifacts or `tsconfig.tsbuildinfo` from another branch. | Remove `.next` and `tsconfig.tsbuildinfo` inside `exercises/01-expense-tracker` and re-run `npm run typecheck && npm run build`. |

---

## Related Documentation

- [Architecture Overview](./architecture.md)
- [Data Model, Validation, and Storage](./data-model-and-storage.md)
- [Hybrid Export System Reference](./export-system.md)
- [End-User Getting Started](../user/getting-started.md)
