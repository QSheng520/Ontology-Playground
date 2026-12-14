---
title: 完整模型
description: 加入 SustainabilityProgram 闭合从果园到货架模型——12 个实体、13 个关系，可直接用于演示。
---

## 最后一个实体：可持续性

Zava 运营着一项种植商发展计划——内部代号 **Dreams**——合作农场可以自愿加入。该计划资助节水、公平薪酬和生物多样性倡议。如今这些数据存在于营销系统中，与供应链脱节。

一个实体和一个关系把它纳入模型：

### SustainabilityProgram

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `programId` | string | ✓ |
| `name` | string | |
| `focusArea` | string | |
| `startYear` | integer | |

### 新增关系

| 从 | 动词 | 到 | 基数 |
|---|---|---|---|
| Farm | participatesIn | SustainabilityProgram | many-to-many |

之所以是多对多，是因为一个农场可以加入多个计划（例如 *Dreams Water* 和 *Dreams Biodiversity*），而一个计划也会招募许多农场。

## 完整的图

<ontology-embed id="official/zava-grove-to-shelf-step-5" diff="official/zava-grove-to-shelf-step-4" height="520px"></ontology-embed>

*12 个实体，13 个关系。Zava 关心的每个业务领域现在都是由具名边连接的一等概念。*

## 这个模型在演示现场能解锁什么

五个问题，每一个过去都需要多系统、多天的投入，如今都能从同一个本体得到回答：

| 问题 | 路径 |
|---|---|
| *"给我看上一季度柑橘带来的收入，按零售连锁和原产国拆分。"* | `Order forVariety FruitVariety[category=citrus]`，按 `Store.retailerName` 和 `HarvestLot → Plot → Farm.country` 分组 |
| *"过去 30 天里，哪些种植商的蓝莓质检不合格？"* | `QualityCheck[passed=false] → HarvestLot[ofVariety.category=berry] → Plot → Farm ← owns ← Grower` |
| *"有哪些在途运输的温度高于其品种的安全阈值？"* | `Shipment monitoredBy ColdChainSensor[temperatureC > carries.harvestLot.ofVariety.maxStorageTempC]` |
| *"对于运输单 SH-2026-04812 的超标，哪些零售订单面临风险，收入敞口是多少？"* | `Shipment[id=SH-2026-04812] → RetailDC supplies Store places Order[forVariety = breached variety, status=open]`，然后汇总 `kilograms × unitPriceEur` |
| *"本季我们的浆果销量中有多大比例来自 Dreams 计划农场？"* | `HarvestLot[ofVariety.category=berry, harvestDate∈season]`，按 `fromPlot → Farm participatesIn SustainabilityProgram[name~"Dreams"]` 是否成立分组 |

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Grower, Farm, Plot, FruitVariety | 4 | 多产地采购、可追溯性锚点 |
| 2 | HarvestLot, QualityCheck | 6 | 血统事件、四阶段质检制度 |
| 3 | Shipment, ColdChainSensor | 8 | 枢纽实体、时间序列绑定 |
| 4 | RetailDC, Store, Order | 11 | 闭环到收入 |
| 5 | SustainabilityProgram | 12 | 多对多企业社会责任覆盖层 |

## 关键要点

1. **一套词汇横跨五个系统。** 农艺 ERP、包装厂质检应用、物联网事件库、零售 EDI 数据流和企业社会责任记录，都成为同一个 12 实体模型上的绑定。
2. **枢纽实体很重要。** `HarvestLot` 是血统枢纽。`Shipment` 是湖仓↔事件库枢纽。`FruitVariety` 是供应↔需求枢纽。
3. **时间序列遥测是一等公民。** `ColdChainSensor` 在本体中看起来与其他实体无异——底层存储选择（Eventhouse）对提问者不可见。
4. **可持续性不再是旁路电子表格。** 加入 `SustainabilityProgram` 后，企业社会责任问题与收入问题行驶在同一张图上。
5. **本体成为契约。** GQL 查询、Fabric Data Agent 提示和 Activator 规则都引用相同的实体与关系名称。

```quiz
Q: 在 Zava 的完整模型中，问题*"本季我们的浆果销量中有多大比例来自 Dreams 计划农场？"*需要哪条路径？
- Order → Store → RetailDC → Farm
- HarvestLot → Plot → Farm → SustainabilityProgram [correct]
- ColdChainSensor → Shipment → Farm → SustainabilityProgram
- FruitVariety → SustainabilityProgram
> 销量记录在 HarvestLot 上。要了解该批次是否来自 Dreams 计划农场，需沿 HarvestLot → fromPlot → Plot →（由……包含）Farm → participatesIn → SustainabilityProgram 行走，并按计划名称过滤。
```

你已完成 Zava 从果园到货架实验。在游乐场中打开[第 5 步本体](#/catalogue/official/zava-grove-to-shelf-step-5)，即可查询、扩展或导出它。
