## 1. 文档目的

本文件用于定义 Claims Linker 的功能需求、交互需求、数据需求与验收标准，供 Codex 作为实现参考。

---

## 2. 功能范围

当前版本应覆盖：

* 单项目数据导入
* 单页面应用
* 分页导航
* claim 图谱主视图
* claim 关系列表视图
* 论文分页
* cluster 分页
* detail panel
* 全局筛选
* 字段视图切换
* SQLite 本地持久化

OPTIMISM 路线的目标范围：

* area-based graph layout
* clickable link / Commonality brief
* Claim List
* Article List
* Data Base 管理页
* Data IO 导入导出页
* Meta OP 表单录入页

---

## 3. 功能需求

## 3.1 全局导航

系统必须提供分页导航栏，至少包含：

* Overview
* Graph
* Relations
* Papers
* Clusters
* Data Import
* JSON Format
* Settings

要求：

* 导航在左侧固定展示
* 当前页面必须有明显高亮状态
* 页面切换后不应丢失当前筛选器状态
* 后续应支持 View / Data Base / Data IO / Meta OP 语义分组

验收标准：

* 用户可在任一页面一键切换到其他页面
* 当前页状态可辨识

---

## 3.2 全局筛选器

系统必须提供全局筛选器，至少支持：

* 文本搜索
* 领域过滤（ALL / EV / RN）
* 是否显示 evidence links
* 是否只看跨论文连接

验收标准：

* 筛选器对 map / papers / clusters 至少部分生效
* 输入搜索词后可见 claim 集合发生变化
* 关闭 evidence links 后，主图不再显示 claim → evidence 边

---

## 3.3 字段视图切换

系统必须提供字段视图切换功能，用于控制：

* 哪些 claim 更容易成为当前视图主对象
* 哪些 link 被视为“当前字段语义下有效”

至少支持字段：

* 记忆概念 (`mem_concept`)
* 记忆表征 (`mem_type`)
* 存储机制 (`mem_store`)
* 组织更新 (`mem_organize`)
* 检索路径 (`mem_retrieve`)
* 效果表述 (`effect_summary`)
* 主题标签 (`topic_tags`)

验收标准：

* 选择字段后，visible claims / visible links 发生变化
* 支持恢复默认视图
* 支持“显示全部字段”

---

## 3.4 Graph 页面

这是核心页面，必须实现类似 Connect Papers 的连接式呈现，但对象是 claim。

### 页面要求

* article / paper 用半透明边界 hull 表示来源范围
* claim 节点显示在对应 article hull 内
* claim 与 claim 之间用 edge 连接
* claim 与 evidence 不在 Graph 主画布中渲染，只在 brief / list 视图中展示
* 点击 claim 后 detail modal 联动更新
* Graph 必须支持缩放、拖拽平移、Fit 和 Reset

### 图谱要求

* 节点必须有选中态
* 不同 relation 类型应有不同视觉表达
* 主图应支持 200+ article / paper 的全局浏览
* area 用颜色区分；同 area article 靠近，不同 area article 远离
* article hull 不应重叠
* link 必须支持 hover / selected 状态
* 点击 link 应展示 Commonality brief

验收标准：

* 用户能明显看出 claim 来自哪篇 article / paper
* 用户能区分至少 3 类关系
* 点击任一 claim，详情同步变化
* 点击任一 link，可查看 relation、confidence、field、rationale 和 commonality
* 在 200+ article 的数据下，用户仍可通过缩放和筛选查看全图结构

---

## 3.4.1 Relations 页面

### 页面要求

* 集中列举当前筛选下的 claim-to-claim links
* 可列举 evidence edges，但不污染 Graph 主画布
* relation 条目应展示 source claim、target claim、relation、confidence 和 field

验收标准：

* Graph 页面可以专注画布本体
* 用户仍可通过 Relations 页面检查所有边的文本信息

---

## 3.5 Article List / Papers 页面

### 页面要求

* 每篇 article / paper 单独成块
* 展示 article / paper 基本信息
* 支持展开 / 收起 claims
* article brief 内列举其 claims
* claim 条目下可列举 evidence 和原文 representation
* 点击 claim 后打开 detail modal

验收标准：

* 所有 article / paper 都可以单独展开查看 claims
* 当前选中 claim 有高亮态

