---
title: 采收与质量
description: 加入 HarvestLot 与 QualityCheck，捕捉每一次可追溯的采收事件以及 Zava 的四阶段质量制度。
---

## 每一箱都有批次

当一块地完成采摘，从中收获的公斤数就成为一个 **HarvestLot**——即贯穿供应链其余环节的可追溯单元。之后的每一个事件（一次温度超标、一次零售退货、一次客户索赔）最终都指向某个 HarvestLot。

Zava 还执行**"四次质量控制"**——同一批次在四个不同阶段接受检查：田间、包装厂、目的地配送中心，最后是门店。每次检查都是一个独立的 `QualityCheck` 事件，带有自己的阶段编号。

## 实体

### HarvestLot

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `lotId` | string | ✓ |
| `harvestDate` | date | |
| `kilograms` | decimal (kg) | |
| `qcGrade` | string | |

### QualityCheck

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `checkId` | string | ✓ |
| `stage` | integer (1–4) | |
| `passed` | boolean | |
| `defectRate` | decimal (%) | |
| `checkedAt` | datetime | |

`stage` 字段让四阶段制度在语义层中变得明确：像*"哪些种植商总是无法通过第 3 阶段检查？"*这样的业务问题，如今只是一个直接的属性过滤。

## 新增关系

| 从 | 动词 | 到 | 基数 |
|---|---|---|---|
| HarvestLot | fromPlot | Plot | many-to-one |
| HarvestLot | ofVariety | FruitVariety | many-to-one |
| QualityCheck | checks | HarvestLot | many-to-one |

`ofVariety` 看似与 `fromPlot → grows → FruitVariety` 冗余，但它让关于运输中品种构成的查询少跳一步——更关键的是，它捕捉的是*采收时实际的*品种，而经过重植周期后，这可能与地块的名义品种不同。

## 目前的图

<ontology-embed id="official/zava-grove-to-shelf-step-2" diff="official/zava-grove-to-shelf-step-1" height="420px"></ontology-embed>

*六个实体。注意两个新的枢纽：HarvestLot 是血统锚点，QualityCheck 从侧面挂接到它上面。*

## 这一步解锁的业务问题

- *"过去 30 天里，哪些种植商的蓝莓质检不合格？"*
  → `QualityCheck[passed=false] → HarvestLot → Plot → Farm → Grower`，按 `ofVariety.category = "berry"` 过滤。
- *"按阶段和原产国划分，我们的质检通过率是多少？"*
  → 按 `QualityCheck.stage` 和 `HarvestLot → Plot → Farm.country` 分组。

```quiz
Q: 为什么 Zava 把 `QualityCheck` 建模为独立实体，而不是在 `HarvestLot` 上加四个布尔列（例如 `qc1Passed`、`qc2Passed`……）？
- RDF 不支持布尔值
- 建模为实体可以让每次检查携带自己的 `inspector`、`defectRate`、`checkedAt`，并允许我们按 `stage` 计数或筛选检查 [correct]
- 它能提升图渲染性能
- Fabric IQ 不支持布尔列
> 布尔值会抹掉检查员、时间戳和缺陷率。作为实体，QualityCheck 成为一等事件，可以聚合、过滤和关联——这正是回答"哪些种植商最常在第 3 阶段失败？"所需要的。
```

接下来，我们将把采收批次连接到业务的冷链侧。
