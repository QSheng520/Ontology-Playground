---
title: 完整平台
description: 添加 Review，闭合买家反馈闭环，完成电子商务本体。
---

## 闭合反馈闭环

电子商务拼图的最后一块是**客户评价**。评价把买家连接回商品，形成一个影响未来购买的反馈闭环。

## Review 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `reviewId` | string | ✓ |
| `rating` | integer | |
| `title` | string | |
| `body` | string | |
| `verified` | boolean | |

`verified` 布尔值表示评价者是否真的购买了该商品——这是对其他买家和分析而言至关重要的信任信号。

## 新关系

- **writes** —— `Buyer` → `Review`（一对多）
  一个买家可以随时间撰写许多评价。

- **reviews** —— `Review` → `Product`（多对一）
  每条评价只针对一个商品，但一个商品可以有许多评价。

> **反馈闭环：** 路径 `Buyer → writes → Review → reviews → Product` 形成了一条回到 Product 的环——买家消费商品，然后对它们进行评价，从而影响其他买家。

## 完整的图

<ontology-embed id="official/ecommerce-step-3" diff="official/ecommerce-step-2" height="500px"></ontology-embed>

*完整的电子商务本体：5 个实体、6 个关系。Review 闭合了买家反馈闭环。*

## 完整模型能实现什么

| 问题 | 图路径 |
|---|---|
| 哪些商品拥有评分最高的已验证评价？ | Review (verified=true) → Product |
| 哪些买家的购物车是满的却没有订单？ | Buyer → Cart (itemCount > 0) 且没有 Buyer → Order |
| 某个类别中商品的平均评分是多少？ | Review → Product（按 category 分组） |
| 哪些忠诚买家撰写的评价最多？ | Buyer (loyaltyTier=Gold) → Review（计数） |

## GQL 查询示例

查找某人购物车中现有商品的已验证评价：

```gql
MATCH (b:Buyer)-[:has_cart]->(c:Cart)-[:contains]->(p:Product)<-[:reviews]-(r:Review)
WHERE r.verified = true
RETURN p.name, r.rating, r.title
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Buyer, Product, Order | 3 | 购买流程、SKU 标识符 |
| 2 | Shopping-Cart | 4 | 会话实体、一对一 |
| 3 | Review | 5 | 反馈闭环、已验证信任 |

## 关键要点

1. **会话实体**（Cart）记录进行中的状态
2. **一对一**关系对排他性归属建模
3. **布尔属性**（verified）支持基于信任的过滤
4. **反馈闭环**创建比线性链路更丰富的查询路径
5. 完整的图支持从浏览到评价的**漏斗分析**

```quiz
Q: 是什么让 Review 实体在这个本体中形成了一个“反馈闭环”？
- 它连接到图中的每一个其他实体
- 它创建了一条从 Buyer 回到 Product 的路径，这条路径与购买路径不同 [correct]
- 它拥有的属性比其他任何实体都多
- 它使用了一个布尔 verified 属性
> 没有 Review 时，从 Buyer 到 Product 的路径只能经过 Order。Review 创建了第二条路径——Buyer → Review → Product——形成一个环。这种双路径结构支持比较性查询（例如“买了但没有评价”对比“评价了但没有购买”）。
```

你已完成电子商务平台学习路径！从[本体目录](#/catalogue)加载任意步骤，即可交互式地探索它。