---

## 3.5.1 Claim List 页面

### 页面要求

* 以存在关联关系的 claims blanket 为主要条目
* 支持上下滚动查看
* 每个 claim 条目可打开 claim brief
* 只列举当前筛选下有效的 claims

验收标准：

* 用户可以不进入 Graph，也能快速检查所有有关系的 claims
* 点击 claim 后和 Graph / detail 状态保持一致

---

## 3.6 Clusters 页面

### 页面要求

* 每个 cluster 独立显示
* 展示 cluster name / summary / tags
* 展示 member claims
* 点击 member claim 可跳到 detail panel

验收标准：

* 用户能看出某个 cluster 包含哪些 claims
* 用户可以从 cluster 快速定位到具体 claim

---

## 3.7 Detail / Brief

系统必须提供 claim brief，用于展示当前选中 claim 的完整语义上下文。当前实现为居中 modal，后续可演进为 drawer 或 inspector，但不应丢失信息。

### 必须包含

* Claim 文本
* claim type
* abstraction level
* paper 信息
* topic tags
* memory_schema（若存在）
* cognitive_schema（若存在）
* evidence 列表
* related links 列表

### 行为要求

* 无选中 claim 时显示占位提示
* 有选中 claim 时完整显示结构化信息
* 点击 link 时显示 Link / Commonality brief

验收标准：

* claim 信息能完整溯源到 paper 与 evidence
* link 信息能完整展示 relation、confidence、field、rationale 和 commonality

---

## 3.8 Data IO / Data Import 页面

### 当前版本要求

* 提供 JSON 文本框
* 支持粘贴 JSON
* 支持 JSON 文件上传
* 支持点击按钮导入 JSON
* 支持把当前数据加载到文本框
* 支持确认式清空数据库
* 展示基础部署说明

### 后续扩展要求

* 支持下载当前 JSON
* 支持 schema 校验提示

验收标准：

* 合法 JSON 可以替换当前数据
* 非法 JSON 会有报错提示

---

## 3.9 Data Base 页面

### 页面要求

* 展示 SQLite 中的 areas、articles、claims、evidences、links、clusters
* 支持确认式清空数据库
* 支持删除指定 article / paper
* 支持删除指定 claim
* 删除 article / claim 时必须级联删除其子条目和相关 links

验收标准：

* 用户能看见当前数据库内容
* 用户能安全清除整个数据库或指定条目
* 级联删除后数据库不留下孤立 evidence、link 或 cluster member

---

## 3.10 Meta OP 页面

### 页面要求

* 通过表单新增 area、article、claim、evidence、link
* area 支持名称和颜色选择
* article 支持选择 area
* claim 支持选择 article
* evidence 从属于 claim
* link 连接任意两个 claims，并支持 relation、confidence、field、rationale、commonality

验收标准：

* 用户可以不编辑 JSON，也能逐条维护图谱数据
* 表单提交后写入 SQLite，并刷新前端视图

---

## 4. 数据需求

系统必须遵循统一 schema：

* `areas`（下一阶段）
* `papers`
* `claims`
* `evidences`
* `links`
* `clusters`

### 4.1 paper 要求

每条 paper 至少应有：

* `paper_id`
* `nick`
* `title`
* `venue`
* `year`
* `domain`

下一阶段 paper / article 应支持：

* `area_id`
* `region_hint`

`domain` 必须作为兼容字段保留，直到历史数据迁移完成。

### 4.1.1 area 要求

每条 area 至少应有：

* `area_id`
* `name`
* `color`

可选字段：

* `description`

### 4.2 claim 要求

每条 claim 至少应有：

* `claim_id`
* `paper_id`
* `text`
* `normalized_statement`
* `claim_type`
* `topic_tags`

下一阶段 claim 应支持：

* `representation`
* `fields`
* `position_hint`

### 4.3 evidence 要求

每条 evidence 至少应有：

* `evidence_id`
* `claim_id`
* `evidence_type`
* `text`

### 4.4 link 要求

每条 link 至少应有：

* `link_id`
* `source_id`
* `target_id`
* `relation`
* `confidence`

下一阶段 link 应支持：

* `field`
* `rationale`
* `direction`
* `commonality`

### 4.5 cluster 要求

每条 cluster 至少应有：

