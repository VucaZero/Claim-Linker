# TODO

## P0：当前已完成

- [x] 新增 `src/db/input-template.json` 数据输入模板。
- [x] 新增 `src/db/README.md` 说明项目级 JSON 和单篇文章写法。
- [x] 页面导航：Overview / Connection Map / Papers / Clusters / Data & Deploy。
- [x] 全局筛选：文本搜索、领域过滤、evidence links 开关、cross-paper only。
- [x] 字段视图切换：默认、全部字段、7 个需求字段。
- [x] Connection Map：paper region、claim 节点、relation 列表、evidence 边、选中态。
- [x] Papers 页面：paper 基本信息、展开/收起 claims、claim 点击联动。
- [x] Clusters 页面：cluster summary、tags、member claims、claim 点击联动。
- [x] Detail Panel：完整 claim 上下文、paper、evidence、related links。
- [x] 将右侧固定 Detail Panel 改为点击 claim 后出现的中心 modal。
- [x] 新增 Settings 页面，并将 Global Filters 从左侧常驻区迁移到 Settings。
- [x] Data & Deploy：JSON 粘贴导入、加载当前数据、错误/成功反馈、部署说明。
- [x] 类型定义集中在 `src/types/schema.ts`。
- [x] 筛选和 JSON 解析逻辑集中在 `src/lib/mapper.ts`。

## P1：下一阶段

- [x] 在 Connection Map 增加 Paper Columns / Claim Topology 视图切换。
- [x] 实现 Claim Topology MVP：claim 圆形节点、link 语义边、paper 半透明圆形/多边形域。
- [ ] 增加 edge 选中态，展示 relation、confidence、field、rationale。
- [x] 引入 SQLite 数据库和 Node API 层。
- [x] 实现 JSON 提交后解析入库。
- [x] 实现前端导入成功后使用数据库返回数据刷新前端。
- [ ] 加入 localStorage 持久化。
- [ ] 增加 JSON 文件上传。
- [ ] 增加 JSON 下载。
- [ ] 增加 schema validator 和字段级错误提示。
- [ ] 将 `App.tsx` 内的大组件拆分到 `src/features` 和 `src/components`。
- [ ] 增加 claim / cluster 编辑 Drawer。

## P2：图谱升级

- [ ] 用 React Flow 替换当前轻量图谱视图。
- [ ] 增加节点拖拽、缩放、聚焦和 edge label。
- [ ] 增加多项目管理。

## P3：智能能力

- [ ] embedding 相似度推荐。
- [ ] cluster summary 自动生成。
- [ ] 综述提纲自动生成。

## 验证

- [x] 运行 `npm run lint`。
- [x] 运行 `npm run build`。
- [ ] 浏览器桌面视口人工检查。
- [ ] 浏览器移动视口人工检查。
- [x] 将 `src/db/active.json` 导入 SQLite。
