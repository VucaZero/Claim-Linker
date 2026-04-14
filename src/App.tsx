import { useEffect, useMemo, useState } from 'react'
import { sampleData } from './data/sampleData'
import {
  applyFilters,
  fieldLabels,
  fieldOptions,
  getClaimMap,
  getEvidenceByClaim,
  getPaperMap,
  parseMapperData,
} from './lib/mapper'
import type { Claim, FieldView, Filters, MapperData } from './types/schema'
import './App.css'

type PageId = 'overview' | 'map' | 'papers' | 'clusters' | 'data' | 'settings'
type MapViewMode = 'topology' | 'columns'
type ClaimLink = MapperData['links'][number]

const pages: Array<{ id: PageId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'map', label: 'Connection Map' },
  { id: 'papers', label: 'Papers' },
  { id: 'clusters', label: 'Clusters' },
  { id: 'data', label: 'Data & Deploy' },
  { id: 'settings', label: 'Settings' },
]

const initialFilters: Filters = {
  query: '',
  domain: 'ALL',
  showEvidenceLinks: true,
  crossPaperOnly: false,
  fieldView: 'default',
}

function App() {
  const [activePage, setActivePage] = useState<PageId>('map')
  const [data, setData] = useState<MapperData>(sampleData)
  const [filters, setFilters] = useState<Filters>(initialFilters)
  const [selectedClaimId, setSelectedClaimId] = useState('claim_ev_map')
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [jsonDraft, setJsonDraft] = useState('')
  const [dataMessage, setDataMessage] = useState('Ready to import project JSON.')
  const [apiStatus, setApiStatus] = useState('Using bundled sample data until the SQLite API responds.')
  const [expandedPapers, setExpandedPapers] = useState<Set<string>>(
    () => new Set(sampleData.papers.map((paper) => paper.paper_id)),
  )

  const paperMap = useMemo(() => getPaperMap(data.papers), [data.papers])
  const claimMap = useMemo(() => getClaimMap(data.claims), [data.claims])
  const evidenceByClaim = useMemo(
    () => getEvidenceByClaim(data.evidences),
    [data.evidences],
  )
  const filtered = useMemo(() => applyFilters(data, filters), [data, filters])
  const selectedClaim = claimMap.get(selectedClaimId)

  const visibleClaimIds = useMemo(
    () => new Set(filtered.claims.map((claim) => claim.claim_id)),
    [filtered.claims],
  )

  useEffect(() => {
    let ignore = false

    async function loadDatabaseData() {
      try {
        const response = await fetch('/api/mapper-data')
        if (!response.ok) throw new Error(`API returned ${response.status}`)
        const nextData = await response.json() as MapperData
        if (ignore || nextData.claims.length === 0) {
          if (!ignore) setApiStatus('SQLite API is available. Database is empty; showing bundled sample data.')
          return
        }
        setData(nextData)
        setSelectedClaimId(nextData.claims[0]?.claim_id ?? '')
        setExpandedPapers(new Set(nextData.papers.map((paper) => paper.paper_id)))
        setApiStatus('SQLite API connected. Data loaded from database.')
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown API error'
        if (!ignore) setApiStatus(`SQLite API unavailable: ${message}. Showing bundled sample data.`)
      }
    }

    void loadDatabaseData()
    return () => {
      ignore = true
    }
  }, [])

  function updateFilter<Key extends keyof Filters>(key: Key, value: Filters[Key]) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function selectClaim(claimId: string) {
    setSelectedClaimId(claimId)
    setIsDetailOpen(true)
  }

  async function importJson() {
    try {
      const parsedData = parseMapperData(jsonDraft)
      const response = await fetch('/api/import-json', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: parsedData }),
      })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error ?? `API returned ${response.status}`)
      }

      const nextData = payload.data as MapperData
      setData(nextData)
      setSelectedClaimId(nextData.claims[0]?.claim_id ?? '')
      setExpandedPapers(new Set(nextData.papers.map((paper) => paper.paper_id)))
      setDataMessage(payload.message ?? 'JSON imported into SQLite.')
      setApiStatus('SQLite API connected. Data loaded from database.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown JSON error'
      setDataMessage(`Import failed: ${message}`)
    }
  }

  function loadCurrentJson() {
    setJsonDraft(JSON.stringify(data, null, 2))
    setDataMessage('Current project data loaded into the JSON editor.')
  }

  function togglePaper(paperId: string) {
    setExpandedPapers((current) => {
      const next = new Set(current)
      if (next.has(paperId)) {
        next.delete(paperId)
      } else {
        next.add(paperId)
      }
      return next
    })
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span>CL</span>
          <div>
            <strong>Claims Linker</strong>
            <small>Claim graph workspace</small>
          </div>
        </div>
        <nav className="nav-list" aria-label="Main navigation">
          {pages.map((page) => (
            <button
              className={activePage === page.id ? 'active' : ''}
              key={page.id}
              onClick={() => setActivePage(page.id)}
            >
              {page.label}
            </button>
          ))}
        </nav>
      </aside>

      <main className="workspace">
        <Header filteredCount={filtered.claims.length} data={data} filters={filters} />

        {activePage === 'overview' && (
          <Overview
            data={data}
            filteredClaims={filtered.claims}
            filteredLinks={filtered.links}
            onOpenMap={() => setActivePage('map')}
          />
        )}
        {activePage === 'map' && (
          <ConnectionMap
            data={data}
            filters={filters}
            filteredClaims={filtered.claims}
            filteredLinks={filtered.links}
            selectedClaimId={selectedClaimId}
            selectClaim={selectClaim}
          />
        )}
        {activePage === 'papers' && (
          <PapersPage
            data={data}
            expandedPapers={expandedPapers}
            togglePaper={togglePaper}
            visibleClaimIds={visibleClaimIds}
            selectedClaimId={selectedClaimId}
            selectClaim={selectClaim}
          />
        )}
        {activePage === 'clusters' && (
          <ClustersPage
            data={data}
            visibleClaimIds={visibleClaimIds}
            selectedClaimId={selectedClaimId}
            selectClaim={selectClaim}
          />
        )}
        {activePage === 'data' && (
          <DataDeployPage
            jsonDraft={jsonDraft}
            setJsonDraft={setJsonDraft}
            dataMessage={dataMessage}
            apiStatus={apiStatus}
            importJson={importJson}
            loadCurrentJson={loadCurrentJson}
          />
        )}
        {activePage === 'settings' && (
          <SettingsPage filters={filters} updateFilter={updateFilter} />
        )}
      </main>

      {isDetailOpen && selectedClaim && (
        <DetailPanel
          claim={selectedClaim}
          paper={paperMap.get(selectedClaim.paper_id)}
          evidences={evidenceByClaim[selectedClaim.claim_id] ?? []}
          links={data.links.filter(
            (link) =>
              link.source_id === selectedClaimId || link.target_id === selectedClaimId,
          )}
          claimMap={claimMap}
          closeDetail={() => setIsDetailOpen(false)}
        />
      )}
    </div>
  )
}

