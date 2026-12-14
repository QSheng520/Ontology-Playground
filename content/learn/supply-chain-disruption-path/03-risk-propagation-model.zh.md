---
title: 风险传播模型
description: 理解中断如何级联——7 个关系对供应商影响 → 组件风险 → 产品敞口 → 缓解行动的建模。
---

## 级联：7 个关系

你的本体的威力在于它的关系——这些关系编码了影响如何在供应链中流动。数据代理沿着这些路径来回答诸如“有多少产品线受到该供应商故障的影响？”之类的问题。

### 1. **Supplier supplies Component**（一对多）

```
Supplier "ChipX Corp" 
  supplies→ Component "GPU Module"
         → Component "Memory Board"
         → Component "Power Supply"
```

- **为什么重要**：中断一家供应商会影响其所有依赖组件
- **查询示例**："显示台湾供应商提供的所有组件"

### 2. **Component usedIn ProductLine**（多对多）

```
Component "GPU Module"
  usedIn→ ProductLine "Gaming Laptop 2024"
       → ProductLine "Workstation Pro"
       → ProductLine "Tablet Plus"
```

- **为什么重要**：单个组件故障可能使多条产品线停产
- **查询示例**："有多少条产品线依赖这个组件？"

### 3. **DisruptionEvent affects Supplier**（多对多）

```
DisruptionEvent "Taiwan Power Outage 2024-05-01"
  affects→ Supplier "ChipX Corp"
        → Supplier "Memory Inc"
```

- **为什么重要**：一次灾害可能同时冲击多家供应商
- **查询示例**："哪些供应商位于洪水区域？"

### 4. **DisruptionEvent triggers RiskAssessment**（一对多）

```
DisruptionEvent "Taiwan Power Outage"
  triggers→ RiskAssessment "Gaming Laptop - Impact Analysis"
         → RiskAssessment "Workstation - Impact Analysis"
```

- **为什么重要**：每次中断都会为受影响的产品线触发详细的影响分析
- **查询示例**："这次中断导致的风险收入总额是多少？"

### 5. **RiskAssessment recommends MitigationAction**（一对多）

```
RiskAssessment "Gaming Laptop - Impact Analysis"
  recommends→ MitigationAction "Activate Alt Supplier X"
           → MitigationAction "Increase Safety Stock"
           → MitigationAction "Redesign Component"
```

- **为什么重要**：每份影响分析都会产出一份按优先级排序的行动清单
- **查询示例**："将中断影响降到最低的最佳行动是什么？"

### 6. **MitigationAction activates AlternativeSupplier**（多对多）

```
MitigationAction "Activate Alt Supplier X"
  activates→ AlternativeSupplier "ChipX Europe"
          → AlternativeSupplier "SemiCorp Japan"
```

- **为什么重要**：一项行动可以同时启用多个备份
- **查询示例**："哪些预审合格的供应商可以接手？"

### 7. **AlternativeSupplier canReplace Supplier**（多对一）

```
AlternativeSupplier "ChipX Europe"
  canReplace→ Supplier "ChipX Corp"

AlternativeSupplier "SemiCorp Japan"  
  canReplace→ Supplier "ChipX Corp"
```

- **为什么重要**：关键供应商存在多个已批准的备份
- **查询示例**："这家供应商是否有已批准的备份？"

## 完整级联示例

让我们通过一个真实场景追踪影响：

```
DISRUPTION
│
├─ Taiwan Power Outage (2024-05-01, Critical severity)
│
├─ AFFECTS
│  └─ Supplier "ChipX Corp" (singleSourced=true)
│     ├─ SUPPLIES
│     │  ├─ Component "GPU Module" (daysOfSupplyOnHand=3)
│     │  │  ├─ USED IN
│     │  │  │  ├─ ProductLine "Gaming Laptop 2024" ($50M annual revenue)
│     │  │  │  ├─ ProductLine "Workstation Pro" ($30M annual revenue)
│     │  │  │
│     │  │  └─ TRIGGERS RiskAssessment
│     │  │     ├─ revenueAtRisk=$80M
│     │  │     ├─ timeToImpactDays=3
│     │  │     │
│     │  │     └─ RECOMMENDS
│     │  │        ├─ MitigationAction "Activate ChipX Europe"
│     │  │        │  ├─ estimatedCost=$2M
│     │  │        │  ├─ leadTimeSavedDays=2
│     │  │        │  │
│     │  │        │  └─ ACTIVATES
│     │  │        │     ├─ AlternativeSupplier "ChipX Europe" 
│     │  │        │     │  ├─ qualificationStatus=Approved
│     │  │        │     │  ├─ capacityAvailable=50,000 units/month
│     │  │        │     │  ├─ pricePremiumPercent=12%
│     │  │        │     │  │
│     │  │        │     │  └─ CAN REPLACE
│     │  │        │     │     └─ Supplier "ChipX Corp"
│     │  │        │     │
│     │  │        │     └─ AlternativeSupplier "SemiCorp Japan"
│     │  │        │        └─ (secondary option)
│     │  │        │
│     │  │        └─ MitigationAction "Increase Safety Stock"
│     │  │           └─ estimatedCost=$500K
│     │  │
│     │  └─ Component "Memory Board"
│     │     └─ (similar cascade...)
```

## 为什么这种结构支持自动化

你的数据代理现在可以：

1. **检测**——"监控这些供应商和这个地区"
2. **追溯**——"当 ChipX Corp 出现问题时，自动追溯到所有 14 条受影响的产品线"
3. **量化**——"计算风险收入总额（8000 万美元）和影响到达时间（3 天）"
4. **推荐**——"启用预审合格的替代方案，节省 2 天，成本 200 万美元，而损失为 8000 万美元"
5. **行动**——"发送采购告警、更新生产计划、通知利益相关者"
6. **学习**——"追踪哪些行动真正奏效及其实际影响与预估影响的对比"

## 基数规则

| 关系 | 基数 | 原因 |
|---|---|---|
| Supplier → Component | 1:N | 一家供应商可以提供许多组件 |
| Component → ProductLine | M:N | 组件可复用；产品共享组件 |
| Disruption → Supplier | M:N | 一次灾害冲击多家供应商；供应商面临多种威胁 |
| Disruption → Assessment | 1:N | 每次中断为每条受影响的产品线生成评估 |
| Assessment → Action | 1:N | 每份评估推荐多项行动 |
| Action → Alternative | M:N | 一项行动启用多个备份；备份可应对多种情况 |
| Alternative → Supplier | M:1 | 一家主供应商存在多个预审合格的备份 |

接下来，我们将了解如何在实际中利用这个模型来执行缓解工作流。
