---
title: "核心订单"
description: "定义 Customer、Order 和 Product——咖啡业务的基础实体——并用关系将它们连接起来。"
---

## 基础

每个商业系统都始于三个核心概念：

- **Customer**——谁在购买？
- **Order**——发生了什么交易？
- **Product**——购买了什么东西？

这三个实体类型构成了 Fourth Coffee 本体的核心。我们之后添加的一切都会与它们相连。

## 定义实体

### Customer

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `customerId` | string | ✓ |
| `name` | string | |
| `email` | string | |
| `loyaltyTier` | enum (Bronze, Silver, Gold, Platinum) | |
| `joinDate` | date | |
| `totalSpend` | decimal (USD) | |

`customerId` 唯一标识每位客户。`loyaltyTier` 使用枚举将取值限制为有效的等级——从而避免下游分析中的数据质量问题。

### Order

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `orderId` | string | ✓ |
| `timestamp` | datetime | |
| `total` | decimal (USD) | |
| `status` | enum (Pending, Preparing, Ready, Completed, Cancelled) | |
| `paymentMethod` | enum (Card, Cash, Mobile, Gift Card) | |

### Product

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `productId` | string | ✓ |
| `name` | string | |
| `category` | enum (Espresso, Brewed, Cold Brew, Tea, Food, Merchandise) | |
| `price` | decimal (USD) | |
| `origin` | string | |
| `isOrganic` | boolean | |

`isOrganic` 标志是布尔值——在后续的过滤与合规查询中很有用。

## 用关系连接

实体本身只是一些孤立的表。**关系**将它们变成图：

- **places**——`Customer` → `Order`（一对多）
  每位客户可以下达多个订单，但每个订单只属于一位客户。

- **contains**——`Order` → `Product`（多对多）
  一个订单可以包含多个产品，而一个产品也可以出现在多个订单中。

## 目前的图

<ontology-embed id="official/cosmic-coffee-step-1" height="350px"></ontology-embed>

*三个实体，两个关系。这就是其他一切所构建的基础。*

## 我们学到了什么

- 每个实体都需要一个**标识符属性**——唯一键
- **枚举属性**将取值限制为有效选项
- **布尔属性**支持简单的过滤
- **基数**（一对多 vs 多对多）决定实体之间如何关联

```quiz
Q: 为什么 Order 与 Product 之间的 "contains" 关系被设为多对多而不是一对多？
- 每个订单只能有一个产品
- 产品一次只能出现在一个订单中
- 一个订单可以包含多个产品，同时一个产品也可以出现在多个订单中 [correct]
- 多对多始终是默认的关系类型
> 一个订单通常包含多个产品（一杯拿铁、一块玛芬、一袋咖啡豆），而每个产品也会出现在许多不同的订单中——这种双向的多重性要求使用多对多。
```

接下来，我们将添加 Store，以追踪订单在何处处理。
