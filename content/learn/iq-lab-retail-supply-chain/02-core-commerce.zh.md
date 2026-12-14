---
title: 核心商务
description: 定义 Customer、Order 和 Product——任何零售本体的三个基础实体——并用关系把它们连接起来。
---

## 基础

每个零售系统都从三个核心概念开始：

- **Customer**——谁在购买？
- **Order**——发生了什么交易？
- **Product**——购买了什么？

这三个实体类型构成了本体的核心。我们在后续步骤中添加的其他一切都连接回它们。

## 定义实体类型

每个实体类型需要：

1. 一个**名称**——单数、具描述性（例如 `Customer`，而不是 `Customers` 或 `tbl_cust`）
2. 一个**标识符属性**——每个实例的唯一键
3. **属性**——描述每个实例的特征

### Customer

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `customerId` | string | ✓ |
| `name` | string | |
| `email` | string | |
| `loyaltyTier` | string | |
| `lifetimeValue` | decimal (USD) | |

`customerId` 唯一标识每个客户。像 `loyaltyTier` 和 `lifetimeValue` 这样的属性是具业务含义的名称，它们映射到源数据库中可能晦涩的列名。

### Order

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `orderId` | string | ✓ |
| `orderDate` | datetime | |
| `status` | string | |
| `totalAmount` | decimal (USD) | |

### Product

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `productId` | string | ✓ |
| `name` | string | |
| `unitCost` | decimal (USD) | |
| `discountPercent` | decimal (%) | |

## 用关系连接

实体本身只是孤立的表。**关系**将它们变成连接的图：

- **OrderPlacedByCustomer**——`Order` → `Customer`（多对一）
  每个订单恰好由一个客户下达，但一个客户可以下达多个订单。

- **OrderContainsProduct**——`Order` → `Product`（多对多）
  一个订单可以包含多个产品，一个产品也可以出现在多个订单中。

### 基数很重要

基数告诉系统如何计数和聚合：

| 基数 | 含义 | 示例 |
|---|---|---|
| 一对一 | 两侧都恰好一个 | Employee → Badge |
| 一对多 | 一个父级，多个子级 | Customer → Orders |
| 多对一 | 多个子级，一个父级 | Orders → Customer |
| 多对多 | 无限制 | Orders ↔ Products |

选择正确的基数可确保像"每个客户下了多少订单？"这样的查询返回正确的计数。

## 目前的图

仅用三个实体和两个关系，我们就已经有了一个连接的图：

<ontology-embed id="official/iq-lab-retail-step-1" height="350px"></ontology-embed>

*Customer、Order 和 Product 由两个关系连接。这是其他一切所构建于其上的基础。*

## 我们学到了什么

- 每个实体类型都需要一个标识符属性
- 使用具业务含义的名称，而不是内部列名
- 关系具有基数，会影响数据的计数方式
- 即使只有三个实体也能创建有用的连接图

```quiz
Q: 一个 Customer 可以下达多个 Order，但每个 Order 只属于一个 Customer。这是什么基数？
- 一对一
- 多对多
- 一对多 [correct]
- 多对一
> 从 Customer 的角度看，这是一对多：一个客户可以有多个订单。从 Order 的角度看则是多对一。该关系被定义为 Customer → Order，基数为一对多。
```

接下来，我们将为订单添加明细，并把产品组织到类别中。
