---
title: 场景概览
description: 认识医疗系统——一个患者护理平台，需要一套本体来连接患者、医疗服务提供者、诊断和治疗。
---

## 场景

你正在为一个**医疗管理系统**设计数据模型。这家医院网络追踪：

- **Patient（患者）**，包含病历、血型和过敏信息
- **Provider（医疗服务提供者）**（医生、专科医生），包含执照和科室归属
- **Appointment（预约）**，安排患者与特定医疗服务提供者的就诊
- **Diagnosis（诊断）**，记录带有 ICD 编码和严重程度分级的医疗状况
- **Prescription（处方）**，跟踪用药订单、剂量和续配

数据分散在电子健康记录（EHR）、排程系统、药房数据库和计费平台中。

## 为什么需要本体？

像**“哪些被心内科医疗服务提供者诊断为严重病症的患者，其处方已无剩余续配次数？”**这样的临床问题，会横跨患者记录、诊断历史、医疗服务提供者专科和药房数据。

有了本体，这可以映射为：`Patient → Diagnosis (severity=severe) ← Provider (specialty=Cardiology)` 以及 `Diagnosis → Prescription (refillsRemaining=0)`。

## 我们将构建什么

| 步骤 | 实体 | 你将学到 |
|---|---|---|
| 1 | Patient、Provider、Appointment | 核心临床实体、排程关系 |
| 2 | + Diagnosis | 医疗状况、多来源关系 |
| 3 | + Prescription | 治疗链、完成护理周期 |

到最后，你将拥有一个包含 5 个实体、6 个关系的本体，覆盖从预约到治疗的完整患者护理旅程。

## 关键概念

- **临床工作流**——预约排程、诊断、治疗
- **共享关系**——Patient 和 Provider 都连接到 Appointment
- **护理链**——Patient → Diagnosis → Prescription
- **标准化标识符**——MRN（病历号）、ICD 编码、处方编号

让我们从医疗服务提供的基础开始。
