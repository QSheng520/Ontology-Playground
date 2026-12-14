---
title: 核心市场
description: 定义 Buyer、Product 和 Order——支撑任何电子商务平台的基础实体。
---

## 购买流程

每个市场都围绕三个概念：

- **Buyer**——谁在购买？
- **Product**——卖的是什么？
- **Order**——完成的交易是什么？

这三个实体刻画了核心购买流程。我们后续添加的一切都是对这一基础的丰富。

## 定义实体

### Buyer

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `buyerId` | string | ✓ |
| `email` | string | |
| `memberSince` | date | |
| `loyaltyTier` | string | |
| `totalSpent` | decimal (USD) | |

与实体零售客户不同，电子商务买家始终有 `email` 作为主要联系方式。`totalSpent` 属性支持终身价值细分。

### Product

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `sku` | string | ✓ |
| `name` | string | |
| `category` | string | |
| `price` | decimal (USD) | |
| `stockQty` | integer | |

这里的标识符是 `sku`（Stock Keeping Unit，库存单位）——电子商务中的标准商品标识符。`stockQty` 属性跟踪实时库存。

### Order

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `orderId` | string | ✓ |
| `orderDate` | datetime | |
| `status` | string | |
| `total` | decimal (USD) | |
| `shippingMethod` | string | |

## 关系

- **places** —— `Buyer` → `Order`（一对多）
  一个买家可以随时间下许多订单。

- **includes** —— `Order` → `Product`（多对多）
  一个订单可以包含多个商品，而每个商品会出现在许多订单中。

## 目前的图

<ontology-embed id="official/ecommerce-step-1" height="350px"></ontology-embed>

*Buyer、Product 和 Order 通过购买流程关系连接在一起。*

## 我们学到了什么

- **SKU** 是电子商务商品的标准标识符
- 整数属性 `stockQty` 支持库存查询
- 基本的购买流程（Buyer → Order → Product）是任何市场的骨干

```quiz
Q: 为什么用 "sku" 而不是 "productId" 作为 Product 的标识符？
- SKU 输入起来更短
- SKU（Stock Keeping Unit，库存单位）是电子商务和零售系统中的标准商品标识符 [correct]
- productId 会造成命名冲突
- SKU 始终是数值
> SKU 代表 Stock Keeping Unit——它是库存管理、仓储和电子商务系统中用于唯一标识每个商品的行业标准标识符。
```

接下来，我们将添加 Shopping Cart，对购买前的体验进行建模。
