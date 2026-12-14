---
title: 为本体目录做贡献
description: 如何与社区分享你的本体——派生、添加 RDF 与元数据、提交拉取请求，并看到它发布在本体目录中。
---

## 社区本体目录

Ontology Playground 包含一个本体[目录](#/catalogue)——有些由项目团队维护（“官方”），其他由社区贡献。任何人都可以通过打开拉取请求来提交本体。

## 两种贡献方式

### 选项 A：从设计器一键创建拉取请求

最快的贡献方式：

1. 打开[设计器](#/designer)并构建你的本体（或加载现有的本体）
2. 点击工具栏中的**提交到本体目录**
3. 填写元数据：名称、描述、类别和标签
4. 使用 GitHub 登录（设备流——不存储密码）
5. 工具会自动派生仓库、创建分支、提交你的 RDF 和元数据，并打开一个拉取请求

就是这样。CI 流水线会验证你的 RDF、检查元数据模式并运行测试。维护者会审查并合并。

### 选项 B：手动拉取请求

如果你更喜欢直接使用 Git：

1. 在 GitHub 上**派生**仓库
2. 在 `catalogue/community/<your-github-username>/<ontology-slug>/` 下创建目录
3. 添加两个文件：
   - `ontology.rdf`——你的 RDF/OWL 文件
   - `metadata.json`——描述你的本体

## 元数据格式

```json
{
  "name": "Library System",
  "description": "A public library with books, authors, members, and loans.",
  "icon": "📚",
  "category": "education",
  "tags": ["library", "books", "lending"],
  "author": "your-github-username"
}
```

| 字段 | 必填 | 描述 |
|-------|----------|-------------|
| `name` | 是 | 本体目录中的显示名称 |
| `description` | 是 | 一句话摘要 |
| `category` | 是 | 以下之一：`retail`、`healthcare`、`finance`、`manufacturing`、`education`、`technology`、`general` |
| `icon` | 否 | 卡片上使用的单个 emoji |
| `tags` | 否 | 供搜索使用的小写关键词数组 |
| `author` | 否 | GitHub 用户名（由一键流程自动填写） |

## 验证规则

你的拉取请求会自动根据以下规则进行验证：

- **有效的 RDF/OWL**——必须能无错误地解析
- **往返保真**——`parse(serialize(ontology))` 必须产生等价的输出
- **元数据模式**——所有必填字段都存在，类别有效
- **目录命名**——只能使用小写字母数字、连字符和下划线
- **无符号链接**——出于安全考虑，本体目录中的符号链接会被拒绝

## 合并后会发生什么？

一旦合并，构建流水线会：

1. 运行 `npm run catalogue:build`——将所有 RDF 文件编译到 `catalogue.json`
2. 部署更新后的站点——你的本体会出现在[画廊](#/catalogue)中
3. 它立即可用于嵌入、深度链接和在 Playground 中加载

<ontology-embed id="official/university" height="400px"></ontology-embed>

*University System 本体是官方本体目录条目之一。社区贡献遵循相同的格式——你的本体在画廊中会看起来和这个一样。*

## 顺利通过审查的提示

- **写好描述**——说明你的本体为哪个领域建模，以及面向谁
- **添加有意义的标签**——帮助用户在搜索中找到你的本体
- **在本地测试**——推送前运行 `npm run validate -- catalogue/community/<you>/<slug>/ontology.rdf`
- **保持聚焦**——一个范围明确、包含 3-8 个实体类型的本体，比一个包含 30 多个实体类型的庞杂本体更有用

## 关键要点

- 任何人都可以通过一键拉取请求流程或手动拉取请求贡献本体
- 每次提交都需要一个 RDF 文件和一个 `metadata.json`
- CI 会自动验证你的 RDF——在审查前修复任何错误
- 合并后的本体在部署后立即出现在实时本体目录中

```quiz
Q: 每个本体目录贡献必须包含哪两个文件？
- ontology.json 和 README.md
- schema.rdf 和 config.yaml
- ontology.rdf 和 metadata.json [correct]
- index.html 和 style.css
> 每个本体目录条目都需要一个 ontology.rdf 文件（RDF/OWL 本体）和一个 metadata.json 文件（用于本体目录列表的名称、描述、类别和标签）。
```
