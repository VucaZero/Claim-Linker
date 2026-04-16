import Database from 'better-sqlite3'
import { mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'

const dbPath = resolve(process.cwd(), 'data', 'claims-linker.sqlite')
mkdirSync(dirname(dbPath), { recursive: true })

export const db = new Database(dbPath)
db.pragma('journal_mode = WAL')
db.pragma('foreign_keys = ON')

function parseJson(value, fallback) {
  if (!value) return fallback
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

const defaultAreas = [
  {
    area_id: 'area_ev',
    name: 'Event Memory',
    color: '#8fb9a8',
    description: 'Default compatibility area for EV domain papers.',
  },
  {
    area_id: 'area_rn',
    name: 'Relational Networks',
    color: '#8aa7c2',
    description: 'Default compatibility area for RN domain papers.',
  },
]

function getPaperAreaId(paper) {
  if (paper.area_id) return paper.area_id
  return paper.domain === 'RN' ? 'area_rn' : 'area_ev'
}

function columnExists(table, column) {
  return db.prepare(`PRAGMA table_info(${table})`).all().some((row) => row.name === column)
}

export function initializeDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS areas (
      area_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      color TEXT NOT NULL,
      description TEXT
    );

    CREATE TABLE IF NOT EXISTS papers (
      paper_id TEXT PRIMARY KEY,
      nick TEXT NOT NULL,
      title TEXT NOT NULL,
      venue TEXT NOT NULL,
      year INTEGER NOT NULL,
      domain TEXT NOT NULL CHECK (domain IN ('EV', 'RN')),
      area_id TEXT REFERENCES areas(area_id) ON DELETE SET NULL,
      authors TEXT,
      doi TEXT,
      url TEXT,
      abstract TEXT,
      region_hint TEXT
    );

    CREATE TABLE IF NOT EXISTS claims (
      claim_id TEXT PRIMARY KEY,
      paper_id TEXT NOT NULL REFERENCES papers(paper_id) ON DELETE CASCADE,
      text TEXT NOT NULL,
      representation TEXT,
      normalized_statement TEXT NOT NULL,
      claim_type TEXT NOT NULL,
      topic_tags TEXT NOT NULL,
      abstraction_level TEXT,
      memory_schema TEXT,
      cognitive_schema TEXT,
      fields TEXT,
      position_hint TEXT
    );

    CREATE TABLE IF NOT EXISTS evidences (
      evidence_id TEXT PRIMARY KEY,
      claim_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
      evidence_type TEXT NOT NULL,
      text TEXT NOT NULL,
      locator TEXT,
      strength TEXT
    );

    CREATE TABLE IF NOT EXISTS links (
      link_id TEXT PRIMARY KEY,
      source_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
      target_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
      relation TEXT NOT NULL,
      confidence REAL NOT NULL,
      field TEXT,
      rationale TEXT,
      commonality TEXT,
      direction TEXT
    );

    CREATE TABLE IF NOT EXISTS clusters (
      cluster_id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      summary TEXT,
      tags TEXT,
      cluster_type TEXT
    );

    CREATE TABLE IF NOT EXISTS cluster_members (
      cluster_id TEXT NOT NULL REFERENCES clusters(cluster_id) ON DELETE CASCADE,
      claim_id TEXT NOT NULL REFERENCES claims(claim_id) ON DELETE CASCADE,
      sort_order INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (cluster_id, claim_id)
    );
  `)

  if (!columnExists('papers', 'area_id')) {
    db.exec('ALTER TABLE papers ADD COLUMN area_id TEXT')
  }
  if (!columnExists('claims', 'representation')) {
    db.exec('ALTER TABLE claims ADD COLUMN representation TEXT')
  }
  if (!columnExists('links', 'commonality')) {
    db.exec('ALTER TABLE links ADD COLUMN commonality TEXT')
  }

  const insertArea = db.prepare(`
    INSERT OR IGNORE INTO areas (area_id, name, color, description)
    VALUES (@area_id, @name, @color, @description)
  `)
  for (const area of defaultAreas) insertArea.run(area)
}

export function readMapperData() {
  const areas = db.prepare('SELECT * FROM areas ORDER BY name ASC').all()
  const papers = db
    .prepare('SELECT * FROM papers ORDER BY year DESC, nick ASC')
    .all()
    .map((paper) => ({
      ...paper,
      area_id: paper.area_id ?? getPaperAreaId(paper),
      region_hint: parseJson(paper.region_hint, undefined),
    }))

  const claims = db
    .prepare('SELECT * FROM claims ORDER BY claim_id ASC')
    .all()
    .map((claim) => ({
      ...claim,
      topic_tags: parseJson(claim.topic_tags, []),
      fields: parseJson(claim.fields, undefined),
      position_hint: parseJson(claim.position_hint, undefined),
    }))

  const evidences = db.prepare('SELECT * FROM evidences ORDER BY evidence_id ASC').all()
  const links = db.prepare('SELECT * FROM links ORDER BY link_id ASC').all()
  const clusterRows = db.prepare('SELECT * FROM clusters ORDER BY name ASC').all()
  const memberRows = db
    .prepare('SELECT * FROM cluster_members ORDER BY cluster_id ASC, sort_order ASC')
    .all()

  const membersByCluster = memberRows.reduce((groups, row) => {
    groups[row.cluster_id] = [...(groups[row.cluster_id] ?? []), row.claim_id]
    return groups
  }, {})

  const clusters = clusterRows.map((cluster) => ({
    ...cluster,
    tags: parseJson(cluster.tags, []),
    member_claims: membersByCluster[cluster.cluster_id] ?? [],
  }))

  return { areas, papers, claims, evidences, links, clusters }
}

function assertString(value, path) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${path} must be a non-empty string`)
  }
}

