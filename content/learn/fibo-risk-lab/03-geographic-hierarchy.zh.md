---
title: 第 2 步：地理层级
description: 添加带有灾害区域标记的地区、国家和司法管辖区，用于地理集中度分析。
---

## 风险所在之处

行业分类告诉你投资组合暴露于*哪些*行业。地理层级则告诉你*在哪里*。集中在佛罗里达的投资组合与集中在加利福尼亚的投资组合面临不同的风险——飓风对比地震和野火。

在这一步中，我们添加三个实体，以逐渐精细的粒度对地理位置建模，并充实以自然灾害标记。

## 新增实体类型

### Region

大陆或宏观经济区域——“北美”、“欧洲”、“亚太”。

| 属性 | 类型 | 说明 |
|---|---|---|
| `regionCode` | string | 标识符 |
| `regionName` | string | 显示名称 |
| `description` | string | 地区描述 |
| `disasterProfile` | string | 该地区的主要灾害类型 |

### Country

具有经济和监管属性的民族国家。

| 属性 | 类型 | 说明 |
|---|---|---|
| `countryCode` | string | 标识符（ISO 国家代码） |
| `countryName` | string | 显示名称 |
| `economicZone` | string | 经济分类（例如 "developed"、"emerging"） |
| `currency` | string | 国家货币代码 |
| `regulatoryFramework` | string | 主要银行监管机构 |

### Jurisdiction

具有布尔型灾害区域标记的次国家级司法管辖区（州、省）。

| 属性 | 类型 | 说明 |
|---|---|---|
| `code` | string | 标识符（例如 "FL"、"CA"） |
| `name` | string | 显示名称 |
| `hurricaneZone` | boolean | 是否暴露于飓风风险 |
| `floodZone` | boolean | 是否暴露于洪水风险 |
| `earthquakeZone` | boolean | 是否暴露于地震风险 |
| `wildfireZone` | boolean | 是否暴露于野火风险 |
| `coastal` | boolean | 是否为沿海司法管辖区 |
| `latitude` | decimal | 地理纬度 |
| `longitude` | decimal | 地理经度 |

## 新增关系

- **inCountry**：`Jurisdiction` → `Country`（`many-to-one`）——每个司法管辖区属于一个国家
- **inRegion**：`Jurisdiction` → `Region`（`many-to-one`）——每个司法管辖区映射到一个地理区域

## 设计模式：布尔风险标记

注意，Jurisdiction 使用**布尔标记**而不是单一的 "riskType" 枚举。这是有意为之——一个司法管辖区可以同时处于多个灾害区域。佛罗里达既是 `hurricaneZone` 又是 `floodZone`。加利福尼亚既是 `earthquakeZone` 又是 `wildfireZone`。

这种模式支持精确过滤：

- “显示所有同时满足 `hurricaneZone = true` 且 `coastal = true` 的司法管辖区”
- “我们在 `earthquakeZone` 司法管辖区中的总敞口是多少？”

## 两个独立的层级

此时模型有两个独立的子图：

1. **行业**：Sector ← Subsector ← IndustryGroup
2. **地理**：Region ← Country（经由 Jurisdiction）以及 Region ← Jurisdiction

这些将在后续步骤中添加贷款产品和监管限额时连接起来。

## 第 2 步图（相对第 1 步的差异）

<ontology-embed id="official/fibo-risk-step-2" diff="official/fibo-risk-step-1" height="400px"></ontology-embed>

*三个新实体（高亮显示）添加了地理维度。注意这两个独立的子图——它们将在第 3 步中连接。*

```quiz
Q: 为什么 Jurisdiction 使用布尔标记而不是单一的 riskType 属性？
- 布尔标记更容易存储在数据库中
- 一个司法管辖区可以同时处于多个灾害区域，单一枚举无法表示这一点 [correct]
- 布尔标记在图可视化中渲染效果更好
- FIBO 要求所有分类器都使用布尔属性
> 一个司法管辖区可以同时面临多种自然灾害风险。佛罗里达既易受飓风侵袭又易受洪水侵袭。布尔标记允许精确的多维过滤，这对于诸如“飓风区 AND 沿海 AND 洪水区”的复合风险查询至关重要。
```
