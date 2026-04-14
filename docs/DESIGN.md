# Claims Linker 设计文档

## 设计目标

Claims Linker 以 claim 为核心对象，而不是把论文降级为 paper-level 摘要块。界面需要同时表达 paper 来源、claim 语义、evidence 支撑、claim-to-claim link 和 cluster 上位主题。

## 信息架构

```text
App
├── Sidebar navigation
├── Workspace
│   ├── Overview
│   ├── Connection Map
│   ├── Papers
│   ├── Clusters
│   ├── Data & Deploy
│   └── Settings
└── Claim Detail Modal
```

页面切换不会重置筛选器、字段视图或当前选中 claim。全局筛选器集中在 Settings 页面。点击 claim 时打开居中的 Claim Detail Modal，用于追溯 claim 的完整上下文；点击遮罩或 Close 按钮关闭。

## 数据模型

核心类型集中在 `src/types/schema.ts`：

- `Paper`
- `Claim`
- `Evidence`
- `Link`
- `Cluster`
- `MapperData`
- `Filters`

筛选与字段视图逻辑集中在 `src/lib/mapper.ts`。内置示例数据集中在 `src/data/sampleData.ts`。

输入模板集中在 `src/db/input-template.json`。当前导入接口是项目级 JSON；单篇文章输入也使用同样结构，只是 `papers` 中只有一个 paper。

## Claim Topology 视图计划

当前 Connection Map 是 paper columns。下一步应新增 Claim Topology 模式：

- claim 是主节点。
- link 是主边，来自 JSON 的 `links`。
- paper 只作为 provenance/domain 区域，用半透明圆形或多边形 hull 标注在 claim 节点背后。
- 跨论文观点关联通过 link 两端 claim 的 `paper_id` 是否不同判断。
- 点击 claim 继续联动 Detail Panel；点击 edge 展示 relation、confidence、field、rationale。
- MVP 先用 SVG 实现确定性布局，后续再升级 React Flow。

## 数据库业务流

完整业务应拆成三层：

- Web 表单：Data & Deploy 页面提交 JSON。
- API 层：校验 JSON，开启事务，写入 papers、claims、evidences、links、clusters。
- 数据层：SQLite 保存结构化字段，前端导入成功后重新请求当前项目数据。

## 筛选逻辑

- 文本搜索覆盖 claim 文本、normalized statement、claim type、topic tags、paper nick/title/venue。
- 领域过滤基于 claim 所属 paper 的 `domain` 字段。
- 字段视图基于 claim 的可选 `fields` 和 link 的可选 `field`。
- `crossPaperOnly` 会保留跨 paper 的 links，并把 visible claims 收敛到这些 links 的端点。
- `showEvidenceLinks` 只控制 Connection Map 中 claim-to-evidence 边的展示，不删除 evidence 数据。

## 页面行为

- Overview：展示数据概览和当前筛选命中情况。
- Connection Map：横向 paper region 布局，claim 节点位于对应 paper 下方，relations 在下方区域集中展示。
- Papers：每篇 paper 独立成块，支持展开和收起 claims，点击 claim 打开详情 modal。
- Clusters：展示 cluster summary、tags 和 member claims，点击 claim 打开详情 modal。
- Data & Deploy：支持 JSON 粘贴导入和把当前数据加载到文本框。
- Settings：展示全局筛选器和字段视图切换。
- Claim Detail Modal：展示 claim text、claim type、abstraction level、paper 信息、topic tags、memory_schema、cognitive_schema、evidence 和 related links。

## 视觉设计

当前实现采用浅色 glassmorphism 方向：半透明面板、柔和阴影、清晰边界、研究工具优先。受工程约束影响，卡片与按钮圆角控制在 8px 内。

## 扩展点

- `parseMapperData` 可扩展为完整 schema validator。
- Data & Deploy 可扩展为文件上传、下载和 localStorage 持久化。
- Connection Map 可先增加轻量 SVG topology mode，再替换为 React Flow，保留当前 schema 和筛选输出。
- Claim Detail Modal 可扩展为编辑 Drawer，但不应移除 evidence 和 cluster 层。
