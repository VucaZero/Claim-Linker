import type {
  Claim,
  Area,
  Evidence,
  FieldKey,
  FieldView,
  Filters,
  Link,
  MapperData,
  Paper,
} from '../types/schema'

export const defaultAreas: Area[] = [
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

export const fieldLabels: Record<FieldView, string> = {
  default: 'Default',
  all: 'All fields',
  mem_concept: '记忆概念',
  mem_type: '记忆表征',
  mem_store: '存储机制',
  mem_organize: '组织更新',
  mem_retrieve: '检索路径',
  effect_summary: '效果表述',
  topic_tags: '主题标签',
}

export const fieldOptions: FieldView[] = [
  'default',
  'all',
  'mem_concept',
  'mem_type',
  'mem_store',
  'mem_organize',
  'mem_retrieve',
  'effect_summary',
  'topic_tags',
]

const defaultFields: FieldKey[] = ['mem_concept', 'mem_organize', 'effect_summary']

export function getPaperMap(papers: Paper[]) {
  return new Map(papers.map((paper) => [paper.paper_id, paper]))
}

export function getClaimMap(claims: Claim[]) {
  return new Map(claims.map((claim) => [claim.claim_id, claim]))
}

export function getAreaMap(areas: Area[]) {
  return new Map(areas.map((area) => [area.area_id, area]))
}

export function getPaperAreaId(paper: Paper) {
  if (paper.area_id) return paper.area_id
  return paper.domain === 'RN' ? 'area_rn' : 'area_ev'
}

export function getEvidenceByClaim(evidences: Evidence[]) {
  return evidences.reduce<Record<string, Evidence[]>>((groups, evidence) => {
    groups[evidence.claim_id] = [...(groups[evidence.claim_id] ?? []), evidence]
    return groups
  }, {})
}

export function claimMatchesField(claim: Claim, fieldView: FieldView) {
  if (fieldView === 'all') return true

  const fields = claim.fields ?? []
  if (fieldView === 'default') {
    return fields.some((field) => defaultFields.includes(field))
  }

  return fields.includes(fieldView)
}

export function linkMatchesField(link: Link, fieldView: FieldView) {
  if (fieldView === 'all') return true
  if (fieldView === 'default') return !link.field || defaultFields.includes(link.field)
  return link.field === fieldView
}

export function applyFilters(data: MapperData, filters: Filters) {
  const paperMap = getPaperMap(data.papers)
  const claimMap = getClaimMap(data.claims)
  const query = filters.query.trim().toLowerCase()

  const domainClaims = data.claims.filter((claim) => {
    const paper = paperMap.get(claim.paper_id)
    if (!paper) return false
    if (filters.domain !== 'ALL' && paper.domain !== filters.domain) return false
    if (!claimMatchesField(claim, filters.fieldView)) return false

    if (!query) return true
    const haystack = [
      claim.text,
      claim.normalized_statement,
      claim.claim_type,
      claim.topic_tags.join(' '),
      paper.nick,
      paper.title,
      paper.venue,
    ]
      .join(' ')
      .toLowerCase()

    return haystack.includes(query)
  })

  const domainClaimIds = new Set(domainClaims.map((claim) => claim.claim_id))
  const links = data.links.filter((link) => {
    if (!domainClaimIds.has(link.source_id) || !domainClaimIds.has(link.target_id)) return false
    if (!linkMatchesField(link, filters.fieldView)) return false
    if (!filters.crossPaperOnly) return true

    const source = claimMap.get(link.source_id)
    const target = claimMap.get(link.target_id)
    return Boolean(source && target && source.paper_id !== target.paper_id)
  })

  if (!filters.crossPaperOnly) {
    return { claims: domainClaims, links }
  }

  const linkedClaimIds = new Set(links.flatMap((link) => [link.source_id, link.target_id]))
  return {
    claims: domainClaims.filter((claim) => linkedClaimIds.has(claim.claim_id)),
    links,
  }
}

export function parseMapperData(raw: string): MapperData {
  const parsed = JSON.parse(raw) as Partial<MapperData>
  if (!Array.isArray(parsed.papers)) {
    throw new Error('Missing array field: papers')
  }
  if (!Array.isArray(parsed.claims)) {
    throw new Error('Missing array field: claims')
  }
  if (!Array.isArray(parsed.evidences)) {
    throw new Error('Missing array field: evidences')
  }
  if (!Array.isArray(parsed.links)) {
    throw new Error('Missing array field: links')
  }
  if (!Array.isArray(parsed.clusters)) {
    throw new Error('Missing array field: clusters')
  }

  return normalizeMapperData({
    areas: parsed.areas ?? [],
    papers: parsed.papers,
    claims: parsed.claims,
    evidences: parsed.evidences,
    links: parsed.links,
    clusters: parsed.clusters,
  })
}

export type ValidationIssue = {
  path: string
  message: string
}

export function validateMapperDataFields(data: MapperData): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  const paperIds = new Set(data.papers.map((paper) => paper.paper_id))
  const claimIds = new Set(data.claims.map((claim) => claim.claim_id))

  data.papers.forEach((paper, index) => {
    if (!paper.paper_id) issues.push({ path: `papers[${index}].paper_id`, message: 'Required paper id is missing.' })
    if (!paper.title) issues.push({ path: `papers[${index}].title`, message: 'Required title is missing.' })
    if (!paper.venue) issues.push({ path: `papers[${index}].venue`, message: 'Required venue is missing.' })
    if (!Number.isFinite(paper.year)) issues.push({ path: `papers[${index}].year`, message: 'Year must be a number.' })
  })

  data.claims.forEach((claim, index) => {
    if (!claim.claim_id) issues.push({ path: `claims[${index}].claim_id`, message: 'Required claim id is missing.' })
    if (!paperIds.has(claim.paper_id)) issues.push({ path: `claims[${index}].paper_id`, message: 'Claim references a missing paper.' })
    if (!claim.text) issues.push({ path: `claims[${index}].text`, message: 'Required claim text is missing.' })
    if (!claim.normalized_statement) issues.push({ path: `claims[${index}].normalized_statement`, message: 'Required normalized statement is missing.' })
    if (!Array.isArray(claim.topic_tags)) issues.push({ path: `claims[${index}].topic_tags`, message: 'Topic tags must be an array.' })
  })

  data.evidences.forEach((evidence, index) => {
    if (!claimIds.has(evidence.claim_id)) issues.push({ path: `evidences[${index}].claim_id`, message: 'Evidence references a missing claim.' })
    if (!evidence.text) issues.push({ path: `evidences[${index}].text`, message: 'Required evidence text is missing.' })
  })

  data.links.forEach((link, index) => {
    if (!claimIds.has(link.source_id)) issues.push({ path: `links[${index}].source_id`, message: 'Link source references a missing claim.' })
    if (!claimIds.has(link.target_id)) issues.push({ path: `links[${index}].target_id`, message: 'Link target references a missing claim.' })
    if (!link.relation) issues.push({ path: `links[${index}].relation`, message: 'Required relation is missing.' })
    if (!Number.isFinite(link.confidence)) issues.push({ path: `links[${index}].confidence`, message: 'Confidence must be a number.' })
  })

  data.clusters.forEach((cluster, index) => {
    cluster.member_claims.forEach((claimId) => {
      if (!claimIds.has(claimId)) issues.push({ path: `clusters[${index}].member_claims`, message: `Missing claim: ${claimId}` })
    })
  })

  return issues
}

export function normalizeMapperData(data: MapperData): MapperData {
  const areaMap = new Map(defaultAreas.map((area) => [area.area_id, area]))
  for (const area of data.areas ?? []) {
    areaMap.set(area.area_id, area)
  }

  const papers = data.papers.map((paper) => ({
    ...paper,
    area_id: paper.area_id ?? getPaperAreaId(paper),
  }))

  for (const paper of papers) {
    const areaId = getPaperAreaId(paper)
    if (!areaMap.has(areaId)) {
      areaMap.set(areaId, {
        area_id: areaId,
        name: areaId.replace(/^area_/, '').toUpperCase(),
        color: paper.domain === 'RN' ? '#8aa7c2' : '#8fb9a8',
      })
    }
  }

  return {
    ...data,
    areas: Array.from(areaMap.values()),
    papers,
  }
}
