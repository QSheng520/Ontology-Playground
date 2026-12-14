---
title: 完整模型
description: 添加 Promotion 和 Return，完成包含 15 个实体的完整零售供应链本体——然后探索完整的图。
---

## 最后两个实体

最后两个实体类型补全了零售生命周期的闭环：

- **Promotion**——驱动销售的营销活动
- **Return**——被退回的商品，同时链接到订单和产品

## Promotion

针对特定产品的营销活动：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `promotionId` | string | ✓ |
| `promotionName` | string | |
| `isActivePromotion` | boolean | |

`isActivePromotion` 标志支持筛选当前活动——像"哪些活动促销与退货率高的产品相关联？"这样的问题会遍历 Promotion → Product ← Return。

## Return

退回并链接回订单和产品的商品：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `returnId` | string | ✓ |
| `returnDate` | date | |
| `reason` | string | |

## 新关系

三个最终关系：

- **PromotionForProduct**——`Promotion` → `Product`（多对一）
  促销针对哪个产品。

- **ReturnForOrder**——`Return` → `Order`（多对一）
  退货关联到哪个订单。

- **ReturnOfProduct**——`Return` → `Product`（多对一）
  退回了哪个产品。

## 完整的图

<ontology-embed id="official/iq-lab-retail-step-6" diff="official/iq-lab-retail-step-5" height="500px"></ontology-embed>

*完整的零售供应链本体：15 个实体类型，18 个关系。每个实体都至少连接到一个其他实体，形成一个丰富、可遍历的图。*

## 完整模型能实现什么

有了完整的本体，以下问题就变得可以自然回答：

| 问题 | 图路径 |
|---|---|
| 哪些促销导致了退货？ | Promotion → Product ← Return |
| 被退回产品的库存是多少？ | Return → Product ← Inventory → Warehouse |
| 哪些承运商服务于高需求区域？ | DemandSignal → Region ← Store; Shipment → Carrier |
| 哪些客户订购了促销产品？ | Customer ← Order → OrderLine → Product ← Promotion |
| 库存不足的产品的预测是什么？ | Inventory → Product ← Forecast |

其中每一个都需要复杂的多表 SQL 连接。有了本体，它们被表达为图遍历——而在 Fabric IQ 中，自然语言 Data Agent 可以从本体结构回答它们。

## GQL 查询示例

以下是第一个问题——"哪些促销导致了退货？"——在 GQL 中的样子：

```gql
MATCH (r:Return)-[:ReturnOfProduct]->(p:Product)<-[:PromotionForProduct]-(promo:Promotion)
WHERE promo.isActivePromotion = true
RETURN promo.promotionName, p.name, r.reason
```

GQL 模式直接对应你设计的本体关系。模型与查询之间没有阻抗失配。

## 我们构建了什么

在六个步骤中，我们逐步构建了一个完整的本体：

| 步骤 | 添加的实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Customer, Order, Product | 3 | 实体类型、标识符、基数 |
| 2 | OrderLine, ProductCategory | 5 | 连接实体、层级 |
| 3 | Region, Store | 7 | 地理结构、布尔属性 |
| 4 | Shipment, Carrier, Warehouse | 10 | 枢纽实体、跨领域连接 |
| 5 | Inventory, Forecast, DemandSignal | 13 | 跨源统一、规划数据 |
| 6 | Promotion, Return | 15 | 闭环、GQL 查询 |

## 关键要点

1. **从小处开始，逐步扩展**——三个实体就足以创造价值
2. **连接实体**解决多对多关系的属性问题
3. **枢纽实体**（如 Shipment）桥接不同领域
4. **跨源统一**是核心价值——一个本体，多个数据引擎
5. **图遍历**用直观的路径模式取代复杂的 SQL 连接
6. **本体就是 API**——GQL 查询和 Data Agent 问题都遵循相同的结构

```quiz
Q: 在完整的零售本体中，如何把"哪些促销导致了退货？"这个查询表达为图遍历？
- Customer → Order → Product → Promotion
- Promotion → Product ← Return [correct]
- Return → Order → Customer → Promotion
- Promotion → Return → Product
> 路径 Promotion → Product ← Return 沿着 PromotionForProduct 和 ReturnOfProduct 关系，通过共享的 Product 实体把促销与退回产品连接起来。
```

你已完成 IQ Lab：零售供应链。从[本体目录](#/catalogue)加载任意步骤的本体，在 Playground 中交互探索它。
