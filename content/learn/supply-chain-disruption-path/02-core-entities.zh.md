---
title: 核心实体与属性
description: 了解为供应链中断建模的 7 种实体类型和 40 个属性，从供应商和组件一直到风险评估和缓解行动。
---

## 7 种实体类型

你的本体涵盖了供应链中断的完整生命周期，从触发事件到侦测、评估和响应。

### 第 1 层：网络

**Supplier**
- 代表提供原材料或组件的外部公司
- 关键属性：`supplierId`（唯一）、`name`、`country`、`tier`（Tier 1/2/3）、`reliabilityScore`（0-100）、`singleSourced`（布尔值）
- 用例：识别属于风险放大器的关键单一来源供应商

**Component**
- 从一家或多家供应商采购的零件、材料或子组件
- 关键属性：`componentId`、`name`、`category`（Electronic/Mechanical/Chemical/Packaging/Raw Material）、`daysOfSupplyOnHand`、`criticalityLevel`（Critical/High/Medium/Low）
- 用例：根据安全库存追踪哪些组件能够经受供应商中断

**ProductLine**
- 共享共同组件的一组成品
- 关键属性：`productLineId`、`name`、`annualRevenue`、`marketSegment`、`productionStatus`（Active/At Risk/Halted/Discontinued）
- 用例：计算收入敞口和生产时间线影响

### 第 2 层：中断

**DisruptionEvent**
- 中断或威胁一家或多家供应商正常供应的事件
- 关键属性：`eventId`、`type`（Natural Disaster/Geopolitical/Financial/Logistics/Quality Recall/Pandemic/Cyber Attack）、`severity`（Critical/High/Medium/Low）、`startDate`、`estimatedDurationDays`、`region`
- 用例：分类和严重程度决定升级级别和响应时间线

### 第 3 层：分析

**RiskAssessment**
- 中断影响供应链时对业务影响的分析
- 关键属性：`assessmentId`、`assessedDate`（datetime）、`revenueAtRisk`（USD）、`timeToImpactDays`、`confidenceLevel`（High/Medium/Low）、`recommendedAction`
- 用例：以业务术语（金钱和时间）量化影响，以便确定响应优先级

**MitigationAction**
- 减少或消除中断影响的具体步骤
- 关键属性：`actionId`、`type`（Activate Alternative Supplier/Increase Safety Stock/Redesign Component/Reduce Production/Expedite Shipment/Customer Communication）、`status`（Proposed/Approved/In Progress/Completed/Cancelled）、`estimatedCost`（USD）、`leadTimeSavedDays`
- 用例：追踪已采取的行动及其实际效果与预估效果的对比

### 第 4 层：备份

**AlternativeSupplier**
- 能够在主供应商之外提供替代的合格备用供应商
- 关键属性：`altSupplierId`、`name`、`country`、`qualificationStatus`（Pre-qualified/Approved/Pending Audit/Not Qualified）、`capacityAvailable`（units/month）、`pricePremiumPercent`（%）
- 用例：快速启用具备已知产能和成本影响的备份

## 属性类型与校验

每个属性都有类型，它决定了 AI 代理和仪表板如何使用该属性：

| 类型 | 示例 | 在代理中的用途 |
|------|---------|---------------|
| `string` | 供应商名称、组件类别 | 搜索、筛选、报告 |
| `integer` | 供应天数、产能、单位 | 基于阈值的告警 |
| `decimal` | 收入、价格溢价、可靠性评分 | 成本效益计算 |
| `date` | 中断开始日期 | 时间线比较 |
| `datetime` | 风险评估时间戳 | 审计追踪、趋势分析 |
| `enum` | 供应商层级、中断类型、严重程度 | 分类、决策树 |
| `boolean` | 单一来源标志 | 风险标记 |

## 标识符属性

每个实体都有一个唯一标识符：

```
Supplier → supplierId (e.g., "SUPP-00456")
Component → componentId (e.g., "COMP-SEM-0821")
ProductLine → productLineId (e.g., "PL-LAP-2024")
DisruptionEvent → eventId (e.g., "DISR-202405-TAIWAN-001")
RiskAssessment → assessmentId (e.g., "RA-20240501-SEM-001")
MitigationAction → actionId (e.g., "MA-20240501-ALT-SUPP")
AlternativeSupplier → altSupplierId (e.g., "ALTSUPP-00789")
```

这些 ID 是你和你的代理在查询和报告中引用特定实例的方式。

## 基数与关系

实体通过具有既定基数的关系相连：

- **一对多**：一家供应商提供许多组件；一次中断影响许多供应商
- **多对多**：组件被用于许多产品线；缓解行动启用许多替代供应商
- **多对一**：多个替代供应商可以替代一家主供应商

接下来我们将探索完整的关系图。
