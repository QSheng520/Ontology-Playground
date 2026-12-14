---
title: 完整工厂模型
description: 添加 Quality-Check 来完成制造本体——闭合从生产到检验的循环。
---

## 闭合质量循环

零件生产出来并不意味着制造结束——它必须经过检验。**Quality-Check** 通过验证零件是否符合规格来闭合生产循环。

## Quality-Check 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `checkId` | string | ✓ |
| `inspector` | string | |
| `checkDate` | date | |
| `passed` | boolean | |
| `defectCode` | string | |

`passed` 布尔值是关键属性——它决定零件是发运还是返工。`defectCode` 属性对故障进行分类，以便进行根因分析。

## 新关系

- **inspects**——`Quality-Check` → `Part`（多对一）
  每次质量检查检验一个特定零件。一个零件可能经历多次检验（初始检查、返工后的复检）。

> **反馈闭环：** 当质量检查未通过时，生产链会反向追溯：`Quality-Check (passed=false) → Part → Work-Order → Machine`。这种反馈闭环是智能工厂识别问题机器并持续改进生产质量的方式。

## 完整的图

<ontology-embed id="official/manufacturing-step-3" diff="official/manufacturing-step-2" height="500px"></ontology-embed>

*完整的智能制造本体：5 个实体、5 个关系。Quality-Check 闭合了从检验回到生产的反馈闭环。*

## 完整模型能做什么

| 问题 | 图路径 |
|---|---|
| 哪些机器生产的零件未通过检验？ | Machine → Part ← Quality-Check (passed=false) |
| 生产缺陷零件时哪些传感器异常？ | Sensor → Machine → Part ← Quality-Check (passed=false) |
| 按工单优先级划分的缺陷率是多少？ | Work-Order (priority) → Part ← Quality-Check |
| 哪些零件需要复检？ | Part ← Quality-Check (passed=false, count > 1) |

## GQL 查询示例

将传感器异常与质量故障关联起来：

```gql
MATCH (s:Sensor)-[:monitors]->(m:Machine)-[:has_part]->(p:Part)<-[:inspects]-(qc:QualityCheck)
WHERE s.lastReading > s.threshold AND qc.passed = false
RETURN m.name, s.type, s.lastReading, p.name, qc.defectCode
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Machine、Sensor | 2 | 物联网层级、遥测 |
| 2 | Work-Order、Part | 4 | 生产链、公差 |
| 3 | Quality-Check | 5 | 反馈闭环、检验 |

## 关键要点

1. **物联网层级**将传感器组织在机器之下，以便进行遥测聚合
2. **生产链**通过调度实体将设备与产出连接起来
3. **质量反馈闭环**支持跨生产链进行根因分析
4. **基于阈值的告警**为预测性维护提供支持
5. **布尔属性**（passed）在工作流中创建明确的决策点

```quiz
Q: Quality-Check 如何在制造本体中创建反馈闭环？
- 它直接连接到 Machine
- 未通过的检查通过 Part → Work-Order → Machine 反向追溯，找出缺陷来源 [correct]
- 它循环回 Sensor 实体
- 质量检查不会创建反馈闭环
> 当质量检查未通过时，Quality-Check → Part → Work-Order → Machine 这条路径将缺陷追溯回其来源。这种反馈闭环是智能制造持续改进的基础——识别哪些机器、工单或条件会产生缺陷零件。
```

你已完成智能制造学习路径！从[本体目录](#/catalogue)加载任意步骤，即可交互式探索。
