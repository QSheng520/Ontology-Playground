---
title: 完整医疗模型
description: 添加 Prescription 以完善医疗本体——将诊断与治疗相连，并闭合护理周期。
---

## 治疗链

医疗拼图的最后一块是 **Prescription（处方）**——针对诊断的治疗响应。它闭合了护理周期：预约 → 诊断 → 治疗。

## Prescription 实体

| 属性 | 类型 | 是否标识符？ |
|---|---|---|
| `rxNumber` | string | ✓ |
| `medication` | string | |
| `dosage` | string | |
| `frequency` | string | |
| `refillsRemaining` | integer | |

标识符是 `rxNumber`（处方编号）——药房标准标识符。`refillsRemaining` 整数支持续配跟踪和用药依从性监测。

## 新增关系

- **treated_by**——`Diagnosis` → `Prescription`（一对多）
  一个诊断可以引出多个处方（例如，针对同一病症的多种药物）。

- **prescribes**——`Provider` → `Prescription`（一对多）
  医疗服务提供者为其患者开具处方。

> **护理链：**完整路径现在是 `Patient → Diagnosis → Prescription`，`Provider` 在每个阶段都有连接（接诊预约、做出诊断、开具处方）。这反映了真实的临床工作流。

## 完整的图

<ontology-embed id="official/healthcare-step-3" diff="official/healthcare-step-2" height="500px"></ontology-embed>

*完整的医疗本体：5 个实体、6 个关系。护理链从 Patient 流经 Diagnosis 到达 Prescription。*

## 完整模型能实现什么

| 问题 | 图路径 |
|---|---|
| 哪些患者需要续配处方？ | Patient → Diagnosis → Prescription (refillsRemaining=0) |
| 哪些医疗服务提供者开具的药物最多？ | Provider → Prescription (count) |
| 哪些严重诊断尚无治疗？ | Diagnosis (severity=severe) 且没有 → Prescription |
| 哪些专科医生既诊断病症又为其开具处方？ | Provider → Diagnosis AND Provider → Prescription |

## GQL 查询示例

查找诊断严重且处方即将用完的患者：

```gql
MATCH (p:Patient)-[:diagnosed_with]->(d:Diagnosis)-[:treated_by]->(rx:Prescription)
WHERE d.severity = 'severe' AND rx.refillsRemaining <= 1
RETURN p.patientId, d.description, rx.medication, rx.refillsRemaining
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Patient、Provider、Appointment | 3 | 共享实体、排程 |
| 2 | Diagnosis | 4 | 标准化编码、双重连接 |
| 3 | Prescription | 5 | 护理链、治疗跟踪 |

## 关键要点

1. **共享实体**（Appointment、Diagnosis）连接多个参与者
2. **标准化编码**（ICD、Rx）实现跨系统互操作
3. **护理链**（Patient → Diagnosis → Prescription）对临床工作流建模
4. **Provider 在每个阶段都有连接**——反映了其在医疗服务提供中的核心作用
5. **整数属性**（refillsRemaining、duration）支持运营查询

```quiz
Q: Provider 实体在整个医疗本体中如何连接？
- Provider 只连接到 Appointment
- Provider 连接到 Appointment、Diagnosis 和 Prescription——反映了其在护理每个阶段的作用 [correct]
- Provider 直接连接到 Patient
- Provider 只连接到 Prescription
> Provider 是这个本体中连接最多的实体——他们接诊预约、做出诊断并开具处方。这反映了医疗服务提供者参与护理服务链每个阶段的真实工作流。
```

你已完成医疗系统学习路径！从[本体目录](#/catalogue)加载任意步骤，即可交互式探索。
