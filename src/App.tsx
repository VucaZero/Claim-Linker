import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Background,
  Controls,
  MarkerType,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { sampleData } from './data/sampleData'
import {
  applyFilters,
  fieldLabels,
  fieldOptions,
  getAreaMap,
  getClaimMap,
  getEvidenceByClaim,
  getPaperAreaId,
  getPaperMap,
  normalizeMapperData,
  parseMapperData,
  validateMapperDataFields,
} from './lib/mapper'
import type { Area, Claim, FieldView, Filters, Link, MapperData } from './types/schema'
import './App.css'

type PageId =
  | 'overview'
  | 'map'
  | 'claimList'
  | 'relations'
  | 'papers'
  | 'clusters'
  | 'database'
  | 'data'
  | 'meta'
  | 'schema'
  | 'settings'
type MapViewMode = 'topology' | 'columns'
type DensityMode = 'full' | 'compact' | 'focus'
type ClaimLink = MapperData['links'][number]

const pages: Array<{ id: PageId; label: string }> = [
  { id: 'overview', label: 'Overview' },
  { id: 'map', label: 'Graph' },
  { id: 'claimList', label: 'Claim List' },
  { id: 'relations', label: 'Relations' },
  { id: 'papers', label: 'Article List' },
  { id: 'clusters', label: 'Clusters' },
  { id: 'database', label: 'Data Base' },
  { id: 'data', label: 'Data Import' },
  { id: 'meta', label: 'Meta OP' },
  { id: 'schema', label: 'JSON Format' },
  { id: 'settings', label: 'Settings' },
]

const initialFilters: Filters = {
  query: '',
  domain: 'ALL',
  showEvidenceLinks: true,
  crossPaperOnly: false,
  fieldView: 'default',
}

const recentStateKey = 'claims-linker:recent-state'

type RecentState = {
  activePage?: PageId
  filters?: Filters
  selectedClaimId?: string
}

function readRecentState(): RecentState {
  try {
    const raw = localStorage.getItem(recentStateKey)
    if (!raw) return {}
    return JSON.parse(raw) as RecentState
  } catch {
    return {}
  }
}

