# TODO

## P0：当前已完成

- [x] 新增 `src/db/input-template.json` 数据输入模板。
- [x] 新增 `src/db/README.md` 说明项目级 JSON 和单篇文章写法。
- [x] 页面导航：Overview / Graph / Relations / Papers / Clusters / Data Import / JSON Format / Settings。
- [x] 全局筛选：文本搜索、领域过滤、evidence links 开关、cross-paper only。
- [x] 字段视图切换：默认、全部字段、7 个需求字段。
- [x] Graph：paper region、claim 节点、claim-to-claim link、缩放、拖拽平移、Fit、Reset、密度模式。
- [x] Relations 页面：relation 列表和 evidence edges 从 Graph 主画布中拆出。
- [x] Papers 页面：paper 基本信息、展开/收起 claims、claim 点击联动。
- [x] Clusters 页面：cluster summary、tags、member claims、claim 点击联动。
- [x] Detail Panel：完整 claim 上下文、paper、evidence、related links。
- [x] 将右侧固定 Detail Panel 改为点击 claim 后出现的中心 modal。
- [x] 新增 Settings 页面，并将 Global Filters 从左侧常驻区迁移到 Settings。
- [x] 将变量/字段视图筛选重新前置到左侧导航栏。
- [x] Data Import：JSON 粘贴导入、JSON 文件上传、加载当前数据、错误/成功反馈、一键清空数据库。
- [x] JSON Format：单独展示当前 JSON 输入格式。
- [x] 类型定义集中在 `src/types/schema.ts`。
- [x] 筛选和 JSON 解析逻辑集中在 `src/lib/mapper.ts`。
- [x] 引入 SQLite 数据库和 Node API 层。
- [x] 实现 JSON 提交后解析入库。
- [x] 实现前端导入成功后使用数据库返回数据刷新前端。

## OPTIMISM 对齐差距

- 当前 schema 仍使用 `domain: EV | RN`，而目标模型需要更通用的 `area`，并允许 area 自定义名称和颜色。
- 当前 Graph 布局是按 paper 数量的确定性网格；目标需要同 area 的 article 聚集、不同 area 远离，并保证 article hull 不重合。
- 当前 link 只作为 SVG 边显示，尚不能点击查看或记录 `Commonality` 共性总结。
- 当前 claim detail 已能展示 evidence、paper 和 related links，但还没有用户可编辑的 claim brief / link brief。
- 当前只有 Papers 页面，没有面向“有关系的 claims blanket”的 Claim List 视图。
- 当前 Data Import 和 JSON Format 已拆分，但还没有 Data Base 页面用于浏览数据库、删除指定 article / claim。
- 当前没有 Meta OP 表单录入能力，不能直接在 UI 中新增 area、article、claim、evidence、link。
- 当前筛选器是全局字段/领域筛选和 Focus 密度模式，尚未形成明确的“仅查看选中 claim 的关联子图”过滤器。

## P1：Graph 语义升级

- [x] 将 `domain` 抽象为 `area`：保留 EV / RN 兼容层，新增 `areas` 数据结构或 paper-level `area_id`。
- [x] 为 area 增加颜色配置，优先提供默认莫兰迪色系，并允许 JSON 输入覆盖。
- [x] Graph 布局按 area 分组：同 area article hull 靠近，不同 area 之间保持更大距离。
- [x] 增加 article hull 防重叠约束，确保 200+ article 时仍可浏览。
- [x] claim 节点颜色跟随 article / area，article 内 claim 使用同色加深。
- [x] 增加 edge hover / selected 状态，鼠标悬停时边颜色加深。
- [x] 点击 edge 打开 Commonality brief，展示 relation、confidence、field、rationale 和用户共性总结。
- [x] 增加“仅查看选中 claim 的关联子图”过滤器：突出选中 claim、相邻 claims 和相关 links，其余内容隐藏或显著弱化。
- [x] 将 evidence / representation 保持为 detail 内信息，不在 Graph 主画布中渲染为节点。

## P2：视图与数据管理

- [x] 新增 Claim List 视图：以存在关联关系的 claims blanket 为条目，可上下滚动，点击打开 claim brief。
- [x] 将 Papers 页面重命名或文案调整为 Article List，保持 paper/article 兼容。
- [x] Article List brief 中列举 article 内所有 claims，每个 claim 下列 evidence 和原文 representation。
- [x] 新增 Data Base 页面：展示当前 SQLite 数据库中的 areas、articles、claims、evidences、links、clusters。
- [x] Data Base 支持确认式清空数据库。
- [x] Data Base 支持删除指定 article，并级联删除其 claims、evidences、links、cluster members。
- [x] Data Base 支持删除指定 claim，并级联删除其 evidences、links、cluster members。
- [x] 增加 JSON 下载。
- [x] 增加 schema validator 和字段级错误提示。
- [x] 加入 localStorage 或最近使用项目状态持久化。

## P3：Meta OP 编辑工作流

- [x] 新增 Meta OP 页面，用表单新增 area、article、claim、evidence、link。
- [x] area 表单支持名称、说明、颜色选择和默认颜色推荐。
- [x] article 表单支持选择 area，并填写 title、venue、authors 等核心字段。
- [x] claim 表单支持选择 article，填写 normalized statement、原文 representation、claim type、topic tags、fields。
- [ ] evidence 表单从属于 claim，支持 evidence type、text、locator、strength。
- [x] link 表单连接任意两个 claims，支持 relation、confidence、field、direction、rationale、commonality。
- [x] 表单提交走同一 API 层写入 SQLite，避免只修改前端内存。

## P4：工程化与长期扩展

- [ ] 将 `App.tsx` 内的大组件拆分到 `src/features` 和 `src/components`。
- [x] 增加 claim / cluster 编辑 Drawer。
- [x] 用 React Flow 替换当前轻量图谱视图。
- [x] 增加节点拖拽、缩放、聚焦和 edge label。
- [ ] 增加多项目管理。
- [ ] embedding 相似度推荐。
- [ ] cluster summary 自动生成。
- [ ] 综述提纲自动生成。

## 验证

- [x] 运行 `npm run lint`。
- [x] 运行 `npm run build`。
- [ ] 浏览器桌面视口人工检查。
- [ ] 浏览器移动视口人工检查。
- [x] 将 `src/db/active.json` 导入 SQLite。
