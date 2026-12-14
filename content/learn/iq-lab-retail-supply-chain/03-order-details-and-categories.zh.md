---
title: 订单明细与类别
description: 添加 OrderLine 作为 Order 与 Product 之间的连接实体，并引入 ProductCategory 进行分组。
---

## 多对多的问题

在步骤 1 中，我们用多对多关系把 Order 直接连接到 Product。对于"这个订单包含哪些产品？"这类简单查询来说这没问题——但**数量**和**行总额**怎么办？

直接的多对多关系无法携带属性。如果客户 A 订购了 3 件产品 X，而客户 B 订购了 1 件，数量存放在哪里？不在 Order 上（它包含多个产品），也不在 Product 上（它出现在多个订单中）。

## 连接实体模式

解决方案是一个**连接实体**——一种位于另外两个实体之间并携带每次关联属性的实体类型：

**OrderLine** 把 Order 连接到 Product，并保存：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `orderLineId` | string | ✓ |
| `quantity` | integer | |
| `lineTotal` | decimal (USD) | |

### 新关系

- **OrderHasLineItem**——`Order` → `OrderLine`（一对多）
  每个订单有一个或多个行项目。

- **OrderLineReferencesProduct**——`OrderLine` → `Product`（多对一）
  每个行项目恰好引用一个产品。

现在的遍历是：`Order` → `OrderLine` → `Product`，每个行项目都携带自己的 `quantity` 和 `lineTotal`。

> **设计模式：** 每当多对多关系需要属性（数量、价格、日期）时，就引入一个连接实体。这相当于关系数据库中关联表在本体中的对应物。

## 用类别组织

产品很少孤立存在——它们属于**类别**，如"冷冻食品"、"家居"或"电子产品"。添加 ProductCategory 实体可以让我们对产品分组，并回答"哪个类别的退货最多？"这样的问题。

**ProductCategory**：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `categoryId` | string | ✓ |
| `categoryName` | string | |

### 新关系

- **ProductInCategory**——`Product` → `ProductCategory`（多对一）
  每个产品恰好属于一个类别。

## 步骤 2 的图

<ontology-embed id="official/iq-lab-retail-step-2" diff="official/iq-lab-retail-step-1" height="400px"></ontology-embed>

*五个实体类型由五个关系连接。OrderLine 充当 Order 与 Product 之间的桥梁，携带数量数据。ProductCategory 对产品分组。*

## 我们学到了什么

- **连接实体**解决了多对多关系的属性问题
- 当关系需要自己的数据时，把它建模为实体
- **层级**（Product → ProductCategory）支持上卷查询
- 图在不断增长——每个新实体都连接到已有实体

```quiz
Q: 什么时候应该引入连接实体（如 OrderLine）而不是直接关系？
- 当你有超过三个实体类型时
- 当两个实体之间的关系需要自己的属性时 [correct]
- 当两个实体类型都有标识符属性时
- 当实体位于不同的命名空间中时
> 当多对多关系需要携带自己的数据（如数量或行总额）时，就需要连接实体。直接关系无法保存属性。
```

接下来，我们将用 Region 和 Store 添加地理结构。