function GlobalFilters({
  filters,
  updateFilter,
}: {
  filters: Filters
  updateFilter: <Key extends keyof Filters>(key: Key, value: Filters[Key]) => void
}) {
  return (
    <section className="filter-panel" aria-label="Global filters">
      <h2>Global Filters</h2>
      <label>
        Search
        <input
          value={filters.query}
          onChange={(event) => updateFilter('query', event.target.value)}
          placeholder="claim, tag, paper..."
        />
      </label>
      <label>
        Domain
        <select
          value={filters.domain}
          onChange={(event) => updateFilter('domain', event.target.value as Filters['domain'])}
        >
          <option value="ALL">ALL</option>
          <option value="EV">EV</option>
          <option value="RN">RN</option>
        </select>
      </label>
      <label>
        Field View
        <select
          value={filters.fieldView}
          onChange={(event) => updateFilter('fieldView', event.target.value as FieldView)}
        >
          {fieldOptions.map((field) => (
            <option value={field} key={field}>
              {fieldLabels[field]}
            </option>
          ))}
        </select>
      </label>
      <button
        className={filters.showEvidenceLinks ? 'toggle on' : 'toggle'}
        onClick={() => updateFilter('showEvidenceLinks', !filters.showEvidenceLinks)}
      >
        Evidence links {filters.showEvidenceLinks ? 'on' : 'off'}
      </button>
      <button
        className={filters.crossPaperOnly ? 'toggle on' : 'toggle'}
        onClick={() => updateFilter('crossPaperOnly', !filters.crossPaperOnly)}
      >
        Cross-paper only {filters.crossPaperOnly ? 'on' : 'off'}
      </button>
    </section>
  )
}