* `cluster_id`
* `name`
* `member_claims`

---

## 5. 交互需求

### 5.1 状态保持

以下状态在页面切换时应保持：

* 当前筛选器
* 当前选中 claim
* 当前字段视图
* 当前 Graph 缩放 / 平移状态

### 5.2 反馈明确

系统必须对以下行为提供明确反馈：

* 当前页面高亮
* 当前 claim 选中态
* JSON 导入成功 / 失败
* 筛选器开关状态

### 5.3 操作可预期

* 页面切换不应打断核心上下文
* 用户点击 cluster 内 claim 时应看到 detail panel 更新
* 用户修改字段视图后，主图变化应可理解
* 用户切换子图过滤后，Graph 应明确显示当前焦点 claim 和相邻 claims

---

## 6. 视觉需求

### 6.1 风格关键词

* Apple-like
* Glassmorphism
* Clean
* Premium
* Research-oriented

### 6.2 页面要求

* 大圆角卡片
* 透明 / 半透明背景
* 柔和阴影
* 明显的层级关系
* 足够留白

### 6.3 可读性要求

* 正文字号清晰
* 卡片间距合理
* 颜色区分不过度依赖高饱和色
* 研究工具气质优先于装饰性

---

## 7. 非功能需求

### 7.1 可维护性

* 类型定义集中
* 页面组件拆分清晰
* 公共 UI 组件可复用
* 工具函数单独放置

### 7.2 可扩展性

未来容易扩展：

* localStorage
* reactflow
* file upload/download
* database
* area schema migration
* form-based CRUD
* AI clustering

### 7.3 本地运行要求

* `npm install` 后可正常启动
* `npm run dev` 可用
* `npm run build` 不报错

---

## 8. 当前实现优先级

### P0：已完成基础能力

* 页面导航
* Graph
* Relations
* Detail Panel
* 数据导入
* 全局筛选
* 字段视图切换
* SQLite API
* JSON 上传和清空数据库

### P1：OPTIMISM Graph 语义升级

* area schema
* area-based layout
* link selected / Commonality brief
* selected claim subgraph filter

### P2：视图和数据管理

* Claim List
* Article List
* Data Base
* JSON 下载
* schema validator

### P3：Meta OP

* area / article / claim / evidence / link 表单录入
* 表单写入 SQLite
* 条目级删除和编辑

### P4

* reactflow 图谱升级
* 多项目管理
* embedding 相似度推荐
* cluster summary 自动生成
* 综述提纲自动生成

---

## 9. Codex 实现约束

Codex 在实现时必须遵循：

1. 不得擅自重命名核心 schema 字段
2. 不得把 claim 降级回 paper 级摘要块
3. 不得为了“简单”而删除 evidence 或 cluster 层
4. 不得将 EV / RN 两种对象强行拆成两套独立页面逻辑
5. 不得在未说明的情况下引入复杂后端依赖
6. 必须优先保证本地运行、结构清晰、便于继续迭代
7. area 泛化必须保持历史 `domain` 数据可导入
8. evidence / representation 不应作为 Graph 主节点渲染
9. Commonality 是用户记录的共性总结，不应由系统自动伪造

---

## 10. 推荐后续任务模板（给 Codex）

可以给 Codex 的后续任务示例：

* 将 `domain` 兼容升级为 `area`，增加 area 颜色配置
* 为 Graph 增加 area-based article hull 聚类布局和防重叠
* 为 link 增加点击态和 Commonality brief
* 新增 Claim List 页面
* 新增 Data Base 页面，支持删除 article / claim
* 新增 Meta OP 页面，用表单新增 area / article / claim / evidence / link
* 为 Data IO 页面加入 JSON 下载和字段级 schema 校验

---

## 11. 验收口径

这一项目的验收不是看“像不像后台系统”，而是看：

1. 是否能围绕 claim 做梳理
2. 是否能显式表达 evidence 支撑
3. 是否能通过 cluster 帮助上位观点提炼
4. 是否能在多个 area / domain 文献之间建立统一梳理框架
5. 是否能让研究者比传统笔记方式更快看出“哪些论文在表达同一类观点”
6. 是否能让研究者在 link 上记录自己的 Commonality 共性总结

只要这些点成立，项目方向就是正确的。

