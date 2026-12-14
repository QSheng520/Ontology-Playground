---
title: "完整供应链"
description: "添加 Supplier 和 Shipment 以完成 Fourth Coffee 本体——连接采购、物流与零售。"
---

## 完善全貌

Fourth Coffee 不仅销售咖啡——它从世界各地的供应商采购咖啡豆，在门店接收货运，并追踪整个供应链。添加 **Supplier** 和 **Shipment** 即可闭合这一循环。

## Supplier

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `supplierId` | string | ✓ |
| `name` | string | |
| `country` | string | |
| `certification` | enum (Fair Trade, Rainforest Alliance, Organic, Direct Trade, None) | |
| `rating` | decimal | |

`certification` 属性是一个枚举，用于记录可持续发展资质。`rating` 是用于质量评分的十进制数（1–5）。

## Shipment

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `shipmentId` | string | ✓ |
| `dispatchDate` | date | |
| `arrivalDate` | date | |
| `status` | enum (In Transit, Delivered, Delayed) | |
| `weight` | decimal (kg) | |

Shipment 充当**枢纽实体**——它通过 Product 将 Supplier 连接到 Store，架起业务中采购与零售两端之间的桥梁。

## 新关系

四个新关系完成了供应链：

- **sourcedFrom**——`Product` → `Supplier`（多对一）
  每个产品的咖啡豆来自一家供应商。

- **sentBy**——`Shipment` → `Supplier`（多对一）
  每批货运都源自一家供应商。

- **deliveredTo**——`Shipment` → `Store`（多对一）
  每批货运都抵达一家门店。

- **carries**——`Shipment` → `Product`（多对多）
  一批货运可以承载多个产品，而一个产品也可以出现在多批货运中。

> **枢纽实体模式：**Shipment 连接三个不同的实体（Supplier、Store、Product）。枢纽实体之所以强大，是因为它们架起了图中原本互不相连的部分。

## 完整的图

<ontology-embed id="official/cosmic-coffee-step-3" diff="official/cosmic-coffee-step-2" height="500px"></ontology-embed>

*完整的 Fourth Coffee 本体：6 个实体类型，7 个关系。Shipment 充当枢纽，连接 Supplier、Store 和 Product。*

## 完整模型能实现什么

| 问题 | 图路径 |
|---|---|
| 哪些供应商供应有机咖啡豆？ | Product (isOrganic=true) → Supplier |
| 哪些门店收到了延迟的货运？ | Shipment (status=Delayed) → Store |
| 我们顶级供应商的评分是多少？ | Product → Supplier（按 rating 排序） |
| 哪些获得认证的供应商向我们的最大门店发货？ | Supplier → Shipment → Store（按 capacity 排序） |

## GQL 查询示例

查找获得 Fair Trade 认证且向加利福尼亚州门店发货的供应商：

```gql
MATCH (sup:Supplier)<-[:sentBy]-(s:Shipment)-[:deliveredTo]->(st:Store)
WHERE sup.certification = 'Fair Trade' AND st.state = 'CA'
RETURN sup.name, st.name, s.status
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Customer、Order、Product | 3 | 实体类型、标识符、基数 |
| 2 | Store | 4 | 位置建模、多对一 |
| 3 | Supplier、Shipment | 6 | 供应链、枢纽实体 |

## 关键要点

1. **从小处着手**——三个实体就足以创造价值
2. 像 Shipment 这样的**枢纽实体**连接不同的业务领域
3. **枚举属性**在模型层面保障数据质量
4. **图是逐步增长的**——每一步都增添新的查询能力
5. **GQL 查询**直接映射到本体结构——不存在阻抗失配

```quiz
Q: 为什么 Shipment 在这个本体中被视为“枢纽实体”？
- 它的属性数量超过任何其他实体
- 它连接三个不同的实体：Supplier、Store 和 Product [correct]
- 它是最常被查询的实体
- 它是最后添加到模型中的实体
> Shipment 之所以是枢纽，是因为它与 Supplier（sentBy）、Store（deliveredTo）和 Product（carries）都有关系——在一个实体中架起采购、物流和零售领域。
```

你已完成 Fourth Coffee 学习路径！从[本体目录](#/catalogue)加载任意一步即可交互式探索。
