---
title: 果园基础
description: 定义 Grower、Farm、Plot 与 FruitVariety——捕捉 Zava 多产地采购模式的四个实体。
---

## Zava 的数据从哪里开始

Zava 从合作生产商网络中采购高端水果。在谈论质量、运输或零售订单之前，我们需要一套词汇来描述**谁在什么地方种什么**。

四个实体捕捉这一点：

- **Grower**——合作公司（例如 *Finca La Marina S.L.*）。
- **Farm**——种植商拥有或经营的地理场地。
- **Plot**——农场内受管理的地块，种植单一品种。
- **FruitVariety**——商业品种（例如 *Nadorcott* 柑橘、*Sekoya Pop* 蓝莓）。

## 实体

### Grower

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `growerId` | string | ✓ |
| `name` | string | |
| `country` | string | |
| `partnerSince` | date | |
| `isMasterGrower` | boolean | |

`isMasterGrower` 标记 Zava 的战略性长期合作伙伴。

### Farm

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `farmId` | string | ✓ |
| `name` | string | |
| `country` | string | |
| `region` | string | |
| `hectares` | decimal (ha) | |

### Plot

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `plotId` | string | ✓ |
| `hectares` | decimal (ha) | |
| `plantingYear` | integer | |

### FruitVariety

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `varietyId` | string | ✓ |
| `commercialName` | string | |
| `category` | string | |
| `shelfLifeDays` | integer (days) | |

## 关系

| 从 | 动词 | 到 | 基数 |
|---|---|---|---|
| Grower | owns | Farm | one-to-many |
| Farm | contains | Plot | one-to-many |
| Plot | grows | FruitVariety | many-to-one |

`Grower → Farm → Plot → FruitVariety` 这条链使**端到端可追溯性**成为可能：从货架上的一颗水果，一路回溯到它来自的确切地块。

## 目前的图

<ontology-embed id="official/zava-grove-to-shelf-step-1" height="380px"></ontology-embed>

*四个实体和三个关系已经足以回答诸如"Zava 从西班牙采购了多少公顷的 Nadorcott 柑橘？"这样的问题。*

```quiz
Q: 在 Zava 的模型中，为什么 `Plot` 是独立于 `Farm` 的实体，而不是 `Farm` 的一个属性？
- 这样能让图看起来更密集
- 一个农场可以拥有多个地块，每个地块种植不同品种，而可追溯性要求在批次层级具备地块身份 [correct]
- 地块的所有者与农场不同
- 这是 RDF 的要求
> 地块之所以是一等公民，是因为一个农场通常并排种植多个品种，而 Zava 需要把每个采收批次追溯到具体地块——而不只是农场。
```

接下来，我们将加入**采收事件**和著名的**四阶段质量检查**。
