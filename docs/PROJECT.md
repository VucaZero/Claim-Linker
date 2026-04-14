# Claims Linker 项目说明

## 项目定位

Claims Linker 是一个 claim-centered literature mapping 单页应用。它用于把论文中的 claim、evidence、claim-to-claim links 和 clusters 放在同一个研究工作台中，帮助研究者在 EV / RN 两类文献之间发现重复观点、支撑证据和上位主题。

当前版本是 React + TypeScript + Vite 前端应用，不引入后端依赖。数据来源支持内置示例数据和 Data & Deploy 页面中的 JSON 粘贴导入。

## 当前实现范围

- 数据输入接口模板：`src/db/input-template.json`，用于说明项目级 JSON 和单篇文章写法。
- 左侧固定导航：Overview、Connection Map、Papers、Clusters、Data & Deploy、Settings。
- Settings 页面：集中展示全局筛选，包括文本搜索、领域过滤 ALL / EV / RN、evidence links 开关、cross-paper only 开关。
- 字段视图切换：默认视图、显示全部字段，以及 `mem_concept`、`mem_type`、`mem_store`、`mem_organize`、`mem_retrieve`、`effect_summary`、`topic_tags`。
- Connection Map：按 paper region 横向排列 claim 节点，展示 claim-to-claim relations 和可开关的 claim-to-evidence links。
- Papers 页面：按 paper 展示基本信息，支持展开/收起 claims，并点击打开 claim detail modal。
- Clusters 页面：按 cluster 展示 summary、tags 和 member claims，并点击打开 claim detail modal。
- Claim Detail Modal：点击 claim 后在页面中心打开卡片式详情，点击卡片外遮罩或 Close 按钮关闭，内容包括 paper、topic tags、schema、evidence 和 related links。
- Data & Deploy：支持粘贴 JSON、导入当前项目数据、加载当前数据到文本框，并提供基础部署说明。

## 当前项目结构

```text
claims-linker/
├── public/
│   ├── favicon.svg
│   └── icons.svg
├── src/
│   ├── data/
│   │   └── sampleData.ts
│   ├── lib/
│   │   └── mapper.ts
│   ├── types/
│   │   └── schema.ts
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── docs/
│   ├── DESIGN.md
│   ├── LOGS.md
│   ├── PROJECT.md
│   ├── REQUIRE.md
│   └── TODO.md
├── package.json
└── vite.config.ts
```

## 数据 Schema

项目遵循 `REQUIRE.md` 中定义的核心 schema：

- `papers`
- `claims`
- `evidences`
- `links`
- `clusters`

核心字段未重命名。为了支持字段视图切换，当前实现允许 claim 上存在可选 `fields`，link 上存在可选 `field`。

当前 JSON 导入接口是项目级对象。如果只录入一篇文章，也仍然使用同一个外层结构，只是在 `papers` 数组中放 1 篇论文。观点之间的拓扑关系写入 `links`：`source_id` 和 `target_id` 指向 `claims[].claim_id`。

为支持后续观点拓扑图，当前类型还预留了可选字段：`paper.region_hint`、`claim.position_hint`、`link.rationale`、`link.direction`。

## 数据库建议

本地开发阶段建议使用 SQLite 作为数据库文件，配合 Node API 层和 TypeScript ORM。它适合轻量文本数据、单机开发、无需单独数据库服务，也方便用 VS Code SQLite 扩展直接查看 `.db` 文件。

## 后续计划

### P1

- 加入 localStorage 持久化。
- 增加 JSON 文件上传和下载。
- 增加更严格的 schema validator。
- 将页面进一步拆分为可复用组件文件。
- 在 Connection Map 增加 Paper Columns / Claim Topology 视图切换。
- 实现轻量 SVG 观点拓扑视图：claim 为主节点，paper 为半透明圆形/多边形域。
- 引入 SQLite 数据库和 API 层，实现 JSON 导入后写入数据库，再由前端重新拉取数据。

### P2

- 将当前 CSS/HTML 图谱升级为 React Flow。
- 增加 claim / cluster 编辑 Drawer。
- 支持多项目切换。

### P3

- 增加 embedding 相似度推荐。
- 增加 cluster summary 自动生成。
- 增加综述提纲自动生成。

## 验收状态

- `npm run lint` 通过。
- `npm run build` 通过。
- P0 功能已按当前本地前端范围实现。
- SQLite 基础业务已加入：`npm run server` 启动 API，`npm run dev` 启动前端；JSON 导入会写入 `data/claims-linker.sqlite`。
- 类 Connect Papers 的观点拓扑图尚未完成，目前仍是 paper columns 视图；已完成 schema 和 plan 预留。
