---
title: 库存与需求
description: 添加 Inventory、Forecast 和 DemandSignal，跨仓库和区域跟踪库存水平并预测未来需求。
---

## 从事务到规划

步骤 1–4 对**已经发生**的事情建模——订单、货运、交付。现在我们添加表示**正在发生**（库存水平、需求信号）和**将要发生**（预测）的实体。这正是本体真正大放异彩的地方：把历史、实时和预测数据统一在一个模型之下。

## Inventory

每个仓库的库存水平：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `inventoryId` | string | ✓ |
| `stockLevel` | integer | |
| `reorderPoint` | integer | |

`reorderPoint` 表示低于该阈值就应订购新库存——这是供应链管理的关键指标。

## Forecast

产品的预测需求：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `forecastId` | string | ✓ |
| `forecastDate` | date | |
| `predictedDemand` | integer | |

## DemandSignal

客户需求的实时指标——搜索趋势、社交媒体提及、天气模式：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `signalId` | string | ✓ |
| `signalDate` | datetime | |
| `signalStrength` | decimal | |

## 新关系

五个新关系把库存和需求连接到现有实体：

- **InventoryForProduct**——`Inventory` → `Product`（多对一）
  特定产品的库存水平。

- **InventoryAtWarehouse**——`Inventory` → `Warehouse`（多对一）
  库存存放的位置。结合 InventoryForProduct，这创建了交叉点："Product X 在 Warehouse Y 有多少？"

- **ForecastForProduct**——`Forecast` → `Product`（多对一）
  特定产品的预测需求。

- **DemandSignalForProduct**——`DemandSignal` → `Product`（多对一）
  产品的实时需求指标。

- **DemandSignalInRegion**——`DemandSignal` → `Region`（多对一）
  需求信号的来源地。

## 跨源统一

在真实的 Fabric IQ 部署中，这些实体可能来自非常不同的源：

| 实体 | 典型来源 |
|---|---|
| Inventory | Eventhouse（实时更新） |
| Forecast | Lakehouse（批量 ML 预测） |
| DemandSignal | Eventhouse（流式数据） |
| Product | 同时来自 Lakehouse（目录）和 Eventhouse（折扣） |

本体**把所有这些统一**在一个连接图中。像"对于西南地区有高需求信号的产品，附近仓库的当前库存是多少？"这样的查询会无缝地穿越所有源。

## 步骤 5 的图

<ontology-embed id="official/iq-lab-retail-step-5" diff="official/iq-lab-retail-step-4" height="450px"></ontology-embed>

*十三个实体类型。Inventory 把 Product 连接到 Warehouse。DemandSignal 把 Product 连接到 Region。图现在跨越商务、物流和规划领域。*

## 我们学到了什么

- 本体可以统一**历史、实时和预测**数据
- **Inventory** 是典型的交叉实体——它位于 Product 和 Warehouse 之间
- **DemandSignal** 同时连接到 Product 和 Region，支持跨维度分析
- 跨源统一是核心价值主张——一个模型，多个数据引擎

```quiz
Q: 为什么 Inventory 被称为"交叉实体"？
- 它存储的数据比其他实体更多
- 它位于 Product 和 Warehouse 之间，表示特定产品在特定地点的库存 [correct]
- 它在本体中拥有最多的关系
- 它是唯一来自 Eventhouse 的实体
> Inventory 交叉了 Product 和 Warehouse——每条库存记录都回答"Product X 在 Warehouse Y 有多少？"，使其成为典型的交叉（或连接）实体。
```

再进一步：我们将添加 Promotion 和 Return 来完善全貌。
