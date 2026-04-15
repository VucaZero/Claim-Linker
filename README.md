# Claims Linker

Claims Linker is a local-first literature mapping workspace centered on claims rather than paper-level summaries. It lets a researcher import structured JSON extracted from papers, persist the data in SQLite, and explore claim-to-claim relationships through a React interface.

The core idea is simple: papers provide provenance, claims are graph nodes, links are semantic edges, evidences support claims, and clusters group claims into higher-level research themes.

## Features

- Project-level JSON import for `papers`, `claims`, `evidences`, `links`, and `clusters`.
- SQLite-backed local database stored in `data/claims-linker.sqlite`.
- Claim-centered Connection Map with two view modes:
  - `Claim Topology`: claim nodes, semantic relation edges, and translucent paper regions.
  - `Paper Columns`: paper-oriented provenance columns for comparison.
- Papers page with expandable per-paper claim lists.
- Clusters page for reviewing grouped claims and synthesis themes.
- Centered claim detail modal opened by clicking a claim.
- Settings page for global filters:
  - text search
  - domain filter: `ALL / EV / RN`
  - evidence link visibility
  - cross-paper-only filtering
  - field view switching
- Data & Deploy page for JSON paste/import and current data export into the editor.

## Data Model

The input JSON must use this top-level shape:

```json
{
  "papers": [],
  "claims": [],
  "evidences": [],
  "links": [],
  "clusters": []
}
```

Templates and sample inputs:

```text
src/db/input-template.json
src/db/active.json
```

`links` define the topology. A link connects `source_id` and `target_id`, both of which must reference `claims[].claim_id`.

## Local Development

Install dependencies:

```bash
npm install
```

Start the SQLite API:

```bash
npm run server
```

Start the frontend in another terminal:

```bash
npm run dev
```

Open the Vite URL printed in the terminal. It is usually:

```text
http://127.0.0.1:5173/
```

If port `5173` is occupied, Vite will print another port such as `5174`.

## Import Active Data

`src/db/active.json` can be imported from the Data & Deploy page. For command-line import:

```bash
node --input-type=module -e "import fs from 'node:fs'; import { initializeDatabase, importMapperData } from './server/database.js'; initializeDatabase(); const data = JSON.parse(fs.readFileSync('src/db/active.json', 'utf8')); const saved = importMapperData(data); console.log({ papers: saved.papers.length, claims: saved.claims.length, evidences: saved.evidences.length, links: saved.links.length, clusters: saved.clusters.length });"
```

Imported data is written to:

```text
data/claims-linker.sqlite
```

SQLite database files are ignored by Git.

## API

```text
GET  /api/mapper-data
POST /api/import-json
```

`POST /api/import-json` accepts either the raw project JSON or `{ "data": projectJson }`.

## Verification

```bash
npm run lint
npm run build
```

## Deployment Notes

The current project is designed for local development on a laptop:

- Run `npm run server` for the local SQLite API.
- Run `npm run dev` for the Vite frontend.
- For a production-style deployment, build the frontend with `npm run build`, host `dist/` with a static file server, and run `server/index.js` as the API process behind the same origin or a configured reverse proxy.
- Keep `data/claims-linker.sqlite` on persistent disk if deployed beyond local development.
