---
title: 零售履约
description: 加入 RetailDC、Store 与 Order，把 Zava 的供应链连接到零售合作伙伴与收入。
---

## 供应链与收银台交汇之处

上一步止于运输途中的一批货物。这一步为接收方赋予面孔：哪家零售连锁、哪个配送中心、哪些门店、哪些订单。

三个新实体补全 Zava 的商业侧：

- **RetailDC**——零售商接收 Zava 货运的配送中心。
- **Store**——零售商的门店，由某个配送中心供货。
- **Order**——门店针对特定水果品种下达的采购订单。

## 实体

### RetailDC

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `dcId` | string | ✓ |
| `name` | string | |
| `country` | string | |
| `city` | string | |
| `retailerCode` | string | |

### Store

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `storeId` | string | ✓ |
| `name` | string | |
| `retailerName` | string | |
| `country` | string | |
| `city` | string | |

### Order

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `orderId` | string | ✓ |
| `kilograms` | decimal (kg) | |
| `orderDate` | date | |
| `deliveryDate` | date | |
| `status` | string | |
| `unitPriceEur` | decimal (EUR) | |

## 新增关系

| 从 | 动词 | 到 | 基数 |
|---|---|---|---|
| Shipment | deliveredTo | RetailDC | many-to-one |
| RetailDC | supplies | Store | one-to-many |
| Store | places | Order | one-to-many |
| Order | forVariety | FruitVariety | many-to-one |

## 现在冷链超标查询可以闭环了

回顾第 3 步的超标问题。有了零售层，完整遍历是：

```
ColdChainSensor[breach]
   → Shipment
   → HarvestLot ─ ofVariety → FruitVariety
   → Shipment
   → RetailDC
   → Store
   → Order[forVariety = same variety, status = open]
```

Fabric IQ 的 Data Agent 现在可以用业务语言回答客户影响问题：

> *"对于运输单 SH-2026-04812 的冷链超标，哪些零售订单面临风险，收入敞口（kg × unitPriceEur）是多少？"*

## 目前的图

<ontology-embed id="official/zava-grove-to-shelf-step-4" diff="official/zava-grove-to-shelf-step-3" height="480px"></ontology-embed>

*十一个实体。零售分支（RetailDC → Store → Order）通过 `Order forVariety FruitVariety` 直接接入 FruitVariety 枢纽，闭合了从果园到货架的路径。*

```quiz
Q: 在超标查询中，为什么我们*除了* `Shipment carries HarvestLot ofVariety FruitVariety` 之外还需要 `Order forVariety FruitVariety`？
- Fabric IQ 要求冗余
- 它让我们把受影响的批次与*同一品种的未结订单*匹配起来，因为订单是按品种而不是按具体批次下达的 [correct]
- 它只是为了可视化
- 没有它，图就是断开的
> 零售商按品种下单，而不是按批次下单。要知道某个批次的超标*影响了哪些订单*，我们需要将其品种与 `Order.forVariety` 交叉引用。没有这条链接，图只会告诉我们运输单有风险，而不会告诉我们哪些未结订单受影响。
```

最后一个实体——让模型在 Zava 的企业社会责任叙事中大放异彩的计划。