function Header({
  filteredCount,
  data,
  filters,
}: {
  filteredCount: number
  data: MapperData
  filters: Filters
}) {
  return (
    <header className="workspace-header">
      <div>
        <p>Research graph</p>
        <h1>Claim-centered literature mapping</h1>
      </div>
      <div className="metric-row">
        <Metric label="Papers" value={data.papers.length} />
        <Metric label="Visible claims" value={filteredCount} />
        <Metric label="Field" value={fieldLabels[filters.fieldView]} />
      </div>
    </header>
  )
}

function SettingsPage({
  filters,
  updateFilter,
}: {
  filters: Filters
  updateFilter: <Key extends keyof Filters>(key: Key, value: Filters[Key]) => void
}) {
  return (
    <section className="settings-page">
      <article className="glass-card settings-card">
        <p>Settings</p>
        <h2>Global filters</h2>
        <p>
          These controls affect Connection Map, Papers, and Clusters without resetting
          the current page context.
        </p>
        <GlobalFilters filters={filters} updateFilter={updateFilter} />
      </article>
    </section>
  )
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  )
}

function Overview({
  data,
  filteredClaims,
  filteredLinks,
  onOpenMap,
}: {
  data: MapperData
  filteredClaims: Claim[]
  filteredLinks: MapperData['links']
  onOpenMap: () => void
}) {
  const evPapers = data.papers.filter((paper) => paper.domain === 'EV').length
  const rnPapers = data.papers.filter((paper) => paper.domain === 'RN').length

  return (
    <section className="page-grid">
      <article className="glass-card hero-card">
        <p>Overview</p>
        <h2>Trace repeated claims across papers without flattening evidence.</h2>
        <button onClick={onOpenMap}>Open Connection Map</button>
      </article>
      <article className="glass-card">
        <h2>Dataset</h2>
        <div className="stats-grid">
          <Metric label="EV papers" value={evPapers} />
          <Metric label="RN papers" value={rnPapers} />
          <Metric label="Evidence" value={data.evidences.length} />
          <Metric label="Clusters" value={data.clusters.length} />
        </div>
      </article>
      <article className="glass-card">
        <h2>Active View</h2>
        <p>
          {filteredClaims.length} claims and {filteredLinks.length} claim links match the
          current filters.
        </p>
      </article>
    </section>
  )
}

