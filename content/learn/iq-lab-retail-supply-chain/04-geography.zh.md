---
title: 地理位置
description: 对 Region 和 Store 建模以添加地理结构——订单在哪里履约，门店位于何处。
---

## 添加位置上下文

商务不会发生在真空中——它发生在**地点**。添加地理实体让我们能回答这样的问题：

- "西南地区的总销售额是多少？"
- "东北地区哪些门店的订单量在下降？"
- "西南地区是否需要冷链物流？"

## Region

区域代表包含门店和仓库的广泛地理区域：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `regionId` | string | ✓ |
| `regionName` | string | |
| `timezone` | string | |
| `coldChainRequired` | boolean | |

`coldChainRequired` 属性是**布尔属性**的一个很好的例子——它把一条是/否业务规则（该区域是否需要冷藏运输？）捕捉为可查询的属性，而不是埋在文档里。

## Store

门店是客户下达订单的实体零售地点：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `storeId` | string | ✓ |
| `storeName` | string | |
| `address` | string | |

## 新关系

- **OrderFulfilledToRegion**——`Order` → `Region`（多对一）
  每个订单在一个区域履约。这支持区域销售分析。

- **StoreInRegion**——`Store` → `Region`（多对一）
  每个门店属于一个区域。结合订单关系，这创建了两条通往 Region 的路径——对不同的分析视角很有用。

## 地理层级

注意这个模式：**Store** → **Region** 形成一个**地理层级**。在更详细的本体中，你可能会添加 City、State 或 Country 层级。关键原则是：

> 层级中的每一级通过多对一关系连接到下一级。这支持自动上卷：门店级数据聚合为区域级总计。

## 步骤 3 的图

<ontology-embed id="official/iq-lab-retail-step-3" diff="official/iq-lab-retail-step-2" height="400px"></ontology-embed>

*七个实体类型。Region 和 Store 添加了地理上下文。注意 Order 现在同时连接到 Customer（谁购买）和 Region（在哪里履约）。*

## 我们学到了什么

- **地理实体**支持基于位置的分析
- **布尔属性**（如 `coldChainRequired`）捕捉业务规则
- **层级**允许数据从细粒度上卷到聚合
- 一个实体可以与不同实体有多个关系——Order 连接到 Customer、Product（通过 OrderLine）和 Region

```quiz
Q: 为什么把 Region 建模为单独实体，而不是在 Store 上添加一个"region"文本属性会更有用？
- 它节省存储空间
- 它支持上卷查询，并让地理数据保持单一事实来源 [correct]
- 它让本体图看起来更美观
- Fabric IQ 要求这样做
> 把 Region 建模为单独实体会创建层级：Store → Region。这让 IQ 能按区域聚合数据（"东北地区的总销售额"），并确保区域元数据只定义一次，而不是在每个门店中重复。
```

接下来，我们将对订单实际如何交付建模。