function assertArray(value, path) {
  if (!Array.isArray(value)) {
    throw new Error(`${path} must be an array`)
  }
}

export function validateMapperData(data) {
  if (data?.areas !== undefined) assertArray(data.areas, 'areas')
  assertArray(data?.papers, 'papers')
  assertArray(data?.claims, 'claims')
  assertArray(data?.evidences, 'evidences')
  assertArray(data?.links, 'links')
  assertArray(data?.clusters, 'clusters')

  for (const [index, area] of (data.areas ?? []).entries()) {
    assertString(area.area_id, `areas[${index}].area_id`)
    assertString(area.name, `areas[${index}].name`)
    assertString(area.color, `areas[${index}].color`)
  }

  for (const [index, paper] of data.papers.entries()) {
    assertString(paper.paper_id, `papers[${index}].paper_id`)
    assertString(paper.nick, `papers[${index}].nick`)
    assertString(paper.title, `papers[${index}].title`)
    assertString(paper.venue, `papers[${index}].venue`)
    if (!Number.isFinite(paper.year)) throw new Error(`papers[${index}].year must be a number`)
    if (paper.domain !== 'EV' && paper.domain !== 'RN') {
      throw new Error(`papers[${index}].domain must be EV or RN`)
    }
  }

  for (const [index, claim] of data.claims.entries()) {
    assertString(claim.claim_id, `claims[${index}].claim_id`)
    assertString(claim.paper_id, `claims[${index}].paper_id`)
    assertString(claim.text, `claims[${index}].text`)
    assertString(claim.normalized_statement, `claims[${index}].normalized_statement`)
    assertString(claim.claim_type, `claims[${index}].claim_type`)
    assertArray(claim.topic_tags, `claims[${index}].topic_tags`)
  }

  for (const [index, evidence] of data.evidences.entries()) {
    assertString(evidence.evidence_id, `evidences[${index}].evidence_id`)
    assertString(evidence.claim_id, `evidences[${index}].claim_id`)
    assertString(evidence.evidence_type, `evidences[${index}].evidence_type`)
    assertString(evidence.text, `evidences[${index}].text`)
  }

  for (const [index, link] of data.links.entries()) {
    assertString(link.link_id, `links[${index}].link_id`)
    assertString(link.source_id, `links[${index}].source_id`)
    assertString(link.target_id, `links[${index}].target_id`)
    assertString(link.relation, `links[${index}].relation`)
    if (!Number.isFinite(link.confidence)) {
      throw new Error(`links[${index}].confidence must be a number`)
    }
  }

  for (const [index, cluster] of data.clusters.entries()) {
    assertString(cluster.cluster_id, `clusters[${index}].cluster_id`)
    assertString(cluster.name, `clusters[${index}].name`)
    assertArray(cluster.member_claims, `clusters[${index}].member_claims`)
  }
}

