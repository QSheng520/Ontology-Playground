---
title: "添加门店"
description: "将 Store 位置引入本体，并把订单连接到处理它们的门店。"
---

## 订单发生在哪里

到目前为止，我们知道*谁*订购了*什么*——但不知道*在哪里*。Fourth Coffee 在多座城市经营门店，每个订单都在特定门店处理。

添加 **Store** 实体让我们能够回答基于位置的问题，例如：
- “哪家门店的订单最多？”
- “每个城市的平均订单金额是多少？”
- “根据订单量，哪些门店需要更多员工？”

## Store 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `storeId` | string | ✓ |
| `name` | string | |
| `city` | string | |
| `state` | string | |
| `openDate` | date | |
| `capacity` | integer | |

`capacity` 属性（座位容量）是**整数**——适合运营规划。`city` 和 `state` 属性提供地理背景，而无需引入完整地址层级的复杂性。

## 新关系

- **processedAt**——`Order` → `Store`（多对一）
  每个订单恰好在唯一一家门店处理，但一家门店会处理许多订单。

> **设计说明：**这是一个多对一关系。许多订单映射到一家门店。这是“属于”或“发生于”类关系最常见的基数模式。

## 不断增长的图

<ontology-embed id="official/cosmic-coffee-step-2" diff="official/cosmic-coffee-step-1" height="400px"></ontology-embed>

*Store 通过 processedAt 关系加入图中。diff 视图会高亮自步骤 1 以来新增的内容。*

## 我们学到了什么

- **多对一关系**用于建模“属于”或“位于”模式
- **整数属性**很适合可计数的量（容量、楼层、座位）
- 添加一个实体就能开启整类基于位置的查询
- `diff` 视图精确展示变化之处——让追踪本体演进变得轻松

```quiz
Q: Order 与 Store 之间的 "processedAt" 关系应具有什么基数？
- 一对一——每家门店恰好有一个订单
- 一对多——每个订单在多家门店处理
- 多对一——许多订单在同一家门店处理 [correct]
- 多对多——订单可以同时在多家门店处理
> 每个订单恰好在唯一一家门店位置处理，但一家门店一天中会处理许多订单。从 Order 的视角看，这是多对一。
```

接下来，我们将用 Supplier 和 Shipment 完成供应链。
