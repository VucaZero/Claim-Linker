# Data Input Interface

当前导入接口是项目级 JSON，而不是单个裸 paper 对象。最外层必须包含：

- `papers`
- `claims`
- `evidences`
- `links`
- `clusters`

如果只描述一篇文章，保持同一个结构，但 `papers` 里只放 1 个 paper。该文章下的观点写入 `claims`，证据写入 `evidences`，观点关系写入 `links`。

`links` 是观点拓扑图的核心输入。跨论文关联通过 `source_id` 和 `target_id` 指向不同 `paper_id` 下的 claim 来表达。

模板文件：

- `input-template.json`