const replaceProjectData = db.transaction((data) => {
  db.exec(`
    DELETE FROM cluster_members;
    DELETE FROM clusters;
    DELETE FROM links;
    DELETE FROM evidences;
    DELETE FROM claims;
    DELETE FROM papers;
    DELETE FROM areas;
  `)

  const insertArea = db.prepare(`
    INSERT INTO areas (area_id, name, color, description)
    VALUES (@area_id, @name, @color, @description)
  `)

  const insertPaper = db.prepare(`
    INSERT INTO papers (
      paper_id, nick, title, venue, year, domain, area_id, authors, doi, url, abstract, region_hint
    ) VALUES (
      @paper_id, @nick, @title, @venue, @year, @domain, @area_id, @authors, @doi, @url, @abstract, @region_hint
    )
  `)
  const insertClaim = db.prepare(`
    INSERT INTO claims (
      claim_id, paper_id, text, representation, normalized_statement, claim_type, topic_tags,
      abstraction_level, memory_schema, cognitive_schema, fields, position_hint
    ) VALUES (
      @claim_id, @paper_id, @text, @representation, @normalized_statement, @claim_type, @topic_tags,
      @abstraction_level, @memory_schema, @cognitive_schema, @fields, @position_hint
    )
  `)
  const insertEvidence = db.prepare(`
    INSERT INTO evidences (
      evidence_id, claim_id, evidence_type, text, locator, strength
    ) VALUES (
      @evidence_id, @claim_id, @evidence_type, @text, @locator, @strength
    )
  `)
  const insertLink = db.prepare(`
    INSERT INTO links (
      link_id, source_id, target_id, relation, confidence, field, rationale, commonality, direction
    ) VALUES (
      @link_id, @source_id, @target_id, @relation, @confidence, @field, @rationale, @commonality, @direction
    )
  `)
  const insertCluster = db.prepare(`
    INSERT INTO clusters (
      cluster_id, name, summary, tags, cluster_type
    ) VALUES (
      @cluster_id, @name, @summary, @tags, @cluster_type
    )
  `)
  const insertClusterMember = db.prepare(`
    INSERT INTO cluster_members (cluster_id, claim_id, sort_order)
    VALUES (@cluster_id, @claim_id, @sort_order)
  `)

  const areaMap = new Map(defaultAreas.map((area) => [area.area_id, area]))
  for (const area of data.areas ?? []) areaMap.set(area.area_id, area)
  for (const paper of data.papers) {
    const areaId = getPaperAreaId(paper)
    if (!areaMap.has(areaId)) {
      areaMap.set(areaId, {
        area_id: areaId,
        name: areaId.replace(/^area_/, '').toUpperCase(),
        color: paper.domain === 'RN' ? '#8aa7c2' : '#8fb9a8',
      })
    }
  }

  for (const area of areaMap.values()) {
    insertArea.run({
      area_id: area.area_id,
      name: area.name,
      color: area.color,
      description: area.description ?? null,
    })
  }

  for (const paper of data.papers) {
    insertPaper.run({
      ...paper,
      area_id: getPaperAreaId(paper),
      authors: paper.authors ?? null,
      doi: paper.doi ?? null,
      url: paper.url ?? null,
      abstract: paper.abstract ?? null,
      region_hint: paper.region_hint ? JSON.stringify(paper.region_hint) : null,
    })
  }

  for (const claim of data.claims) {
    insertClaim.run({
      ...claim,
      topic_tags: JSON.stringify(claim.topic_tags),
      representation: claim.representation ?? null,
      abstraction_level: claim.abstraction_level ?? null,
      memory_schema: claim.memory_schema ?? null,
      cognitive_schema: claim.cognitive_schema ?? null,
      fields: claim.fields ? JSON.stringify(claim.fields) : null,
      position_hint: claim.position_hint ? JSON.stringify(claim.position_hint) : null,
    })
  }

  for (const evidence of data.evidences) {
    insertEvidence.run({
      ...evidence,
      locator: evidence.locator ?? null,
      strength: evidence.strength ?? null,
    })
  }

  for (const link of data.links) {
    insertLink.run({
      ...link,
      field: link.field ?? null,
      rationale: link.rationale ?? null,
      commonality: link.commonality ?? null,
      direction: link.direction ?? null,
    })
  }

  for (const cluster of data.clusters) {
    insertCluster.run({
      cluster_id: cluster.cluster_id,
      name: cluster.name,
      summary: cluster.summary ?? null,
      tags: cluster.tags ? JSON.stringify(cluster.tags) : null,
      cluster_type: cluster.cluster_type ?? null,
    })

    cluster.member_claims.forEach((claimId, index) => {
      insertClusterMember.run({
        cluster_id: cluster.cluster_id,
        claim_id: claimId,
        sort_order: index,
      })
    })
  }
})

export function importMapperData(data) {
  validateMapperData(data)
  replaceProjectData(data)
  return readMapperData()
}

export function clearMapperData() {
  replaceProjectData({
    areas: defaultAreas,
    papers: [],
    claims: [],
    evidences: [],
    links: [],
    clusters: [],
  })
  return readMapperData()
}
