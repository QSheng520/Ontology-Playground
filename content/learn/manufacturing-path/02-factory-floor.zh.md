---
title: 车间
description: 定义 Machine 和 Sensor——实时监控工厂设备的物联网基础。
---

## 物联网基础

每个智能工厂都从两个概念开始：

- **Machine**——车间里有哪些设备？
- **Sensor**——它产生了什么数据？

机器和传感器构成遥测骨干。在跟踪生产或质量之前，你需要知道什么在运行、它在报告什么。

## 定义实体

### Machine

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `machineId` | string | ✓ |
| `name` | string | |
| `type` | string | |
| `status` | string | |
| `installDate` | date | |

`status` 属性跟踪运行状态——`running`、`idle`、`maintenance` 或 `offline`。这支持实时仪表盘和维护计划。

### Sensor

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `sensorId` | string | ✓ |
| `type` | string | |
| `unit` | string | |
| `lastReading` | float | |
| `threshold` | float | |

`threshold` 属性定义告警边界。当 `lastReading` 超过 `threshold` 时，系统触发告警。这一模式是预测性维护的基础。

## 关系

- **monitors**——`Sensor` → `Machine`（多对一）
  多个传感器监控同一台机器——一个测温度，另一个测振动，等等。

> **归属层级：** 在物联网本体中，传感器属于机器。方向很重要：传感器监控机器，而不是反过来。这种父子层级是物联网平台组织遥测数据的方式。

## 目前的图

<ontology-embed id="official/manufacturing-step-1" height="300px"></ontology-embed>

*一个简单但有意义的开始：由传感器监控的机器。*

## 我们学到了什么

- **物联网层级**使用父子关系（Sensor → Machine）
- **状态属性**支持实时运行跟踪
- **阈值属性**为预测性维护告警提供支持
- 即使只有两个实体，也能构成有用的遥测骨干

```quiz
Q: 为什么 Sensor 实体同时具有 lastReading 和 threshold 属性？
- 为了在一个值出错时存储备份值
- threshold 定义告警边界——当 lastReading 超过它时，系统触发告警以进行预测性维护 [correct]
- 所有物联网标准都要求这两个值
- threshold 用于计算传感器的精度
> threshold 模式是预测性维护的基础。通过将当前读数与已知的安全边界进行比较，系统可以自动检测异常，并在设备发生故障之前提醒操作员。
```

接下来，我们将通过工单和零件添加生产跟踪。
