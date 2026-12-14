---
title: 第 1 步：行业分类
description: 对经济层级建模——具有气候与周期性属性的 Sector、Subsector 和 IndustryGroup。
---

## 为什么要对行业分类？

银行需要理解其在各经济行业中的敞口。如果一个投资组合中 40% 的贷款流向建筑公司，住房市场的一次衰退就可能造成毁灭性打击。**NAICS**（北美行业分类系统）提供了一套标准分类法，FIBO 正是在其基础上构建的。

在这一步中，我们建模一个三层层级：Sector → Subsector → IndustryGroup，并充实以与风险相关的属性。

## 实体类型

### Sector

最宽泛的分类——想想“制造业”（Manufacturing）、“金融业”（Finance）、“医疗保健业”（Healthcare）。

| 属性 | 类型 | 说明 |
|---|---|---|
| `sectorCode` | string | 标识符（例如 "31-33"） |
| `sectorName` | string | 显示名称 |
| `description` | string | 该行业涵盖的内容 |

### Subsector

行业内的一个细分——即“制造业”中的“食品制造业”。

| 属性 | 类型 | 说明 |
|---|---|---|
| `subsectorCode` | string | 标识符（例如 "311"） |
| `subsectorName` | string | 显示名称 |

### IndustryGroup

最细粒度的层级，包含对投资组合分析至关重要的风险属性。

| 属性 | 类型 | 说明 |
|---|---|---|
| `naicsCode` | string | 标识符——官方 NAICS 代码 |
| `name` | string | 行业名称 |
| `cyclicality` | string | 对经济周期的敏感程度（例如 "high"、"low"、"counter-cyclical"） |
| `climateSensitivity` | string | 对气候事件的暴露程度（例如 "high"、"moderate"、"low"） |
| `essentialServices` | boolean | 该行业是否提供基本服务（更具韧性） |
| `description` | string | 行业描述 |

## 关系

- **partOfSector**：`Subsector` → `Sector`（`many-to-one`）——每个细分行业恰好属于一个行业
- **belongsToSubsector**：`IndustryGroup` → `Subsector`（`many-to-one`）——每个行业组都属于一个细分行业

这形成了一个严格的层级：`Sector` ← `Subsector` ← `IndustryGroup`

## 设计模式：分类层级

这是最常见的本体模式之一——一个**严格的树形层级**，其中每个子节点恰好有一个父节点。它支持：

- **上卷聚合**：对某个 Subsector 内所有 IndustryGroup 的贷款求和，得到该细分行业的敞口
- **下钻分析**：从 Sector 层级开始，下钻到 Subsector，再深入到具体的 IndustryGroup
- **风险属性继承**：如果一个 Sector 属于“周期性”，其所有子节点都会继承该风险背景

## 第 1 步图

<ontology-embed id="official/fibo-risk-step-1" height="340px"></ontology-embed>

*三个实体构成一个分类树——这是行业集中度分析的基础模式。*

```quiz
Q: 为什么 IndustryGroup 包含 climateSensitivity 属性？
- 用于追踪该行业的碳排放
- 用于支持按行业对飓风或野火等气候事件的暴露程度进行过滤的投资组合风险查询 [correct]
- 为了满足 ESG 报告要求
- 用于计算贷款的保险费
> climateSensitivity 属性让风险分析师能够识别贷款组合中哪些部分暴露于气候相关事件。结合地理数据（下一步），这可以实现强大的跨领域集中度查询。
```
