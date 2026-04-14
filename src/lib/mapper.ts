import type {
  Claim,
  Evidence,
  FieldKey,
  FieldView,
  Filters,
  Link,
  MapperData,
  Paper,
} from '../types/schema'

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

  return {
    papers: parsed.papers,
    claims: parsed.claims,
    evidences: parsed.evidences,
    links: parsed.links,
    clusters: parsed.clusters,
  }
}
