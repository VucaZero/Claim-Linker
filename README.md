# Claims Linker

Claims Linker is a claim-centered literature mapping workspace. It imports structured JSON, stores papers, claims, evidences, links, and clusters in SQLite, and renders the dataset in a React/Vite frontend.

## Run Locally

Install dependencies:

```bash
npm install
```

Start the SQLite API:

```bash
npm run server
```

Start the frontend:

```bash
npm run dev
```

Open:

```text
http://127.0.0.1:5173/
```

## Data

The JSON input template is in:

```text
src/db/input-template.json
```

Imported data is written to:

```text
data/claims-linker.sqlite
```

SQLite database files are ignored by Git.

## Verify

```bash
npm run lint
npm run build
```
