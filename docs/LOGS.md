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

## 后续记录规范

- 每次完成文档、功能、修复或验证后追加一条日期记录。
- 每条记录说明变更范围、验证命令和未完成事项。
- 如果引入后端、数据迁移或破坏性变更，需要单独记录风险和回滚方式。