function App() {
  const recentState = readRecentState()
  const [activePage, setActivePage] = useState<PageId>(recentState.activePage ?? 'map')
  const [data, setData] = useState<MapperData>(sampleData)
  const [filters, setFilters] = useState<Filters>(recentState.filters ?? initialFilters)
  const [selectedClaimId, setSelectedClaimId] = useState(recentState.selectedClaimId ?? 'claim_ev_map')
  const [selectedLinkId, setSelectedLinkId] = useState('')
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [editingClaimId, setEditingClaimId] = useState('')
  const [editingClusterId, setEditingClusterId] = useState('')
  const [jsonDraft, setJsonDraft] = useState('')
  const [validationIssues, setValidationIssues] = useState<ReturnType<typeof validateMapperDataFields>>([])
  const [dataMessage, setDataMessage] = useState('Ready to import project JSON.')
  const [apiStatus, setApiStatus] = useState('Using bundled sample data until the SQLite API responds.')
  const [expandedPapers, setExpandedPapers] = useState<Set<string>>(
    () => new Set(sampleData.papers.map((paper) => paper.paper_id)),
  )

  const paperMap = useMemo(() => getPaperMap(data.papers), [data.papers])
  const claimMap = useMemo(() => getClaimMap(data.claims), [data.claims])
  const areaMap = useMemo(() => getAreaMap(data.areas), [data.areas])
  const evidenceByClaim = useMemo(
    () => getEvidenceByClaim(data.evidences),
    [data.evidences],
  )
  const filtered = useMemo(() => applyFilters(data, filters), [data, filters])
  const selectedClaim = claimMap.get(selectedClaimId)
  const selectedLink = data.links.find((link) => link.link_id === selectedLinkId)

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
        const nextData = normalizeMapperData(await response.json() as MapperData)
        if (ignore || nextData.claims.length === 0) {
          if (!ignore) setApiStatus('SQLite API is available. Database is empty; showing bundled sample data.')
          return
        }
        applyProjectData(nextData)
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

  useEffect(() => {
    localStorage.setItem(recentStateKey, JSON.stringify({
      activePage,
      filters,
      selectedClaimId,
    }))
  }, [activePage, filters, selectedClaimId])

  function updateFilter<Key extends keyof Filters>(key: Key, value: Filters[Key]) {
    setFilters((current) => ({ ...current, [key]: value }))
  }

  function selectClaim(claimId: string) {
    setSelectedClaimId(claimId)
    setIsDetailOpen(true)
  }

  function selectLink(linkId: string) {
    setSelectedLinkId(linkId)
  }

  function applyProjectData(nextData: MapperData, message?: string) {
    const normalizedData = normalizeMapperData(nextData)
    setData(normalizedData)
    setSelectedClaimId(normalizedData.claims[0]?.claim_id ?? '')
    setSelectedLinkId('')
    setExpandedPapers(new Set(normalizedData.papers.map((paper) => paper.paper_id)))
    if (message) setDataMessage(message)
  }

  async function saveProjectData(nextData: MapperData, message: string) {
    const response = await fetch('/api/import-json', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ data: normalizeMapperData(nextData) }),
    })
    const payload = await response.json()
    if (!response.ok) {
      throw new Error(payload?.error ?? `API returned ${response.status}`)
    }
    applyProjectData(payload.data as MapperData, message)
    setApiStatus('SQLite API connected. Data loaded from database.')
  }

  async function importJson() {
    try {
      const parsedData = parseMapperData(jsonDraft)
      const issues = validateMapperDataFields(parsedData)
      setValidationIssues(issues)
      if (issues.length > 0) {
        throw new Error(`${issues.length} schema issue(s) found. Fix field-level errors before import.`)
      }
      await saveProjectData(parsedData, 'JSON imported into SQLite.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown JSON error'
      setDataMessage(`Import failed: ${message}`)
    }
  }

  async function clearProjectData() {
    const confirmed = window.confirm('Clear all imported papers, claims, evidences, links, and clusters from SQLite?')
    if (!confirmed) return

    try {
      const response = await fetch('/api/clear-data', { method: 'POST' })
      const payload = await response.json()
      if (!response.ok) {
        throw new Error(payload?.error ?? `API returned ${response.status}`)
      }

      applyProjectData(payload.data as MapperData, payload.message ?? 'All project data cleared.')
      setJsonDraft('')
      setIsDetailOpen(false)
      setSelectedLinkId('')
      setApiStatus('SQLite API connected. Database is empty.')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown clear error'
      setDataMessage(`Clear failed: ${message}`)
    }
  }

  function uploadJsonFile(file: File | undefined) {
    if (!file) return

    const reader = new FileReader()
    reader.onload = () => {
      setJsonDraft(String(reader.result ?? ''))
      setDataMessage(`Loaded ${file.name}. Review it, then import JSON.`)
    }
    reader.onerror = () => {
      setDataMessage(`Upload failed: could not read ${file.name}.`)
    }
    reader.readAsText(file)
  }

  function loadCurrentJson() {
    setJsonDraft(JSON.stringify(data, null, 2))
    setDataMessage('Current project data loaded into the JSON editor.')
  }

  function validateJsonDraft() {
    try {
      const parsedData = parseMapperData(jsonDraft)
      const issues = validateMapperDataFields(parsedData)
      setValidationIssues(issues)
      setDataMessage(issues.length === 0 ? 'Schema validation passed.' : `Schema validation found ${issues.length} issue(s).`)
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown JSON error'
      setValidationIssues([{ path: 'json', message }])
      setDataMessage(`Validation failed: ${message}`)
    }
  }

  function downloadCurrentJson() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `claims-linker-${new Date().toISOString().slice(0, 10)}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    setDataMessage('Current project JSON downloaded.')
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
        <GlobalFilters filters={filters} updateFilter={updateFilter} variant="sidebar" />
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
            filteredClaims={filtered.claims}
            filteredLinks={filtered.links}
            selectedClaimId={selectedClaimId}
            selectClaim={selectClaim}
            selectedLinkId={selectedLinkId}
            selectLink={selectLink}
          />
        )}
        {activePage === 'claimList' && (
          <ClaimListPage
            data={data}
            filteredClaims={filtered.claims}
            filteredLinks={filtered.links}
            selectedClaimId={selectedClaimId}
            selectClaim={selectClaim}
          />
        )}
        {activePage === 'relations' && (
          <RelationsPage
            data={data}
            filters={filters}
            filteredClaims={filtered.claims}
            filteredLinks={filtered.links}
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
            editCluster={setEditingClusterId}
          />
        )}
        {activePage === 'database' && (
          <DatabasePage
            data={data}
            saveProjectData={saveProjectData}
            clearProjectData={clearProjectData}
          />
        )}
        {activePage === 'data' && (
          <DataDeployPage
            jsonDraft={jsonDraft}
            setJsonDraft={setJsonDraft}
            dataMessage={dataMessage}
            apiStatus={apiStatus}
            validationIssues={validationIssues}
            importJson={importJson}
            loadCurrentJson={loadCurrentJson}
            uploadJsonFile={uploadJsonFile}
            clearProjectData={clearProjectData}
            validateJsonDraft={validateJsonDraft}
            downloadCurrentJson={downloadCurrentJson}
          />
        )}
        {activePage === 'meta' && (
          <MetaOpPage data={data} saveProjectData={saveProjectData} />
        )}
        {activePage === 'schema' && <SchemaPage />}
        {activePage === 'settings' && (
          <SettingsPage filters={filters} updateFilter={updateFilter} />
        )}
      </main>

      {isDetailOpen && selectedClaim && (
        <DetailPanel
          claim={selectedClaim}
          paper={paperMap.get(selectedClaim.paper_id)}
          area={areaMap.get(getPaperAreaId(paperMap.get(selectedClaim.paper_id) ?? { domain: 'EV' } as MapperData['papers'][number]))}
          evidences={evidenceByClaim[selectedClaim.claim_id] ?? []}
          links={data.links.filter(
            (link) =>
              link.source_id === selectedClaimId || link.target_id === selectedClaimId,
          )}
          claimMap={claimMap}
          closeDetail={() => setIsDetailOpen(false)}
          editClaim={() => setEditingClaimId(selectedClaim.claim_id)}
        />
      )}
      {selectedLink && (
        <LinkPanel
          link={selectedLink}
          claimMap={claimMap}
          closeDetail={() => setSelectedLinkId('')}
        />
      )}
      {editingClaimId && (
        <ClaimEditDrawer
          claim={claimMap.get(editingClaimId)}
          saveClaim={(claim) => {
            void saveProjectData({
              ...data,
              claims: data.claims.map((item) => item.claim_id === claim.claim_id ? claim : item),
            }, 'Claim updated.')
            setEditingClaimId('')
          }}
          closeDrawer={() => setEditingClaimId('')}
        />
      )}
      {editingClusterId && (
        <ClusterEditDrawer
          cluster={data.clusters.find((cluster) => cluster.cluster_id === editingClusterId)}
          saveCluster={(cluster) => {
            void saveProjectData({
              ...data,
              clusters: data.clusters.map((item) => item.cluster_id === cluster.cluster_id ? cluster : item),
            }, 'Cluster updated.')
            setEditingClusterId('')
          }}
          closeDrawer={() => setEditingClusterId('')}
        />
      )}
    </div>
  )
}

function GlobalFilters({
  filters,
  updateFilter,
  variant = 'panel',
}: {
  filters: Filters
  updateFilter: <Key extends keyof Filters>(key: Key, value: Filters[Key]) => void
  variant?: 'panel' | 'sidebar'
}) {
  return (
    <section className={`filter-panel ${variant}`} aria-label="Global filters">
      <h2>{variant === 'sidebar' ? 'Variable View' : 'Global Filters'}</h2>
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
  filteredClaims,
  filteredLinks,
  selectedClaimId,
  selectedLinkId,
  selectClaim,
  selectLink,
}: {
  data: MapperData
  filteredClaims: Claim[]
  filteredLinks: MapperData['links']
  selectedClaimId: string
  selectedLinkId: string
  selectClaim: (claimId: string) => void
  selectLink: (linkId: string) => void
}) {
  const linkedClaimIds = new Set<string>([selectedClaimId])
  filteredLinks.forEach((link) => {
    if (link.source_id === selectedClaimId) linkedClaimIds.add(link.target_id)
    if (link.target_id === selectedClaimId) linkedClaimIds.add(link.source_id)
  })
  const claimsByPaper = data.papers.map((paper) => ({
    paper,
    claims: filteredClaims.filter((claim) => claim.paper_id === paper.paper_id),
  }))
  const [mapViewMode, setMapViewMode] = useState<MapViewMode>('topology')
  const [densityMode, setDensityMode] = useState<DensityMode>('compact')
  const [linkedOnly, setLinkedOnly] = useState(false)
  const topologyClaims = linkedOnly
    ? filteredClaims.filter((claim) => linkedClaimIds.has(claim.claim_id))
    : filteredClaims
  const topologyLinks = linkedOnly
    ? filteredLinks.filter((link) => linkedClaimIds.has(link.source_id) && linkedClaimIds.has(link.target_id))
    : filteredLinks

  return (
    <section className="map-page">
      <div className="map-toolbar">
        <div>
          <h2>Connection Map</h2>
          <p>{mapViewMode === 'topology' ? 'Zoom, drag, and field-filter the graph without leaving this page.' : 'Paper columns show claim provenance by source.'}</p>
        </div>
        <div className="map-toolbar-controls">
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
          <div className="segmented-control" aria-label="Graph density mode">
            <button
              className={densityMode === 'compact' ? 'active' : ''}
              onClick={() => setDensityMode('compact')}
            >
              Compact
            </button>
            <button
              className={densityMode === 'full' ? 'active' : ''}
              onClick={() => setDensityMode('full')}
            >
              Labels
            </button>
            <button
              className={densityMode === 'focus' ? 'active' : ''}
              onClick={() => setDensityMode('focus')}
            >
              Focus
            </button>
          </div>
          <button
            className={linkedOnly ? 'toggle on' : 'toggle'}
            onClick={() => setLinkedOnly((current) => !current)}
          >
            Linked claim subgraph {linkedOnly ? 'on' : 'off'}
          </button>
        </div>
      </div>

      {mapViewMode === 'topology' ? (
        <ClaimTopology
          data={data}
          filteredClaims={topologyClaims}
          filteredLinks={topologyLinks}
          selectedClaimId={selectedClaimId}
          selectedLinkId={selectedLinkId}
          selectClaim={selectClaim}
          selectLink={selectLink}
          densityMode={densityMode}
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
    </section>
  )
}

function ClaimTopology({
  data,
  filteredClaims,
  filteredLinks,
  selectedClaimId,
  selectedLinkId,
  selectClaim,
  selectLink,
  densityMode,
}: {
  data: MapperData
  filteredClaims: Claim[]
  filteredLinks: ClaimLink[]
  selectedClaimId: string
  selectedLinkId: string
  selectClaim: (claimId: string) => void
  selectLink: (linkId: string) => void
  densityMode: DensityMode
}) {
  const [nodePositionOverrides, setNodePositionOverrides] = useState<Record<string, { x: number; y: number }>>({})
  const paperMap = getPaperMap(data.papers)
  const areaMap = getAreaMap(data.areas)
  const paperGroups = data.papers
    .map((paper) => ({
      paper,
      claims: filteredClaims.filter((claim) => claim.paper_id === paper.paper_id),
    }))
    .filter((group) => group.claims.length > 0)

  const areaIds = Array.from(new Set(paperGroups.map((group) => getPaperAreaId(group.paper))))
  const areaCount = Math.max(areaIds.length, 1)
  const areaColumnCount = Math.ceil(Math.sqrt(areaCount))
  const cellWidth = 360
  const cellHeight = 300
  const areaWidth = 920
  const areaHeight = 720
  const claimPositions = new Map<string, { x: number; y: number }>()
  const neighborIds = new Set<string>([selectedClaimId])

  filteredLinks.forEach((link) => {
    if (link.source_id === selectedClaimId) neighborIds.add(link.target_id)
    if (link.target_id === selectedClaimId) neighborIds.add(link.source_id)
  })

  const areaOffsets = new Map(areaIds.map((areaId, index) => {
    const column = index % areaColumnCount
    const row = Math.floor(index / areaColumnCount)
    return [areaId, {
      x: 110 + column * areaWidth,
      y: 110 + row * areaHeight,
    }]
  }))
  const areaPaperIndexes = new Map<string, number>()

  const paperLayouts = paperGroups.map((group) => {
    const areaId = getPaperAreaId(group.paper)
    const areaOffset = areaOffsets.get(areaId) ?? { x: 110, y: 110 }
    const areaPaperIndex = areaPaperIndexes.get(areaId) ?? 0
    areaPaperIndexes.set(areaId, areaPaperIndex + 1)
    const papersInArea = paperGroups.filter((item) => getPaperAreaId(item.paper) === areaId).length
    const areaColumns = Math.max(1, Math.ceil(Math.sqrt(papersInArea)))
    const column = areaPaperIndex % areaColumns
    const row = Math.floor(areaPaperIndex / areaColumns)
    const x = group.paper.region_hint?.x ?? areaOffset.x + column * cellWidth + cellWidth / 2
    const y = group.paper.region_hint?.y ?? areaOffset.y + row * cellHeight + cellHeight / 2
    const radius = group.paper.region_hint?.radius ?? Math.max(112, 70 + group.claims.length * 18)

    group.claims.forEach((claim, claimIndex) => {
      const ring = Math.floor(claimIndex / 10)
      const claimsInRing = Math.min(10, group.claims.length - ring * 10)
      const claimAngle = ((claimIndex % 10) / Math.max(claimsInRing, 1)) * Math.PI * 2 - Math.PI / 2
      const localRadius = group.claims.length === 1 ? 0 : Math.min(radius * 0.64, 44 + ring * 26)
      claimPositions.set(claim.claim_id, {
        x: claim.position_hint?.x ?? x + Math.cos(claimAngle) * localRadius,
        y: claim.position_hint?.y ?? y + Math.sin(claimAngle) * localRadius,
      })
    })

    return {
      ...group,
      x,
      y,
      area: areaMap.get(areaId),
      radius: Math.max(radius, 120),
    }
  })

  const visibleLinks = filteredLinks.filter(
    (link) => claimPositions.has(link.source_id) && claimPositions.has(link.target_id),
  )
  const visibleNodeCount = densityMode === 'focus' && selectedClaimId
    ? filteredClaims.filter((claim) => neighborIds.has(claim.claim_id)).length
    : filteredClaims.length

  const nodes: Node[] = [
      ...paperLayouts.map(({ paper, x, y, area, radius }) => ({
        id: `paper:${paper.paper_id}`,
        type: 'default',
        position: { x: x - radius * 1.18, y: y - radius * 0.86 },
        data: { label: `${paper.nick} · ${area?.name ?? paper.domain}` },
        draggable: false,
        selectable: false,
        style: {
          width: radius * 2.36,
          height: radius * 1.72,
          borderRadius: '50%',
          border: `1.5px solid ${area?.color ?? '#9fb5bd'}`,
          background: area?.color ? `${area.color}33` : 'rgba(34, 91, 135, 0.12)',
          color: '#111a20',
          fontWeight: 700,
          opacity: 0.72,
          zIndex: 0,
        },
      })),
      ...filteredClaims.map((claim) => {
        const position = claimPositions.get(claim.claim_id) ?? { x: 0, y: 0 }
        const paper = paperMap.get(claim.paper_id)
        const area = paper ? areaMap.get(getPaperAreaId(paper)) : undefined
        const isSelected = selectedClaimId === claim.claim_id
        const isDimmed = densityMode === 'focus' && !neighborIds.has(claim.claim_id)
        return {
          id: claim.claim_id,
          position: nodePositionOverrides[claim.claim_id] ?? { x: position.x - 82, y: position.y - 24 },
          data: {
            label: densityMode === 'compact'
              ? claim.claim_type.slice(0, 12)
              : `${paper?.nick ?? claim.paper_id}: ${claim.claim_type}`,
          },
          style: {
            width: 164,
            border: `2px solid ${darkenColor(area?.color ?? '#225b87')}`,
            borderRadius: 999,
            background: isSelected ? '#1f6f5b' : area?.color ?? '#fff',
            color: isSelected ? '#fff' : '#111a20',
            opacity: isDimmed ? 0.18 : 1,
            fontSize: 12,
            fontWeight: 700,
            zIndex: 3,
          },
        }
      }),
    ]
  const edges: Edge[] = visibleLinks.map((link) => {
      const isSelected = selectedLinkId === link.link_id
      const isDimmed = densityMode === 'focus' && !neighborIds.has(link.source_id) && !neighborIds.has(link.target_id)
      return {
        id: link.link_id,
        source: link.source_id,
        target: link.target_id,
        label: link.relation,
        markerEnd: link.direction === 'undirected' ? undefined : { type: MarkerType.ArrowClosed },
        style: {
          stroke: getRelationColor(link.relation),
          strokeWidth: isSelected ? 4.5 : 2.4,
          opacity: isDimmed ? 0.15 : 0.86,
        },
        labelStyle: {
          fill: '#111a20',
          fontSize: 12,
          fontWeight: 700,
        },
      }
    })

  return (
    <section className="topology-card glass-card">
      <div className="topology-controls">
        <div>
          <strong>{visibleNodeCount}</strong>
          <span>visible nodes</span>
        </div>
        <span>React Flow renderer: drag claim nodes, zoom, pan, and use edge labels.</span>
      </div>
      <div className="topology-viewport">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodeDrag={(_, node) => {
            if (!node.id.startsWith('paper:')) {
              setNodePositionOverrides((current) => ({ ...current, [node.id]: node.position }))
            }
          }}
          onNodeClick={(_, node) => {
            if (!node.id.startsWith('paper:')) selectClaim(node.id)
          }}
          onEdgeClick={(_, edge) => selectLink(edge.id)}
          fitView
          minZoom={0.08}
          maxZoom={2.4}
        >
          <Background />
          <Controls />
          <MiniMap pannable zoomable />
        </ReactFlow>
      </div>
      <div className="topology-legend">
        <span>Node = claim</span>
        <span>Translucent region = paper</span>
        <span>Bold edge = cross-paper relation</span>
        <span>Drag blank canvas to pan, wheel to zoom</span>
      </div>
    </section>
  )
}

function getRelationColor(relation: string) {
  if (relation.includes('contradict')) return '#9b3d34'
  if (relation.includes('support')) return '#1f6f5b'
  if (relation.includes('synth')) return '#8a5a2b'
  if (relation.includes('analog')) return '#225b87'
  if (relation.includes('qualif')) return '#6b6f2a'
  return '#4d6470'
}

function darkenColor(color: string) {
  if (!color.startsWith('#') || color.length !== 7) return color
  const channels = [1, 3, 5].map((start) => Math.max(0, Math.round(Number.parseInt(color.slice(start, start + 2), 16) * 0.72)))
  return `#${channels.map((channel) => channel.toString(16).padStart(2, '0')).join('')}`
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

function RelationsPage({
  data,
  filters,
  filteredClaims,
  filteredLinks,
}: {
  data: MapperData
  filters: Filters
  filteredClaims: Claim[]
  filteredLinks: MapperData['links']
}) {
  const evidenceByClaim = getEvidenceByClaim(data.evidences)

  return (
    <section className="list-page relations-page">
      <article className="glass-card">
        <h2>Visible relations</h2>
        <p>
          {filteredLinks.length} claim links and {filteredClaims.length} claims match the active
          field, domain, search, and cross-paper filters.
        </p>
        <div className="relation-list">
          {filteredLinks.map((link) => (
            <RelationRow data={data} link={link} key={link.link_id} />
          ))}
          {filteredLinks.length === 0 && <p className="empty-note">No claim links match this view.</p>}
        </div>
      </article>
      <article className="glass-card">
        <h2>Evidence edges</h2>
        {filters.showEvidenceLinks ? (
          <div className="relation-list">
            {filteredClaims.flatMap((claim) =>
              (evidenceByClaim[claim.claim_id] ?? []).map((evidence) => (
                <div className="evidence-edge" key={evidence.evidence_id}>
                  <span>evidence</span>
                  <strong>{claim.claim_id}</strong>
                  <p>{evidence.text}</p>
                </div>
              )),
            )}
          </div>
        ) : (
          <p className="empty-note">Claim to evidence edges are hidden by the global filter.</p>
        )}
      </article>
    </section>
  )
}

function ClaimListPage({
  data,
  filteredClaims,
  filteredLinks,
  selectedClaimId,
  selectClaim,
}: {
  data: MapperData
  filteredClaims: Claim[]
  filteredLinks: MapperData['links']
  selectedClaimId: string
  selectClaim: (claimId: string) => void
}) {
  const paperMap = getPaperMap(data.papers)
  const linkedClaimIds = new Set(filteredLinks.flatMap((link) => [link.source_id, link.target_id]))
  const claims = filteredClaims.filter((claim) => linkedClaimIds.has(claim.claim_id))

  return (
    <section className="list-page">
      <article className="glass-card">
        <h2>Claim List</h2>
        <p>{claims.length} linked claims match the active filters.</p>
        <div className="claim-list">
          {claims.map((claim) => {
            const paper = paperMap.get(claim.paper_id)
            const linkCount = filteredLinks.filter(
              (link) => link.source_id === claim.claim_id || link.target_id === claim.claim_id,
            ).length

            return (
              <button
                className={selectedClaimId === claim.claim_id ? 'claim-list-item selected' : 'claim-list-item'}
                key={claim.claim_id}
                onClick={() => selectClaim(claim.claim_id)}
              >
                <span>{claim.claim_type}</span>
                <strong>{claim.normalized_statement}</strong>
                <small>{paper?.nick ?? claim.paper_id} · {linkCount} linked relations</small>
              </button>
            )
          })}
          {claims.length === 0 && <p className="empty-note">No linked claims match current filters.</p>}
        </div>
      </article>
    </section>
  )
}

function DatabasePage({
  data,
  saveProjectData,
  clearProjectData,
}: {
  data: MapperData
  saveProjectData: (nextData: MapperData, message: string) => Promise<void>
  clearProjectData: () => void
}) {
  function deletePaper(paperId: string) {
    const confirmed = window.confirm('Delete this article and all dependent claims, evidences, links, and cluster members?')
    if (!confirmed) return
    const claimIds = new Set(data.claims.filter((claim) => claim.paper_id === paperId).map((claim) => claim.claim_id))
    void saveProjectData({
      ...data,
      papers: data.papers.filter((paper) => paper.paper_id !== paperId),
      claims: data.claims.filter((claim) => !claimIds.has(claim.claim_id)),
      evidences: data.evidences.filter((evidence) => !claimIds.has(evidence.claim_id)),
      links: data.links.filter((link) => !claimIds.has(link.source_id) && !claimIds.has(link.target_id)),
      clusters: data.clusters.map((cluster) => ({
        ...cluster,
        member_claims: cluster.member_claims.filter((claimId) => !claimIds.has(claimId)),
      })),
    }, 'Article deleted from SQLite.')
  }

  function deleteClaim(claimId: string) {
    const confirmed = window.confirm('Delete this claim and its evidences, links, and cluster memberships?')
    if (!confirmed) return
    void saveProjectData({
      ...data,
      claims: data.claims.filter((claim) => claim.claim_id !== claimId),
      evidences: data.evidences.filter((evidence) => evidence.claim_id !== claimId),
      links: data.links.filter((link) => link.source_id !== claimId && link.target_id !== claimId),
      clusters: data.clusters.map((cluster) => ({
        ...cluster,
        member_claims: cluster.member_claims.filter((memberId) => memberId !== claimId),
      })),
    }, 'Claim deleted from SQLite.')
  }

  return (
    <section className="data-page">
      <article className="glass-card">
        <h2>Data Base</h2>
        <div className="stats-grid">
          <Metric label="Areas" value={data.areas.length} />
          <Metric label="Articles" value={data.papers.length} />
          <Metric label="Claims" value={data.claims.length} />
          <Metric label="Links" value={data.links.length} />
        </div>
        <div className="button-row">
          <button className="danger" onClick={clearProjectData}>Clear Database</button>
        </div>
      </article>
      <article className="glass-card">
        <h2>Articles</h2>
        <div className="relation-list">
          {data.papers.map((paper) => (
            <div className="database-row" key={paper.paper_id}>
              <strong>{paper.title}</strong>
              <span>{paper.nick} · {paper.domain} · {paper.year}</span>
              <button className="danger" onClick={() => deletePaper(paper.paper_id)}>Delete article</button>
            </div>
          ))}
        </div>
      </article>
      <article className="glass-card">
        <h2>Claims</h2>
        <div className="relation-list">
          {data.claims.map((claim) => (
            <div className="database-row" key={claim.claim_id}>
              <strong>{claim.normalized_statement}</strong>
              <span>{claim.claim_type} · {claim.paper_id}</span>
              <button className="danger" onClick={() => deleteClaim(claim.claim_id)}>Delete claim</button>
            </div>
          ))}
        </div>
      </article>
    </section>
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
  const evidenceByClaim = getEvidenceByClaim(data.evidences)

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
                    <strong>{claim.normalized_statement}</strong>
                    <small>{claim.representation ?? claim.text}</small>
                    {(evidenceByClaim[claim.claim_id] ?? []).map((evidence) => (
                      <small key={evidence.evidence_id}>Evidence: {evidence.text}</small>
                    ))}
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
  editCluster,
}: {
  data: MapperData
  visibleClaimIds: Set<string>
  selectedClaimId: string
  selectClaim: (claimId: string) => void
  editCluster: (clusterId: string) => void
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
            <div className="button-row">
              <button className="secondary" onClick={() => editCluster(cluster.cluster_id)}>Edit cluster</button>
            </div>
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

function MetaOpPage({
  data,
  saveProjectData,
}: {
  data: MapperData
  saveProjectData: (nextData: MapperData, message: string) => Promise<void>
}) {
  const [areaName, setAreaName] = useState('')
  const [areaDescription, setAreaDescription] = useState('')
  const [areaColor, setAreaColor] = useState('#b7a99a')
  const [paperTitle, setPaperTitle] = useState('')
  const [paperVenue, setPaperVenue] = useState('')
  const [paperAuthors, setPaperAuthors] = useState('')
  const [paperAreaId, setPaperAreaId] = useState(data.areas[0]?.area_id ?? 'area_ev')
  const [claimPaperId, setClaimPaperId] = useState(data.papers[0]?.paper_id ?? '')
  const [claimText, setClaimText] = useState('')
  const [claimType, setClaimType] = useState('finding')
  const [claimTags, setClaimTags] = useState('')
  const [evidenceClaimId, setEvidenceClaimId] = useState(data.claims[0]?.claim_id ?? '')
  const [evidenceText, setEvidenceText] = useState('')
  const [linkSourceId, setLinkSourceId] = useState(data.claims[0]?.claim_id ?? '')
  const [linkTargetId, setLinkTargetId] = useState(data.claims[1]?.claim_id ?? '')
  const [linkRelation, setLinkRelation] = useState('related-to')
  const [linkCommonality, setLinkCommonality] = useState('')
  const [metaMessage, setMetaMessage] = useState('Create one object at a time. Changes are written through the SQLite import API.')

  function makeId(prefix: string, value: string) {
    const slug = value.trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
    return `${prefix}_${slug || Date.now()}`
  }

  async function submitArea(event: FormEvent) {
    event.preventDefault()
    if (!areaName.trim()) return
    const area: Area = {
      area_id: makeId('area', areaName),
      name: areaName.trim(),
      color: areaColor,
      description: areaDescription.trim() || undefined,
    }
    await saveProjectData({
      ...data,
      areas: [...data.areas.filter((item) => item.area_id !== area.area_id), area],
    }, 'Area saved.')
    setAreaName('')
    setAreaDescription('')
    setMetaMessage('Area saved.')
  }

  async function submitPaper(event: FormEvent) {
    event.preventDefault()
    if (!paperTitle.trim()) return
    const area = data.areas.find((item) => item.area_id === paperAreaId)
    const paperId = makeId('paper', paperTitle)
    await saveProjectData({
      ...data,
      papers: [...data.papers, {
        paper_id: paperId,
        nick: paperTitle.trim().slice(0, 18) || paperId,
        title: paperTitle.trim(),
        venue: paperVenue.trim() || 'Unspecified',
        year: new Date().getFullYear(),
        domain: area?.area_id === 'area_rn' ? 'RN' : 'EV',
        area_id: paperAreaId,
        authors: paperAuthors.trim() || undefined,
      }],
    }, 'Article saved.')
    setPaperTitle('')
    setPaperVenue('')
    setPaperAuthors('')
    setMetaMessage('Article saved.')
  }

  async function submitClaim(event: FormEvent) {
    event.preventDefault()
    if (!claimText.trim() || !claimPaperId) return
    await saveProjectData({
      ...data,
      claims: [...data.claims, {
        claim_id: makeId('claim', claimText),
        paper_id: claimPaperId,
        text: claimText.trim(),
        representation: claimText.trim(),
        normalized_statement: claimText.trim(),
        claim_type: claimType.trim() || 'finding',
        topic_tags: claimTags.split(',').map((tag) => tag.trim()).filter(Boolean),
        fields: ['mem_concept'],
      }],
    }, 'Claim saved.')
    setClaimText('')
    setClaimTags('')
    setMetaMessage('Claim saved.')
  }

  async function submitEvidence(event: FormEvent) {
    event.preventDefault()
    if (!evidenceClaimId || !evidenceText.trim()) return
    await saveProjectData({
      ...data,
      evidences: [...data.evidences, {
        evidence_id: `evidence_${Date.now()}`,
        claim_id: evidenceClaimId,
        evidence_type: 'note',
        text: evidenceText.trim(),
        strength: 'medium',
      }],
    }, 'Evidence saved.')
    setEvidenceText('')
    setMetaMessage('Evidence saved.')
  }

  async function submitLink(event: FormEvent) {
    event.preventDefault()
    if (!linkSourceId || !linkTargetId || linkSourceId === linkTargetId) return
    await saveProjectData({
      ...data,
      links: [...data.links, {
        link_id: `link_${Date.now()}`,
        source_id: linkSourceId,
        target_id: linkTargetId,
        relation: linkRelation.trim() || 'related-to',
        confidence: 0.7,
        field: 'mem_concept',
        direction: 'undirected',
        commonality: linkCommonality.trim() || 'User-created relation.',
      }],
    }, 'Link saved.')
    setMetaMessage('Link saved.')
  }

  return (
    <section className="meta-page">
      <article className="glass-card">
        <h2>Meta OP</h2>
        <p>{metaMessage}</p>
      </article>
      <form className="glass-card meta-form" onSubmit={submitArea}>
        <h2>New Area</h2>
        <input value={areaName} onChange={(event) => setAreaName(event.target.value)} placeholder="Area name" />
        <input value={areaDescription} onChange={(event) => setAreaDescription(event.target.value)} placeholder="Area description" />
        <input value={areaColor} onChange={(event) => setAreaColor(event.target.value)} type="color" />
        <button>Save area</button>
      </form>
      <form className="glass-card meta-form" onSubmit={submitPaper}>
        <h2>New Article</h2>
        <input value={paperTitle} onChange={(event) => setPaperTitle(event.target.value)} placeholder="Article title" />
        <input value={paperVenue} onChange={(event) => setPaperVenue(event.target.value)} placeholder="Venue" />
        <input value={paperAuthors} onChange={(event) => setPaperAuthors(event.target.value)} placeholder="Authors" />
        <select value={paperAreaId} onChange={(event) => setPaperAreaId(event.target.value)}>
          {data.areas.map((area) => <option key={area.area_id} value={area.area_id}>{area.name}</option>)}
        </select>
        <button>Save article</button>
      </form>
      <form className="glass-card meta-form" onSubmit={submitClaim}>
        <h2>New Claim</h2>
        <select value={claimPaperId} onChange={(event) => setClaimPaperId(event.target.value)}>
          {data.papers.map((paper) => <option key={paper.paper_id} value={paper.paper_id}>{paper.nick}</option>)}
        </select>
        <input value={claimType} onChange={(event) => setClaimType(event.target.value)} placeholder="Claim type" />
        <input value={claimTags} onChange={(event) => setClaimTags(event.target.value)} placeholder="Comma-separated topic tags" />
        <textarea value={claimText} onChange={(event) => setClaimText(event.target.value)} placeholder="Claim / representation text" />
        <button>Save claim</button>
      </form>
      <form className="glass-card meta-form" onSubmit={submitEvidence}>
        <h2>New Evidence</h2>
        <select value={evidenceClaimId} onChange={(event) => setEvidenceClaimId(event.target.value)}>
          {data.claims.map((claim) => <option key={claim.claim_id} value={claim.claim_id}>{claim.normalized_statement}</option>)}
        </select>
        <textarea value={evidenceText} onChange={(event) => setEvidenceText(event.target.value)} placeholder="Evidence text, quote, or note" />
        <button>Save evidence</button>
      </form>
      <form className="glass-card meta-form" onSubmit={submitLink}>
        <h2>New Link</h2>
        <select value={linkSourceId} onChange={(event) => setLinkSourceId(event.target.value)}>
          {data.claims.map((claim) => <option key={claim.claim_id} value={claim.claim_id}>{claim.normalized_statement}</option>)}
        </select>
        <select value={linkTargetId} onChange={(event) => setLinkTargetId(event.target.value)}>
          {data.claims.map((claim) => <option key={claim.claim_id} value={claim.claim_id}>{claim.normalized_statement}</option>)}
        </select>
        <input value={linkRelation} onChange={(event) => setLinkRelation(event.target.value)} placeholder="Relation" />
        <textarea value={linkCommonality} onChange={(event) => setLinkCommonality(event.target.value)} placeholder="Commonality note" />
        <button>Save link</button>
      </form>
    </section>
  )
}

function DataDeployPage({
  jsonDraft,
  setJsonDraft,
  dataMessage,
  apiStatus,
  validationIssues,
  importJson,
  loadCurrentJson,
  uploadJsonFile,
  clearProjectData,
  validateJsonDraft,
  downloadCurrentJson,
}: {
  jsonDraft: string
  setJsonDraft: (value: string) => void
  dataMessage: string
  apiStatus: string
  validationIssues: ReturnType<typeof validateMapperDataFields>
  importJson: () => void
  loadCurrentJson: () => void
  uploadJsonFile: (file: File | undefined) => void
  clearProjectData: () => void
  validateJsonDraft: () => void
  downloadCurrentJson: () => void
}) {
  return (
    <section className="data-page">
      <article className="glass-card">
        <h2>Project JSON</h2>
        <p>Upload or paste a schema-compatible project object with papers, claims, evidences, links, and clusters.</p>
        <label className="file-upload">
          Upload JSON file
          <input
            accept="application/json,.json"
            type="file"
            onChange={(event) => uploadJsonFile(event.target.files?.[0])}
          />
        </label>
        <textarea
          value={jsonDraft}
          onChange={(event) => setJsonDraft(event.target.value)}
          placeholder='{"areas":[],"papers":[],"claims":[],"evidences":[],"links":[],"clusters":[]}'
        />
        <div className="button-row">
          <button onClick={importJson}>Import JSON</button>
          <button className="secondary" onClick={validateJsonDraft}>Validate Schema</button>
          <button className="secondary" onClick={loadCurrentJson}>Load Current Data</button>
          <button className="secondary" onClick={downloadCurrentJson}>Download JSON</button>
          <button className="danger" onClick={clearProjectData}>Clear All Data</button>
        </div>
        {validationIssues.length > 0 && (
          <div className="validation-list">
            {validationIssues.map((issue) => (
              <p key={`${issue.path}-${issue.message}`}>
                <strong>{issue.path}</strong>: {issue.message}
              </p>
            ))}
          </div>
        )}
        <p className="status-message">{dataMessage}</p>
        <p className="status-message">{apiStatus}</p>
      </article>
      <article className="glass-card deploy-card">
        <h2>Deploy notes</h2>
        <p>Run the SQLite API with npm run server, then run the Vite frontend with npm run dev. JSON imports are written to data/claims-linker.sqlite.</p>
        <p>Open JSON Format for the required input structure and template location.</p>
      </article>
    </section>
  )
}

function SchemaPage() {
  return (
    <section className="schema-page">
      <article className="glass-card">
        <p>Input format</p>
        <h2>Project JSON schema</h2>
        <p>
          Imports must be one object with five top-level arrays. Link endpoints must
          reference existing claim IDs, and cluster members must reference existing claim IDs.
        </p>
        <pre className="schema-block">{`{
  "areas": [
    {
      "area_id": "area_memory",
      "name": "Memory Studies",
      "color": "#8fb9a8"
    }
  ],
  "papers": [
    {
      "paper_id": "paper_unique_id",
      "nick": "Short label",
      "title": "Paper title",
      "venue": "Conference or journal",
      "year": 2026,
      "domain": "EV",
      "area_id": "area_memory"
    }
  ],
  "claims": [
    {
      "claim_id": "claim_unique_id",
      "paper_id": "paper_unique_id",
      "text": "Original claim text",
      "normalized_statement": "Short normalized claim",
      "claim_type": "method | finding | theory",
      "topic_tags": ["memory"],
      "fields": ["mem_concept", "effect_summary"]
    }
  ],
  "evidences": [],
  "links": [
    {
      "link_id": "link_unique_id",
      "source_id": "claim_unique_id",
      "target_id": "claim_other_id",
      "relation": "supports",
      "confidence": 0.84,
      "field": "effect_summary",
      "commonality": "User-written synthesis note for this edge."
    }
  ],
  "clusters": []
}`}</pre>
        <p className="caption">Template file: src/db/input-template.json</p>
      </article>
    </section>
  )
}

function DetailPanel({
  claim,
  paper,
  area,
  evidences,
  links,
  claimMap,
  closeDetail,
  editClaim,
}: {
  claim: Claim
  paper: MapperData['papers'][number] | undefined
  area: Area | undefined
  evidences: MapperData['evidences']
  links: MapperData['links']
  claimMap: Map<string, Claim>
  closeDetail: () => void
  editClaim: () => void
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
          <div className="button-row">
            <button onClick={editClaim}>Edit claim</button>
            <button onClick={closeDetail} aria-label="Close detail panel">Close</button>
          </div>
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
          <span>Area</span>
          <p>{area ? `${area.name} · ${area.area_id}` : paper?.domain ?? 'Not provided'}</p>
        </section>
        <section>
          <span>Representation</span>
          <p>{claim.representation ?? claim.text}</p>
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

function ClaimEditDrawer({
  claim,
  saveClaim,
  closeDrawer,
}: {
  claim: Claim | undefined
  saveClaim: (claim: Claim) => void
  closeDrawer: () => void
}) {
  const [draft, setDraft] = useState<Claim | undefined>(claim)

  useEffect(() => {
    setDraft(claim)
  }, [claim])

  if (!draft) return null

  return (
    <div className="detail-overlay" role="presentation" onClick={closeDrawer}>
      <aside className="edit-drawer" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="detail-panel-header">
          <p>Edit Claim</p>
          <button onClick={closeDrawer}>Close</button>
        </div>
        <label>
          Normalized statement
          <textarea value={draft.normalized_statement} onChange={(event) => setDraft({ ...draft, normalized_statement: event.target.value })} />
        </label>
        <label>
          Original text
          <textarea value={draft.text} onChange={(event) => setDraft({ ...draft, text: event.target.value })} />
        </label>
        <label>
          Representation
          <textarea value={draft.representation ?? ''} onChange={(event) => setDraft({ ...draft, representation: event.target.value })} />
        </label>
        <label>
          Claim type
          <input value={draft.claim_type} onChange={(event) => setDraft({ ...draft, claim_type: event.target.value })} />
        </label>
        <label>
          Topic tags
          <input
            value={draft.topic_tags.join(', ')}
            onChange={(event) => setDraft({ ...draft, topic_tags: event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean) })}
          />
        </label>
        <button onClick={() => saveClaim(draft)}>Save claim</button>
      </aside>
    </div>
  )
}

function ClusterEditDrawer({
  cluster,
  saveCluster,
  closeDrawer,
}: {
  cluster: MapperData['clusters'][number] | undefined
  saveCluster: (cluster: MapperData['clusters'][number]) => void
  closeDrawer: () => void
}) {
  const [draft, setDraft] = useState<typeof cluster>(cluster)

  useEffect(() => {
    setDraft(cluster)
  }, [cluster])

  if (!draft) return null

  return (
    <div className="detail-overlay" role="presentation" onClick={closeDrawer}>
      <aside className="edit-drawer" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="detail-panel-header">
          <p>Edit Cluster</p>
          <button onClick={closeDrawer}>Close</button>
        </div>
        <label>
          Name
          <input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} />
        </label>
        <label>
          Summary
          <textarea value={draft.summary ?? ''} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} />
        </label>
        <label>
          Tags
          <input
            value={(draft.tags ?? []).join(', ')}
            onChange={(event) => setDraft({ ...draft, tags: event.target.value.split(',').map((tag) => tag.trim()).filter(Boolean) })}
          />
        </label>
        <button onClick={() => saveCluster(draft)}>Save cluster</button>
      </aside>
    </div>
  )
}

function LinkPanel({
  link,
  claimMap,
  closeDetail,
}: {
  link: Link
  claimMap: Map<string, Claim>
  closeDetail: () => void
}) {
  const source = claimMap.get(link.source_id)
  const target = claimMap.get(link.target_id)

  return (
    <div className="detail-overlay" role="presentation" onClick={closeDetail}>
      <aside
        className="detail-panel"
        role="dialog"
        aria-modal="true"
        aria-label="Commonality detail"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="detail-panel-header">
          <p>Commonality</p>
          <button onClick={closeDetail} aria-label="Close commonality panel">Close</button>
        </div>
        <h2>{link.relation}</h2>
        <section>
          <span>Source claim</span>
          <p>{source?.normalized_statement ?? link.source_id}</p>
        </section>
        <section>
          <span>Target claim</span>
          <p>{target?.normalized_statement ?? link.target_id}</p>
        </section>
        <section>
          <span>Commonality</span>
          <p>{link.commonality ?? 'No commonality note recorded yet.'}</p>
        </section>
        <section>
          <span>Rationale / metadata</span>
          <p>{link.rationale ?? 'No rationale recorded.'}</p>
          <p>{Math.round(link.confidence * 100)}% confidence · {link.field ?? 'no field'} · {link.direction ?? 'directed'}</p>
        </section>
      </aside>
    </div>
  )
}

export default App
