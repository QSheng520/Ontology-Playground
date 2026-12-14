---
title: 冷链物流
description: 加入 Shipment 与 ColdChainSensor，为易腐物流层建模，并建模支撑 Zava 最重要预警规则的实时温度遥测。
---

## Zava 一天中最昂贵的几分钟

一旦 HarvestLot 离开包装厂，倒计时就开始了。水果是易腐的。某品种超出安全温度 15 分钟，就足以让一整箱冷藏货报废——轻易就是六位数的收入。冷链层正是 Zava 在语义上的投入回报最显著的地方。

两个新实体表达这一领域：

- **Shipment**——一个冷藏集装箱或卡车，运载一个或多个 HarvestLot 前往零售配送中心。
- **ColdChainSensor**——附着在运输单上的传感器，持续传输温度与湿度遥测数据。

## 实体

### Shipment

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `shipmentId` | string | ✓ |
| `departureDate` | datetime | |
| `etaDate` | datetime | |
| `modality` | string | |
| `containerId` | string | |

### ColdChainSensor

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `sensorId` | string | ✓ |
| `sensorModel` | string | |
| `temperatureC` | decimal (°C) | |
| `humidityPct` | decimal (%) | |

在 Microsoft Fabric IQ 中，`ColdChainSensor` 是**时间序列实体**的典型示例——它的读数绑定到 Eventhouse 而非 Lakehouse 表。本体隐藏了这一拆分：查询遍历 `Sensor → Shipment`，无需知道底层引擎。

## 新增关系

| 从 | 动词 | 到 | 基数 |
|---|---|---|---|
| Shipment | carries | HarvestLot | one-to-many |
| Shipment | monitoredBy | ColdChainSensor | one-to-many |

注意 `Shipment` 如何充当**枢纽**——它把静态的湖仓世界（HarvestLot 血统）与流式事件库世界（传感器遥测）桥接起来。

## 冷链超标查询

Zava 演示中的旗舰问题：

> *"运输单 SH-2026-04812 刚刚超过 9°C。哪些零售订单受到影响？"*

如今这需要人工追赶五个系统。有了本体，它就是一次遍历：

```
ColdChainSensor[temperatureC > FruitVariety.maxStorageTempC + 2]
   → Shipment
   → HarvestLot
   → (later) Order → Store → Retailer
```

我们将在下一步连接零售侧。

## 目前的图

<ontology-embed id="official/zava-grove-to-shelf-step-3" diff="official/zava-grove-to-shelf-step-2" height="450px"></ontology-embed>

*八个实体。右侧分支（Sensor → Shipment）是实时遥测侧；左侧分支（HarvestLot → Plot → Farm → Grower）是血统侧。本体把它们统一起来。*

```quiz
Q: 说 `Shipment` 是一个"枢纽"实体，意味着什么？
- 它是图中最大的实体
- 它通过一个共享概念连接两个本应分离的领域——血统（采收批次）与遥测（传感器）[correct]
- 其他所有实体都必须通过它连接
- 枢纽是 RDF 合规所必需的
> 枢纽实体连接那些原本位于不同系统中的领域。Shipment 把 HarvestLot（Lakehouse 血统）与 ColdChainSensor（Eventhouse 遥测）连接起来，因此一次图遍历就能横跨两者。
```

接下来我们会闭环到零售——配送中心、门店以及面临风险的订单。
