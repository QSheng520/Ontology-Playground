---
title: 医疗服务提供
description: 定义 Patient、Provider 和 Appointment——支撑医疗排程与医疗服务提供的核心实体。
---

## 医疗服务提供的基础

医疗服务提供围绕三个概念展开：

- **Patient（患者）**——谁在接受护理？
- **Provider（医疗服务提供者）**——谁在提供服务？
- **Appointment（预约）**——护理在何时、何地发生？

这三个实体捕捉了医疗服务的排程与提供。每一次诊断和治疗都源于一次预约。

## 定义实体

### 患者（Patient）

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `patientId` | string | ✓ |
| `mrn` | string | |
| `dateOfBirth` | date | |
| `bloodType` | string | |
| `allergies` | string | |

`mrn`（病历号，Medical Record Number）是医院的内部标识符。`patientId` 被用作本体标识符，而 `mrn` 是一个映射到 EHR 系统的领域特定属性。

### 医疗服务提供者（Provider）

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `providerId` | string | ✓ |
| `name` | string | |
| `specialty` | string | |
| `licenseNumber` | string | |
| `department` | string | |

`specialty` 和 `department` 属性支持按临床领域筛选医疗服务提供者——这对转诊和路由查询至关重要。

### 预约（Appointment）

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `appointmentId` | string | ✓ |
| `scheduledTime` | datetime | |
| `duration` | integer (minutes) | |
| `type` | string | |
| `status` | string | |

`duration` 属性使用以分钟为单位的整数——支持排程计算和利用率分析。

## 关系

- **has_appointment**——`Patient` → `Appointment`（一对多）
  一名患者随时间可以拥有多次预约。

- **sees**——`Provider` → `Appointment`（一对多）
  一名医疗服务提供者处理多次预约。

> **共享实体模式：**Appointment 同时连接到 Patient 和 Provider。它是两个独立实体交互的交汇点。每当两个参与者参与同一事件时，这种模式都很常见。

## 目前的图

<ontology-embed id="official/healthcare-step-1" height="350px"></ontology-embed>

*Patient 和 Provider 都连接到 Appointment——医疗服务提供的交汇点。*

## 我们学到了什么

- **共享实体**（Appointment）连接两个独立的参与者（Patient、Provider）
- **时长属性**使用带单位的整数（分钟、小时、天）
- **领域特定标识符**（MRN）与本体标识符（patientId）共存
- 排程三角（Patient–Appointment–Provider）是医疗的基础

```quiz
Q: 为什么 Appointment 同时连接到 Patient 和 Provider，而不是只连接其中一个？
- 为了让图看起来更完整
- 因为 Appointment 是一个共享实体——它代表两个参与者之间的交互点 [correct]
- 因为每个实体都必须至少有两个关系
- 因为 Patient 和 Provider 拥有相同的属性
> 预约本质上是一个协作事件，涉及一名患者和一名医疗服务提供者。对这两个关系建模可以捕捉完整的排程全貌，并支持从任一视角发起查询：“患者的下一次就诊是什么时候？”或“这名医疗服务提供者每天接诊多少名患者？”
```

接下来，我们将添加 Diagnosis 来跟踪医疗状况。
