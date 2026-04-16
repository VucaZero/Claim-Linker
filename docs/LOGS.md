# LOGS

## 2026-04-14

- 初始化项目文档规划。
- 确认当前项目是 React + TypeScript + Vite 前端应用。
- 读取更新后的 `REQUIRE.md`，确认项目方向为 claim-centered literature mapping。
- 新增 `src/types/schema.ts`，集中定义 paper、claim、evidence、link、cluster、filter 类型。
- 新增 `src/data/sampleData.ts`，提供 EV / RN 示例论文、claims、evidences、links 和 clusters。
- 新增 `src/lib/mapper.ts`，实现字段视图、全局筛选、cross-paper links、JSON 解析。
- 重写 `src/App.tsx`，实现左侧导航、全局筛选、Overview、Connection Map、Papers、Clusters、Data & Deploy 和固定 Detail Panel。
- 重写 `src/App.css` 和 `src/index.css`，实现三栏工作台、横向图谱、玻璃感卡片和响应式布局。
- 更新 `PROJECT.md`、`DESIGN.md`、`TODO.md`，使文档与当前 REQUIRE 和实现保持一致。
- 运行 `npm run lint`，通过。
- 运行 `npm run build`，通过。
- 新增 `src/db/input-template.json`，明确当前项目级 JSON 输入接口，并包含单篇文章输入写法、完整字段和填写说明。
- 新增 `src/db/README.md`，说明 `links` 是观点拓扑图的核心输入。
- 扩展 `src/types/schema.ts` 的可选字段，为 paper region、claim position、link rationale/direction 等拓扑能力预留类型。
- 在命令行输出 Claim Topology 视图优化 plan：以 claim 为主节点、link 为主边、paper 为半透明背景域。
- 补充数据库扩展方向：SQLite + API 层，支持网页版提交 JSON、解析入库、前端重新拉取数据。
- 安装 `better-sqlite3`，新增 `server/database.js` 和 `server/index.js`。
- 新增 `/api/mapper-data` 和 `/api/import-json`，用 SQLite 事务替换当前项目数据。
- 更新前端 Data & Deploy 页面：导入 JSON 时请求 API，成功后用数据库返回数据刷新界面。
- 当前 Claim Topology 仅完成计划和 schema 预留，尚未实现可视化拓扑视图。
- 将项目显示名称更新为 Claims Linker，覆盖 package、页面、模板和文档。
- 初始化 Git 仓库并准备推送到 `https://github.com/VucaZero/Claim-Linker.git`。
- 将用户提供的 `src/db/active.json` 纳入数据输入目录，并验证可导入 SQLite。
- 实现 Connection Map 的 `Claim Topology` / `Paper Columns` 视图切换。
- 新增轻量 SVG Claim Topology：claim 为可点击圆形节点，link 为语义边，paper 为半透明圆形/多边形背景域，跨论文关系使用更粗边表达。
- 将 `src/db/active.json` 导入 SQLite，结果为 5 papers、15 claims、15 evidences、12 links、5 clusters。
- 运行 `npm run lint`，通过。
- 运行 `npm run build`，通过。

## 2026-04-15

- 将左侧常驻 Global Filters 迁移到新增的 Settings 页面，Settings 与 Overview、Connection Map、Papers、Clusters、Data & Deploy 同级。
- 将右侧固定 Detail Panel 改为点击 claim 后弹出的页面中心卡片式 modal。
- Claim Detail Modal 保持原有内容组织，点击遮罩或 Close 按钮关闭。
- 将主布局从三栏调整为左侧导航 + 主工作区，详情通过 overlay 呈现。
- 运行 `npm run lint`，通过。
- 运行 `npm run build`，通过。
- Review 项目当前状态，更新根目录 `README.md`，补充项目简介、功能说明、数据模型、本地开发、导入、API、验证和部署说明。
- 修复本地 API CORS 配置，使 `127.0.0.1` / `localhost` 的不同 Vite 开发端口都可访问 API。

## 2026-04-16

- 读取用户新增的 `docs/OPTIMISM.md`，确认下一阶段优化重点是 Graph 核心视图、area 语义、Commonality edge brief、Claim List、Article List、Data Base、Data IO 和 Meta OP。
- 对比当前实现：已具备 Graph 缩放/拖拽、字段筛选、Relations 拆分、JSON 上传和一键清空；尚缺 area 泛化、area-based graph layout、link 点击态、Commonality 记录、数据库条目级管理和表单化录入。
- 重写 `docs/TODO.md`，将差距整理为 P1 Graph 语义升级、P2 视图与数据管理、P3 Meta OP 编辑工作流、P4 工程化与长期扩展。
- 更新 `docs/PROJECT.md`，同步当前实现范围、SQLite API 状态和 OPTIMISM 路线下的后续计划。
- 更新 `docs/DESIGN.md`，补充 Graph 设计目标、area 数据模型、Commonality brief、Data Base 和 Meta OP 页面设计。
- 更新 `docs/REQUIRE.md`，把新需求纳入功能范围、Graph 验收标准、Data Base、Meta OP、schema 扩展和 Codex 实现约束。
- 更新 `README.md`，同步当前 Graph / Relations / Data Import 能力和下一阶段 roadmap。
- 本轮仅更新文档，没有改动运行时代码；未运行 lint/build。
- 实现 `areas` / `paper.area_id` / `link.commonality` / `claim.representation` 数据模型扩展，并保持旧 `domain: EV | RN` JSON 兼容。
- SQLite 增加 `areas` 表和 `papers.area_id`、`claims.representation`、`links.commonality` 迁移逻辑；初始化时自动写入默认 EV / RN areas。
- Graph 改为 area-based 布局和配色，支持 edge hover / selected，点击 link 打开 Commonality detail modal。
- Graph 增加 Linked claim subgraph 开关，用于仅查看当前 claim 的关联子图。
- 新增 Claim List 页面，列举当前筛选下存在 link 的 claims。
- Article List 展示 claim representation 和 evidence 子条目。
- 新增 Data Base 页面，展示 areas / articles / claims / links 统计，支持确认式清空、删除 article、删除 claim，并通过整项目写回实现级联清理。
- 新增 Meta OP 页面，支持表单新增 area、article、claim、evidence、link；提交复用 JSON import API 写入 SQLite。
- 更新 `src/db/input-template.json`，加入 `areas`、`area_id` 和 `commonality` 示例。
- 运行 `npm run lint`，通过。
- 运行 `npm run build`，通过。
- 运行 SQLite 初始化读取 smoke test，通过，当前本地库读数为 2 areas、38 papers、38 claims、31 links。
- 安装 `@xyflow/react`，将 Claim Topology 画布渲染层替换为 React Flow，保留现有 area-based 布局数据并转为 React Flow nodes / edges。
- React Flow 图谱支持 claim 节点拖拽、缩放、平移、MiniMap、Controls 和 edge label；点击 edge 继续打开 Commonality modal。
- Data Import 增加 JSON 下载、Schema Validate 按钮和字段级错误列表；导入前会阻止带 schema issue 的 JSON。
- 加入 localStorage 最近使用状态持久化，保存 active page、filters 和 selected claim。
- 增加 Claim Edit Drawer 和 Cluster Edit Drawer，通过现有整项目写回 API 更新 SQLite。
- 运行 `npm run lint`，通过。
- 运行 `npm run build`，通过。

## 后续记录规范

- 每次完成文档、功能、修复或验证后追加一条日期记录。
- 每条记录说明变更范围、验证命令和未完成事项。
- 如果引入后端、数据迁移或破坏性变更，需要单独记录风险和回滚方式。
