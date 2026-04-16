# Claims Linker 项目说明

## 项目定位

Claims Linker 是一个 claim-centered literature mapping 单页应用。它用于把论文阅读后提取出的观点、发现、认知、证据和观点间关联放在同一个研究工作台中，帮助研究者在大量跨领域文献中固化脑海里的模糊共性、规律和联系。

项目不直接替用户生成结论，而是提供一个可视化、可记录、可持续维护的组织工具。用户通过 JSON 或后续表单输入 article、claim、evidence、link、area 等结构化对象；系统负责提供图谱浏览、筛选、详情追溯和数据库管理能力。

当前版本是 React + TypeScript + Vite 前端应用，配合 Node + SQLite 本地 API。数据来源支持内置示例数据、Data Import 页面中的 JSON 粘贴导入和本地 JSON 文件上传。

## 当前实现范围

- 数据输入接口模板：`src/db/input-template.json`，用于说明项目级 JSON 和单篇文章写法。
- 左侧固定导航：Overview、Graph、Relations、Papers、Clusters、Data Import、JSON Format、Settings。
- 左侧 Variable View：前置全局筛选，包括文本搜索、领域过滤 ALL / EV / RN、evidence links 开关、cross-paper only 开关和字段视图切换。
- 字段视图切换：默认视图、显示全部字段，以及 `mem_concept`、`mem_type`、`mem_store`、`mem_organize`、`mem_retrieve`、`effect_summary`、`topic_tags`。
- Graph：提供 Claim Topology / Paper Columns 两种视图。Claim Topology 使用 SVG 展示 claim 节点、claim-to-claim links 和半透明 paper region，并支持缩放、拖拽平移、Fit、Reset、Compact / Labels / Focus 密度模式。
- Relations 页面：集中展示当前筛选下的 claim-to-claim relations 和 evidence edges。
- Papers 页面：按 paper 展示基本信息，支持展开/收起 claims，并点击打开 claim detail modal。
- Clusters 页面：按 cluster 展示 summary、tags 和 member claims，并点击打开 claim detail modal。
- Claim Detail Modal：点击 claim 后在页面中心打开卡片式详情，点击卡片外遮罩或 Close 按钮关闭，内容包括 paper、topic tags、schema、evidence 和 related links。
- Data Import：支持粘贴 JSON、上传本地 JSON、导入当前项目数据、加载当前数据到文本框、一键清空 SQLite 数据库，并提供基础部署说明。
- JSON Format：单独展示当前 JSON 输入格式和模板路径。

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
├── server/
│   ├── database.js
│   └── index.js
├── docs/
│   ├── DESIGN.md
│   ├── LOGS.md
│   ├── OPTIMISM.md
│   ├── PROJECT.md
│   ├── REQUIRE.md
│   └── TODO.md
├── package.json
└── vite.config.ts
```

## 数据 Schema

项目当前遵循 `REQUIRE.md` 中定义的核心 schema：

- `papers`
- `claims`
- `evidences`
- `links`
- `clusters`

核心字段未重命名。为了支持字段视图切换，当前实现允许 claim 上存在可选 `fields`，link 上存在可选 `field`。

当前 JSON 导入接口是项目级对象。如果只录入一篇文章，也仍然使用同一个外层结构，只是在 `papers` 数组中放 1 篇论文。观点之间的拓扑关系写入 `links`：`source_id` 和 `target_id` 指向 `claims[].claim_id`。

为支持后续观点拓扑图，当前类型还预留了可选字段：`paper.region_hint`、`claim.position_hint`、`link.rationale`、`link.direction`。

OPTIMISM 路线要求后续将 `domain` 泛化为 `area`。短期实现应保持 EV / RN 向后兼容，新增 area 颜色和分组能力；中期再评估是否引入顶层 `areas` 数组。

## 数据库建议

本地开发阶段使用 SQLite 作为数据库文件，配合 Node API 层。它适合轻量文本数据、单机开发、无需单独数据库服务，也方便用 VS Code SQLite 扩展直接查看 `.db` 文件。

## 后续计划

### P1：Graph 语义升级

- 将 `domain` 泛化为 `area`，引入 area 名称和颜色。
- Graph 布局按 area 聚合 article hull，同 area 靠近，不同 area 远离。
- 增加 article hull 防重叠约束，保证 200+ article 全图可用。
- 增加 link hover / selected 状态和 Commonality brief。
- 增加“仅查看选中 claim 的关联子图”筛选。

### P2：视图与数据管理

- 新增 Claim List 视图。
- 将 Papers 页面逐步调整为 Article List。
- 新增 Data Base 页面，支持浏览 SQLite 数据、确认式清空、删除指定 article / claim。
- 增加 JSON 下载和字段级 schema validator。

### P3：Meta OP

- 新增 Meta OP 页面，用表单新增 area、article、claim、evidence、link。
- 表单提交走 API 写入 SQLite。
- area 表单支持颜色选择，link 表单支持 commonality / rationale 记录。

### P4：工程化与长期扩展

- 将 `App.tsx` 拆分到 `src/features` 和 `src/components`。
- 评估用 React Flow 替换当前轻量 SVG 图谱。
- 支持多项目管理、embedding 推荐和自动摘要能力。

## 验收状态

- `npm run lint` 通过。
- `npm run build` 通过。
- P0 功能已按当前本地前端 + SQLite API 范围实现。
- SQLite 基础业务已加入：`npm run server` 启动 API，`npm run dev` 启动前端；JSON 导入会写入 `data/claims-linker.sqlite`。
- Claim Topology MVP 已完成，但尚未实现 OPTIMISM 目标中的 area 聚合布局、link Commonality brief、Data Base 管理页和 Meta OP 表单。
