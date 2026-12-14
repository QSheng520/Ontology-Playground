---
title: 诊断
description: 添加 Diagnosis 以跟踪医疗状况——将患者与其临床发现相连，并将医疗服务提供者与其评估相连。
---

## 记录临床发现

一次预约会产生临床发现——患者患有什么病症？**Diagnosis（诊断）**实体通过标准化编码捕捉这些发现。

添加 Diagnosis 可以支持：
- “哪些患者被诊断患有糖尿病？”
- “上一季度哪位医疗服务提供者识别出最严重的病症？”
- “按科室划分，最常见的诊断有哪些？”

## Diagnosis 实体

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `diagnosisId` | string | ✓ |
| `icdCode` | string | |
| `description` | string | |
| `severity` | string | |
| `diagnosedDate` | date | |

`icdCode` 属性保存标准化的 ICD（国际疾病分类，International Classification of Diseases）编码——一种全球公认的编码体系。这使本体能够与保险、计费和研究系统互操作。

## 新增关系

- **diagnosed_with**——`Patient` → `Diagnosis`（一对多）
  一名患者在其病史中可以有多个诊断。

- **diagnoses**——`Provider` → `Diagnosis`（一对多）
  医疗服务提供者根据其临床评估记录诊断。

> **双重来源：**Diagnosis 同时连接到 Patient（患病者）和 Provider（识别者）。这种双重连接既支持以患者为中心的视角（“我的所有病症”），也支持以医疗服务提供者为中心的视角（“我识别出的所有病症”）。

## 不断扩展的图

<ontology-embed id="official/healthcare-step-2" diff="official/healthcare-step-1" height="400px"></ontology-embed>

*Diagnosis 加入图中，并同时连接到 Patient 和 Provider。差异对比高亮显示了新增内容。*

## 我们学到了什么

- **标准化编码**（ICD）使本体能够与外部系统互操作
- **双重连接实体**（Patient → Diagnosis ← Provider）捕捉两种视角
- **严重程度属性**支持风险分层和临床优先级排序
- 现在该图既支持排程查询（通过 Appointment），也支持临床查询（通过 Diagnosis）

```quiz
Q: 为什么 ICD 编码属性对 Diagnosis 实体很重要？
- 它让诊断标识符更短
- 它提供了全球标准化的编码体系，使本体能够与保险、计费和研究系统互操作 [correct]
- 所有本体格式都要求使用 ICD 编码
- 它可以防止重复诊断被记录
> ICD（国际疾病分类）编码是对医疗状况进行分类的通用标准。将其纳入本体可实现互操作——同一个编码在 EHR、保险理赔、临床试验和公共卫生系统中表示同一种病症。
```

接下来，我们将添加 Prescription 来完善治疗链。
