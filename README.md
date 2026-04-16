# Claims Linker

Claims Linker is a local-first literature mapping workspace centered on claims rather than paper-level summaries. It lets a researcher import structured JSON extracted from papers, persist the data in SQLite, and explore claim-to-claim relationships through a React interface.

The core idea is simple: articles provide provenance, claims are graph nodes, links are semantic edges, evidences support claims, and clusters group claims into higher-level research themes. The next roadmap generalizes `domain` into configurable `area` groups so the graph can organize cross-domain reading at larger scale.

## Features

- Project-level JSON import for `papers`, `claims`, `evidences`, `links`, and `clusters`.
- SQLite-backed local database stored in `data/claims-linker.sqlite`.
- Claim-centered Graph with two view modes:
  - `Claim Topology`: claim nodes, semantic relation edges, and translucent paper regions.
  - `Paper Columns`: paper-oriented provenance columns for comparison.
- Graph controls for zoom, pan, fit, reset, and compact / label / focus density modes.
- Relations page for the textual relation and evidence-edge list.
- Papers page with expandable per-paper claim lists.
- Clusters page for reviewing grouped claims and synthesis themes.
- Centered claim detail modal opened by clicking a claim.
- Sidebar Variable View for global filters:
  - text search
  - domain filter: `ALL / EV / RN`
  - evidence link visibility
  - cross-paper-only filtering
  - field view switching
- Data Import page for JSON paste/import, local JSON upload, current data export into the editor, and clear-all database reset.
- JSON Format page for the current input structure.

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

`src/db/active.json` can be imported from the Data Import page. For command-line import:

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
POST /api/clear-data
```

`POST /api/import-json` accepts either the raw project JSON or `{ "data": projectJson }`.

`POST /api/clear-data` clears all SQLite project tables and returns an empty project payload.

## Roadmap

The next implementation plan is tracked in `docs/TODO.md` and is based on `docs/OPTIMISM.md`:

- Generalize `domain` into configurable `area` groups with colors.
- Upgrade Graph layout so same-area articles cluster and different areas separate without hull overlap.
- Add clickable link / Commonality briefs for recording user synthesis on edges.
- Add Claim List, Data Base, Data IO, and Meta OP workflows.
- Add form-based CRUD for areas, articles, claims, evidences, and links.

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
