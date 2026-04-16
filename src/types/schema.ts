export type Domain = 'EV' | 'RN'

export type Area = {
  area_id: string
  name: string
  color: string
  description?: string
}

export type FieldKey =
  | 'mem_concept'
  | 'mem_type'
  | 'mem_store'
  | 'mem_organize'
  | 'mem_retrieve'
  | 'effect_summary'
  | 'topic_tags'

export type FieldView = 'default' | 'all' | FieldKey

export type Paper = {
  paper_id: string
  nick: string
  title: string
  venue: string
  year: number
  domain: Domain
  area_id?: string
  authors?: string
  doi?: string
  url?: string
  abstract?: string
  region_hint?: {
    x?: number
    y?: number
    radius?: number
    shape?: 'circle' | 'polygon'
  }
}

export type Claim = {
  claim_id: string
  paper_id: string
  text: string
  representation?: string
  normalized_statement: string
  claim_type: string
  topic_tags: string[]
  abstraction_level?: string
  memory_schema?: string
  cognitive_schema?: string
  fields?: FieldKey[]
  position_hint?: {
    x?: number
    y?: number
  }
}

export type Evidence = {
  evidence_id: string
  claim_id: string
  evidence_type: string
  text: string
  locator?: string
  strength?: 'weak' | 'medium' | 'strong'
}

export type Link = {
  link_id: string
  source_id: string
  target_id: string
  relation: string
  confidence: number
  field?: FieldKey
  rationale?: string
  commonality?: string
  direction?: 'directed' | 'undirected'
}

export type Cluster = {
  cluster_id: string
  name: string
  summary?: string
  tags?: string[]
  member_claims: string[]
  cluster_type?: string
}

export type MapperData = {
  areas: Area[]
  papers: Paper[]
  claims: Claim[]
  evidences: Evidence[]
  links: Link[]
  clusters: Cluster[]
}

export type Filters = {
  query: string
  domain: 'ALL' | Domain
  showEvidenceLinks: boolean
  crossPaperOnly: boolean
  fieldView: FieldView
}
