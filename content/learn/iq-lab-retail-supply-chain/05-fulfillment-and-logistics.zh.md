---
title: 履约与物流
description: 添加 Shipment、Carrier 和 Warehouse 来对交付管道建模——订单如何从仓库到达客户手中。
---

## 交付管道

客户下达订单，但这些订单如何到达他们手中？履约层把订单连接到物理物流基础设施：

- **Shipment**——一条交付记录
- **Carrier**——物流服务商（FedEx、UPS 等）
- **Warehouse**——存储并发出产品的履约中心

## Shipment

每条货运代表一次交付：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `shipmentId` | string | ✓ |
| `shipDate` | date | |
| `deliveryDate` | date | |
| `status` | string | |

## Carrier

处理交付的物流公司：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `carrierId` | string | ✓ |
| `carrierName` | string | |
| `serviceType` | string | |

## Warehouse

履约中心：

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `warehouseId` | string | ✓ |
| `warehouseName` | string | |
| `capacity` | integer | |

## 新关系

三个新关系连接物流实体：

- **ShipmentFulfillsOrder**——`Shipment` → `Order`（多对一）
  每条货运为一个订单履约。多个货运可以为同一个订单履约（拆分货运）。

- **ShipmentByCarrier**——`Shipment` → `Carrier`（多对一）
  每条货运由一个承运商处理。

- **ShipmentDepartedFromWarehouse**——`Shipment` → `Warehouse`（多对一）
  每条货运从一个仓库发出。

## 枢纽模式

注意 **Shipment** 充当一个**枢纽实体**——它同时连接到 Order、Carrier 和 Warehouse。这是事务或事件实体桥接多个概念的常见模式：

```
Carrier ← Shipment → Order → Customer
              ↓
          Warehouse
```

从 Carrier 经 Shipment 到 Order 再到 Customer 的一次图遍历就能回答："哪些客户收到了 CarrierX 的货运？"

## 步骤 4 的图

<ontology-embed id="official/iq-lab-retail-step-4" diff="official/iq-lab-retail-step-3" height="450px"></ontology-embed>

*十个实体类型组成一个丰富的连接图。Shipment 把物流层（Carrier、Warehouse）连接到商务层（Order、Customer）。你可以通过图从任何仓库遍历到任何客户。*

## 我们学到了什么

- **枢纽实体**（如 Shipment）连接多个领域
- 物流层扩展商务层——无需修改现有实体
- 图遍历让跨领域查询变得自然："哪些仓库向西南地区发货？"无需任何 SQL 连接
- 本体现在有 10 个实体和 10 个关系——在增长但仍然易读

```quiz
Q: Shipment 实体在本体中扮演什么角色？
- 它取代 Order 实体
- 它充当连接物流层与商务层的枢纽 [correct]
- 它存储客户地址
- 它定义 Warehouse 与 Carrier 之间的基数
> Shipment 是一个枢纽实体，连接多个领域：它把 Order 链接到物流基础设施（Carrier、Warehouse），从而无需修改现有实体即可进行跨领域查询。
```

接下来，我们将添加库存跟踪和需求预测。