function ConnectionMap({
  data,
  filters,
  filteredClaims,
  filteredLinks,
  selectedClaimId,
  selectClaim,
}: {
  data: MapperData
  filters: Filters
  filteredClaims: Claim[]
  filteredLinks: MapperData['links']
  selectedClaimId: string
  selectClaim: (claimId: string) => void
}) {
  const claimsByPaper = data.papers.map((paper) => ({
    paper,
    claims: filteredClaims.filter((claim) => claim.paper_id === paper.paper_id),
  }))
  const evidenceByClaim = getEvidenceByClaim(data.evidences)
  const visibleClaimIds = new Set(filteredClaims.map((claim) => claim.claim_id))
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>('topology')

  return (
    <section className="map-page">
      <div className="map-toolbar">
        <div>
          <h2>Connection Map</h2>
          <p>{mapViewMode === 'topology' ? 'Claim links drive the graph. Papers are translucent provenance regions.' : 'Paper columns show claim provenance by source.'}</p>
        </div>
        <div className="segmented-control" aria-label="Connection map view mode">
          <button
            className={mapViewMode === 'topology' ? 'active' : ''}
            onClick={() => setMapViewMode('topology')}
          >
            Claim Topology
          </button>
          <button
            className={mapViewMode === 'columns' ? 'active' : ''}
            onClick={() => setMapViewMode('columns')}
          >
            Paper Columns
          </button>
        </div>
      </div>

      {mapViewMode === 'topology' ? (
        <ClaimTopology
          data={data}
          filteredClaims={filteredClaims}
          filteredLinks={filteredLinks}
          selectedClaimId={selectedClaimId}
          selectClaim={selectClaim}
        />
      ) : (
        <div className="map-strip">
          {claimsByPaper.map(({ paper, claims }) => (
            <article className="paper-region" key={paper.paper_id}>
              <div className={`paper-head ${paper.domain.toLowerCase()}`}>
                <span>{paper.domain}</span>
                <h2>{paper.nick}</h2>
                <p>{paper.year} · {paper.venue}</p>
              </div>
              <div className="claim-stack">
                {claims.map((claim) => (
                  <button
                    className={selectedClaimId === claim.claim_id ? 'claim-node selected' : 'claim-node'}
                    key={claim.claim_id}
                    onClick={() => selectClaim(claim.claim_id)}
                  >
                    <span>{claim.claim_type}</span>
                    {claim.normalized_statement}
                  </button>
                ))}
                {claims.length === 0 && <p className="empty-note">No visible claims.</p>}
              </div>
            </article>
          ))}
        </div>
      )}

      <section className="link-layer glass-card">
        <h2>Visible relations</h2>
        <div className="relation-list">
          {filteredLinks.map((link) => (
            <RelationRow data={data} link={link} key={link.link_id} />
          ))}
          {filters.showEvidenceLinks &&
            filteredClaims.flatMap((claim) =>
              (evidenceByClaim[claim.claim_id] ?? []).map((evidence) => (
                <div className="evidence-edge" key={evidence.evidence_id}>
                  <span>evidence</span>
                  <strong>{claim.claim_id}</strong>
                  <p>{evidence.text}</p>
                </div>
              )),
            )}
          {filteredLinks.length === 0 && <p className="empty-note">No claim links match this view.</p>}
          {!filters.showEvidenceLinks && (
            <p className="empty-note">Claim to evidence edges are hidden by the global filter.</p>
          )}
        </div>
        <p className="caption">
          {visibleClaimIds.size} claim nodes are active in the current field view.
        </p>
      </section>
    </section>
  )
}

