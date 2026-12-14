---
title: 第 4 步：监管背景
description: 用银行法规、集中度限额和跨领域连接完成模型。
---

## 闭环

前三步构建了参考数据：行业、地理和贷款分类。在这最后一步中，我们添加**监管执行层**——约束投资组合集中度的法规和量化限额。

这正是本体在运营层面变得强大的地方：你现在可以从一笔具体贷款追溯到它的集中度类别，再追溯到适用的监管限额，并知道每项限额由哪项法规规定。

## 新增实体类型

### Regulation

由银行监管机构发布的监管框架。

| 属性 | 类型 | 说明 |
|---|---|---|
| `regulationCode` | string | 标识符（例如 "OCC_CRE_2006"） |
| `name` | string | 法规名称 |
| `issuingAuthority` | string | 发布机构（OCC、FDIC、Basel Committee） |
| `effectiveDate` | date | 生效时间 |
| `scope` | string | 涵盖范围 |
| `description` | string | 完整描述 |

### RegulatoryLimit

来自某项法规的具体量化阈值。

| 属性 | 类型 | 说明 |
|---|---|---|
| `limitId` | string | 标识符 |
| `limitName` | string | 显示名称 |
| `category` | string | 它所约束的维度 |
| `thresholdPct` | decimal (%) | 限额值 |
| `severity` | string | 违规的后果（例如 "warning"、"action required"、"supervisory intervention"） |
| `description` | string | 该限额的含义 |

关键示例：

| 限额 | 阈值 | 法规 |
|---|---|---|
| CRE 集中度 | 资本的 300% | OCC Guidance 2006-46 |
| 气候 + 飓风 | 投资组合的 15% | 内部风险政策 |
| 地理集中度 | 投资组合的 20% | OCC Bulletin 2011-12 |
| 行业集中度 | 投资组合的 25% | FDIC Risk Management |

## 新增关系

- **mandatedBy**：`RegulatoryLimit` → `Regulation`（`many-to-one`）——每项限额由特定法规规定
- **limitAppliesToCategory**：`RegulatoryLimit` → `ConcentrationCategory`（`many-to-one`）——将限额连接到它们所约束的集中度类别

## 设计模式：跨领域桥接

借助 `limitAppliesToCategory`，监管层通过 ConcentrationCategory 连接到贷款分类层。这构成了一条**跨领域查询路径**：

```
Jurisdiction (hurricaneZone=true)
  → [geographic dimension]
    → ConcentrationCategory
      → [regulatory dimension]
        → RegulatoryLimit (thresholdPct)
          → Regulation (issuingAuthority)
```

再从行业一侧看：

```
IndustryGroup (climateSensitivity="high")
  → [industry dimension]
    → Subsector → Sector
```

## 完整模型

最终本体在四个领域中共有 **11 个实体类型** 和 **10 个关系**：

| 领域 | 实体 | 关系 |
|---|---|---|
| 行业 | Sector, Subsector, IndustryGroup | partOfSector, belongsToSubsector |
| 地理 | Region, Country, Jurisdiction | inCountry, inRegion |
| 贷款分类 | ConcentrationCategory, LoanType, CollateralType | loanClassifiedAs, collateralClassifiedAs, typicallySecuredBy |
| 监管 | Regulation, RegulatoryLimit | mandatedBy, limitAppliesToCategory |

## 第 4 步图（相对第 3 步的差异）

<ontology-embed id="official/fibo-risk-step-4" diff="official/fibo-risk-step-3" height="480px"></ontology-embed>

*两个新实体（Regulation 和 RegulatoryLimit）完成了模型。limitAppliesToCategory 关系将监管执行与贷款分类桥接起来。*

## 完整的外部参考本体

你也可以在外部本体目录中单独探索每个领域：

- [FIBO Industry Classification](/#/catalogue/external/fibo/industry-classification)
- [FIBO Geographic Hierarchy](/#/catalogue/external/fibo/geographic-hierarchy)
- [FIBO Loan Classification](/#/catalogue/external/fibo/loan-classification)
- [FIBO Regulatory Context](/#/catalogue/external/fibo/regulatory-context)

## 你构建了什么

你现在拥有一个全面的、受 FIBO 启发的风险管理本体，它支持：

- **行业集中度分析**——按行业、细分行业和行业组上卷敞口
- **地理风险评估**——按灾害区域标记过滤，并与投资组合数据交叉参照
- **Basel III 资本计算**——将标准化风险权重应用于贷款类型
- **监管合规监测**——对照强制限额检查投资组合集中度

该模型支撑着那类跨领域风险查询——在传统数据仓库中需要复杂的多表 JOIN，而在本体驱动的系统中可以表达为简单的图遍历。

## 许可

本实验中引用的所有 FIBO 本体内容：

- **版权** (c) 2016-2025 EDM Council, Inc. 和 Object Management Group, Inc.
- 依据 [MIT License](https://opensource.org/licenses/MIT) **许可**

```quiz
Q: ConcentrationCategory 在完整模型中扮演什么角色？
- 它存储地理坐标
- 它充当枢纽实体，跨领域连接贷款分类、抵押品类型和监管限额 [correct]
- 它为每笔贷款定义 Basel 风险权重
- 它取代 Regulation 实体用于合规追踪
> ConcentrationCategory 是将贷款分类领域桥接到监管领域的中心枢纽。LoanType 和 CollateralType 都分类到它，而 RegulatoryLimit 约束它。这使其成为跨领域集中度风险查询的关键节点。
```
