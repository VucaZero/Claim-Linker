# Claims Linker 设计文档

## 设计目标

Claims Linker 以 claim 为核心对象，而不是把论文降级为 paper-level 摘要块。界面需要同时表达 paper 来源、claim 语义、evidence 支撑、claim-to-claim link 和 cluster 上位主题。

OPTIMISM 路线进一步明确：Graph 是核心视图，目标不是自动生成综述结论，而是帮助科研用户把大量阅读后已经形成的模糊共性、规律和关联固定到一个可视化图谱中。claim 代表观点、论点、认知、发现或规律；link 代表这些对象之间的显式关联；article / paper 只提供来源边界；area 表示文章的主要领域或主题。

## 信息架构

```text
App
├── Sidebar navigation
│   └── Variable View filters
├── Workspace
│   ├── Overview
│   ├── Graph
│   ├── Relations
│   ├── Papers
│   ├── Clusters
│   ├── Data Import
│   ├── JSON Format
│   └── Settings
└── Claim Detail Modal
```

页面切换不会重置筛选器、字段视图或当前选中 claim。全局筛选器在左侧 Variable View 前置展示，Settings 保留为后续配置页。点击 claim 时打开居中的 Claim Detail Modal，用于追溯 claim 的完整上下文；点击遮罩或 Close 按钮关闭。

下一阶段信息架构目标：

- `View` 分组下包含 Graph、Claim List、Article List、Relations 和 Filter。
- `Data Base` 用于浏览和删除 SQLite 中的结构化数据。
- `Data IO` 用于 JSON 粘贴、文件上传、下载和导入校验。
- `Meta OP` 用于通过表单新增 area、article、claim、evidence 和 link。

## 数据模型

核心类型集中在 `src/types/schema.ts`：

- `Paper`
- `Claim`
- `Evidence`
- `Link`
- `Cluster`
- `MapperData`
- `Filters`

下一阶段新增或调整的数据对象：

- `Area`：领域 / 主题区域，至少包含 `area_id`、`name`、`color`，可选 `description`。
- `Paper.area_id`：逐步替代当前 `domain`，短期保留 `domain` 兼容 EV / RN 数据。
- `Link.commonality`：用户对两个 claims 共性、整合想法或关联意义的简要记录。
- `Claim.representation`：可选字段，用于明确存放 claim 在原文中的 representation 表述；当前可继续使用 `text`。

筛选与字段视图逻辑集中在 `src/lib/mapper.ts`。内置示例数据集中在 `src/data/sampleData.ts`。

输入模板集中在 `src/db/input-template.json`。当前导入接口是项目级 JSON；单篇文章输入也使用同样结构，只是 `papers` 中只有一个 paper。

## Graph 视图设计

Graph 是核心视图。当前实现已有 Claim Topology / Paper Columns 两种模式，Claim Topology 采用轻量 SVG：

- claim 是主节点。
- link 是主边，来自 JSON 的 `links`。
- paper 只作为 provenance/domain 区域，用半透明圆形或多边形 hull 标注在 claim 节点背后。
- 跨论文观点关联通过 link 两端 claim 的 `paper_id` 是否不同判断。
- 点击 claim 继续联动 Claim Detail Modal。
- 支持缩放、拖拽平移、Fit、Reset、Compact / Labels / Focus 密度模式。

下一阶段 Graph 目标：

- article 用近透明、有边界的椭圆包裹其 claims。
- article hull 之间没有显式边。
- area 用颜色区分，同一 area 的 article 使用同一背景色系。
- 同 area 的 article 有靠近倾向，不同 area 的 article 有远离倾向，且 hull 不重叠。
- 同一 article 内 claims 使用 article / area 背景色加深。
- claim 可与全局任意 claim 建立显式 link。
- link 支持 hover 和 selected 状态，点击后打开 Commonality brief。
- evidence / representation 不在 Graph 主画布中显现，只在 claim brief 或 Article List 中列举。

## 数据库业务流

完整业务应拆成三层：

- Web 表单：Data Import / Data IO 页面提交 JSON。
- API 层：校验 JSON，开启事务，写入 papers、claims、evidences、links、clusters。
- 数据层：SQLite 保存结构化字段，前端导入成功后重新请求当前项目数据。

下一阶段数据库业务需要支持：

- Data Base 页面直接浏览 areas、articles、claims、evidences、links、clusters。
- 确认式清空数据库。
- 删除指定 article 时级联删除其 claims、evidences、links 和 cluster members。
- 删除指定 claim 时级联删除其 evidences、links 和 cluster members。
- Meta OP 表单提交后通过 API 写入 SQLite，并刷新前端数据。

## 筛选逻辑

- 文本搜索覆盖 claim 文本、normalized statement、claim type、topic tags、paper nick/title/venue。
- 领域过滤基于 claim 所属 paper 的 `domain` 字段。
- 字段视图基于 claim 的可选 `fields` 和 link 的可选 `field`。
- `crossPaperOnly` 会保留跨 paper 的 links，并把 visible claims 收敛到这些 links 的端点。
- `showEvidenceLinks` 只控制 Relations / detail 中 claim-to-evidence 信息的展示，不删除 evidence 数据。
- 子图筛选目标：当用户选择“仅查看选中 claim 的关联”时，只突出或显示选中 claim、相邻 claims 和相关 links。

## 页面行为

- Overview：展示数据概览和当前筛选命中情况。
- Graph：展示 Claim Topology 或 Paper Columns；Graph 主画布不再承载长关系列表。
- Relations：集中展示 relation 和 evidence edges。
- Papers：每篇 paper 独立成块，支持展开和收起 claims，点击 claim 打开详情 modal。
- Clusters：展示 cluster summary、tags 和 member claims，点击 claim 打开详情 modal。
- Data Import：支持 JSON 粘贴、JSON 文件上传、导入和把当前数据加载到文本框。
- JSON Format：展示当前 JSON 模板。
- Settings：展示全局筛选器和字段视图切换。
- Claim Detail Modal：展示 claim text、claim type、abstraction level、paper 信息、topic tags、memory_schema、cognitive_schema、evidence 和 related links。

计划新增页面：

- Claim List：以存在关联关系的 claims blanket 为条目，支持滚动浏览和打开 claim brief。
- Article List：替代或演进 Papers 页面，以 article 标题为主，brief 内列举 claims、evidence 和 representation。
- Data Base：数据库浏览和删除操作。
- Data IO：聚合导入、下载和校验。
- Meta OP：表单化新增和编辑。

## 视觉设计

当前实现采用浅色 glassmorphism 方向：半透明面板、柔和阴影、清晰边界、研究工具优先。受工程约束影响，卡片与按钮圆角控制在 8px 内。

## 扩展点

- `parseMapperData` 可扩展为完整 schema validator。
- Data Import 可扩展为下载和 localStorage 持久化。
- Graph 可继续增强当前轻量 SVG topology mode，再替换为 React Flow，保留当前 schema 和筛选输出。
- Claim Detail Modal 可扩展为编辑 Drawer，但不应移除 evidence 和 cluster 层。
- Link Detail / Commonality brief 应和 Claim Detail 平级，不应塞进 claim modal 内部。