function ClaimTopology({
  data,
  filteredClaims,
  filteredLinks,
  selectedClaimId,
  selectClaim,
}: {
  data: MapperData
  filteredClaims: Claim[]
  filteredLinks: ClaimLink[]
  selectedClaimId: string
  selectClaim: (claimId: string) => void
}) {
  const paperMap = getPaperMap(data.papers)
  const claimMap = getClaimMap(filteredClaims)
  const paperGroups = data.papers
    .map((paper) => ({
      paper,
      claims: filteredClaims.filter((claim) => claim.paper_id === paper.paper_id),
    }))
    .filter((group) => group.claims.length > 0)

  const width = 1180
  const height = 720
  const centerX = width / 2
  const centerY = height / 2
  const paperRadius = paperGroups.length > 1 ? 250 : 0
  const claimPositions = new Map<string, { x: number; y: number }>()

  const paperLayouts = paperGroups.map((group, paperIndex) => {
    const angle = paperGroups.length > 1
      ? (paperIndex / paperGroups.length) * Math.PI * 2 - Math.PI / 2
      : 0
    const x = group.paper.region_hint?.x ?? centerX + Math.cos(angle) * paperRadius
    const y = group.paper.region_hint?.y ?? centerY + Math.sin(angle) * paperRadius
    const radius = group.paper.region_hint?.radius ?? Math.max(112, 70 + group.claims.length * 18)

    group.claims.forEach((claim, claimIndex) => {
      const claimAngle = (claimIndex / group.claims.length) * Math.PI * 2 - Math.PI / 2
      const localRadius = group.claims.length === 1 ? 0 : radius * 0.48
      claimPositions.set(claim.claim_id, {
        x: claim.position_hint?.x ?? x + Math.cos(claimAngle) * localRadius,
        y: claim.position_hint?.y ?? y + Math.sin(claimAngle) * localRadius,
      })
    })

    return {
      ...group,
      x,
      y,
      radius,
    }
  })

  const visibleLinks = filteredLinks.filter(
    (link) => claimPositions.has(link.source_id) && claimPositions.has(link.target_id),
  )

  return (
    <section className="topology-card glass-card">
      <div className="topology-scroll">
        <svg
          className="topology-svg"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Claim topology graph"
        >
          <defs>
            <marker
              id="arrow"
              markerWidth="10"
              markerHeight="10"
              refX="8"
              refY="3"
              orient="auto"
              markerUnits="strokeWidth"
            >
              <path d="M0,0 L0,6 L8,3 z" fill="#225b87" />
            </marker>
          </defs>

          {paperLayouts.map(({ paper, x, y, radius, claims }, index) => (
            <g className="paper-hull" key={paper.paper_id}>
              {paper.region_hint?.shape === 'polygon' ? (
                <polygon
                  points={getPolygonPoints(x, y, radius, Math.max(6, claims.length + 3))}
                  className={`paper-area ${paper.domain.toLowerCase()}`}
                />
              ) : (
                <ellipse
                  className={`paper-area ${paper.domain.toLowerCase()}`}
                  cx={x}
                  cy={y}
                  rx={radius * 1.25}
                  ry={radius}
                  transform={`rotate(${index % 2 === 0 ? -10 : 10} ${x} ${y})`}
                />
              )}
              <text className="paper-area-label" x={x} y={y - radius - 18} textAnchor="middle">
                {paper.nick} · {paper.year}
              </text>
            </g>
          ))}

          {visibleLinks.map((link) => {
            const source = claimPositions.get(link.source_id)
            const target = claimPositions.get(link.target_id)
            if (!source || !target) return null
            const midX = (source.x + target.x) / 2
            const midY = (source.y + target.y) / 2
            const sourceClaim = claimMap.get(link.source_id)
            const targetClaim = claimMap.get(link.target_id)
            const isCrossPaper = sourceClaim && targetClaim && sourceClaim.paper_id !== targetClaim.paper_id

            return (
              <g className={isCrossPaper ? 'topology-edge cross-paper' : 'topology-edge'} key={link.link_id}>
                <line
                  x1={source.x}
                  y1={source.y}
                  x2={target.x}
                  y2={target.y}
                  stroke={getRelationColor(link.relation)}
                  markerEnd={link.direction === 'undirected' ? undefined : 'url(#arrow)'}
                />
                <text x={midX} y={midY - 8} textAnchor="middle">
                  {link.relation}
                </text>
              </g>
            )
          })}

          {filteredClaims.map((claim) => {
            const position = claimPositions.get(claim.claim_id)
            if (!position) return null
            const paper = paperMap.get(claim.paper_id)
            const isSelected = selectedClaimId === claim.claim_id

            return (
              <g
                className={isSelected ? 'topology-node selected' : 'topology-node'}
                key={claim.claim_id}
                role="button"
                tabIndex={0}
                onClick={() => selectClaim(claim.claim_id)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    selectClaim(claim.claim_id)
                  }
                }}
                aria-label={`Select claim ${claim.claim_id}`}
              >
                <title>{claim.normalized_statement}</title>
                <circle cx={position.x} cy={position.y} r={isSelected ? 28 : 23} />
                <text x={position.x} y={position.y - 34} textAnchor="middle">
                  {paper?.nick ?? claim.paper_id}
                </text>
                <text x={position.x} y={position.y + 5} textAnchor="middle">
                  {claim.claim_type.slice(0, 12)}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="topology-legend">
        <span>Node = claim</span>
        <span>Translucent region = paper</span>
        <span>Bold edge = cross-paper relation</span>
      </div>
    </section>
  )
}

function getPolygonPoints(x: number, y: number, radius: number, sides: number) {
  return Array.from({ length: sides }, (_, index) => {
    const angle = (index / sides) * Math.PI * 2 - Math.PI / 2
    return `${x + Math.cos(angle) * radius * 1.2},${y + Math.sin(angle) * radius}`
  }).join(' ')
}

function getRelationColor(relation: string) {
  if (relation.includes('contradict')) return '#9b3d34'
  if (relation.includes('support')) return '#1f6f5b'
  if (relation.includes('synth')) return '#8a5a2b'
  if (relation.includes('analog')) return '#225b87'
  if (relation.includes('qualif')) return '#6b6f2a'
  return '#4d6470'
}

function RelationRow({ data, link }: { data: MapperData; link: ClaimLink }) {
  const claimMap = getClaimMap(data.claims)
  const source = claimMap.get(link.source_id)
  const target = claimMap.get(link.target_id)

  return (
    <div className={`relation-row ${link.relation}`}>
      <span>{link.relation}</span>
      <strong>{source?.normalized_statement ?? link.source_id}</strong>
      <small>{Math.round(link.confidence * 100)}%</small>
      <p>{target?.normalized_statement ?? link.target_id}</p>
    </div>
  )
}

function PapersPage({
  data,
  expandedPapers,
  togglePaper,
  visibleClaimIds,
  selectedClaimId,
  selectClaim,
}: {
  data: MapperData
  expandedPapers: Set<string>
  togglePaper: (paperId: string) => void
  visibleClaimIds: Set<string>
  selectedClaimId: string
  selectClaim: (claimId: string) => void
}) {
  return (
    <section className="list-page">
      {data.papers.map((paper) => {
        const claims = data.claims.filter(
          (claim) => claim.paper_id === paper.paper_id && visibleClaimIds.has(claim.claim_id),
        )
        const isExpanded = expandedPapers.has(paper.paper_id)

        return (
          <article className="glass-card paper-card" key={paper.paper_id}>
            <button className="paper-toggle" onClick={() => togglePaper(paper.paper_id)}>
              <span>{paper.domain}</span>
              <strong>{paper.title}</strong>
              <small>{isExpanded ? 'Collapse' : 'Expand'}</small>
            </button>
            <p>{paper.authors} · {paper.venue} · {paper.year}</p>
            {isExpanded && (
              <div className="claim-list">
                {claims.map((claim) => (
                  <button
                    className={selectedClaimId === claim.claim_id ? 'claim-list-item selected' : 'claim-list-item'}
                    key={claim.claim_id}
                    onClick={() => selectClaim(claim.claim_id)}
                  >
                    <span>{claim.claim_type}</span>
                    {claim.text}
                  </button>
                ))}
                {claims.length === 0 && <p className="empty-note">No visible claims under current filters.</p>}
              </div>
            )}
          </article>
        )
      })}
    </section>
  )
}

function ClustersPage({
  data,
  visibleClaimIds,
  selectedClaimId,
  selectClaim,
}: {
  data: MapperData
  visibleClaimIds: Set<string>
  selectedClaimId: string
  selectClaim: (claimId: string) => void
}) {
  const claimMap = getClaimMap(data.claims)

  return (
    <section className="list-page">
      {data.clusters.map((cluster) => {
        const claims = cluster.member_claims
          .map((claimId) => claimMap.get(claimId))
          .filter((claim): claim is Claim => Boolean(claim && visibleClaimIds.has(claim.claim_id)))

        return (
          <article className="glass-card cluster-card" key={cluster.cluster_id}>
            <h2>{cluster.name}</h2>
            <p>{cluster.summary}</p>
            <div className="tag-row">
              {(cluster.tags ?? []).map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <div className="claim-list">
              {claims.map((claim) => (
                <button
                  className={selectedClaimId === claim.claim_id ? 'claim-list-item selected' : 'claim-list-item'}
                  key={claim.claim_id}
                  onClick={() => selectClaim(claim.claim_id)}
                >
                  <span>{claim.claim_type}</span>
                  {claim.normalized_statement}
                </button>
              ))}
              {claims.length === 0 && <p className="empty-note">No cluster members match current filters.</p>}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function DataDeployPage({
  jsonDraft,
  setJsonDraft,
  dataMessage,
  apiStatus,
  importJson,
  loadCurrentJson,
}: {
  jsonDraft: string
  setJsonDraft: (value: string) => void
  dataMessage: string
  apiStatus: string
  importJson: () => void
  loadCurrentJson: () => void
}) {
  return (
    <section className="data-page">
      <article className="glass-card">
        <h2>Project JSON</h2>
        <p>Paste a schema-compatible project object with papers, claims, evidences, links, and clusters. Template: src/db/input-template.json.</p>
        <textarea
          value={jsonDraft}
          onChange={(event) => setJsonDraft(event.target.value)}
          placeholder='{"papers":[],"claims":[],"evidences":[],"links":[],"clusters":[]}'
        />
        <div className="button-row">
          <button onClick={importJson}>Import JSON</button>
          <button className="secondary" onClick={loadCurrentJson}>Load Current Data</button>
        </div>
        <p className="status-message">{dataMessage}</p>
        <p className="status-message">{apiStatus}</p>
      </article>
      <article className="glass-card deploy-card">
        <h2>Deploy notes</h2>
        <p>Run the SQLite API with npm run server, then run the Vite frontend with npm run dev. JSON imports are written to data/claims-linker.sqlite.</p>
        <p>Next upgrades: JSON upload/download, schema validation, and a Claim Topology graph renderer.</p>
      </article>
    </section>
  )
}

function DetailPanel({
  claim,
  paper,
  evidences,
  links,
  claimMap,
  closeDetail,
}: {
  claim: Claim
  paper: MapperData['papers'][number] | undefined
  evidences: MapperData['evidences']
  links: MapperData['links']
  claimMap: Map<string, Claim>
  closeDetail: () => void
}) {
  return (
    <div className="detail-overlay" role="presentation" onClick={closeDetail}>
      <aside
        className="detail-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Claim detail"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="detail-panel-header">
          <p>Detail Panel</p>
          <button onClick={closeDetail} aria-label="Close detail panel">Close</button>
        </div>
        <h2>{claim.normalized_statement}</h2>
        <section>
          <span>Claim text</span>
          <p>{claim.text}</p>
        </section>
        <section>
          <span>Type / level</span>
          <p>{claim.claim_type} · {claim.abstraction_level ?? 'not specified'}</p>
        </section>
        <section>
          <span>Paper</span>
          <p>{paper ? `${paper.nick} · ${paper.title} · ${paper.venue} ${paper.year}` : claim.paper_id}</p>
        </section>
        <section>
          <span>Topic tags</span>
          <div className="tag-row">
            {claim.topic_tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </section>
        <section>
          <span>memory_schema</span>
          <p>{claim.memory_schema ?? 'Not provided'}</p>
        </section>
        <section>
          <span>cognitive_schema</span>
          <p>{claim.cognitive_schema ?? 'Not provided'}</p>
        </section>
        <section>
          <span>Evidence</span>
          {evidences.map((evidence) => (
            <p className="detail-chip" key={evidence.evidence_id}>
              {evidence.evidence_type}: {evidence.text}
            </p>
          ))}
          {evidences.length === 0 && <p>No evidence linked.</p>}
        </section>
        <section>
          <span>Related links</span>
          {links.map((link) => {
            const otherId = link.source_id === claim.claim_id ? link.target_id : link.source_id
            return (
              <p className="detail-chip" key={link.link_id}>
                {link.relation}: {claimMap.get(otherId)?.normalized_statement ?? otherId}
                {link.rationale ? ` (${link.rationale})` : ''}
              </p>
            )
          })}
          {links.length === 0 && <p>No related links.</p>}
        </section>
      </aside>
    </div>
  )
}

export default App
