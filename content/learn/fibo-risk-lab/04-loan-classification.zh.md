---
title: 第 3 步：贷款分类
description: 添加带有 Basel 风险权重、抵押品类别和 OCC/FDIC 集中度分桶的贷款类型。
---

## 产品维度

我们已经建模了风险*所在之处*（地理）和*哪些行业*暴露其中（行业）。现在我们添加**贷款产品维度**——按类型划分的贷款分类、它们的抵押品，以及它们所属的监管集中度分桶。

这正是 Basel III 风险权重登场的地方。

## 新增实体类型

### ConcentrationCategory

由 OCC/FDIC 指引定义的监管分桶。银行必须按类别监测敞口。

| 属性 | 类型 | 说明 |
|---|---|---|
| `categoryId` | string | 标识符（例如 "CRE"、"C&I"、"CONSUMER"） |
| `name` | string | 显示名称 |
| `description` | string | 该类别包含的内容 |
| `occGuidance` | string | 相关的 OCC/FDIC 指引引用 |

示例类别：**CRE**（商业房地产）、**C&I**（商业与工业）、**Consumer**（消费）、**Agriculture**（农业）。

### LoanType

具有 Basel III 资本要求的具体贷款产品。

| 属性 | 类型 | 说明 |
|---|---|---|
| `loanTypeCode` | string | 标识符（例如 "residential_mortgage"） |
| `name` | string | 显示名称 |
| `baselRiskWeight` | decimal (%) | Basel III 标准化风险权重 |
| `regulatoryTreatment` | string | 监管机构对该产品的分类方式 |
| `capitalTier` | string | 资本处理层级 |
| `description` | string | 产品描述 |

关键示例：

| 贷款类型 | Basel 风险权重 |
|---|---|
| 住宅抵押贷款 | 35% |
| 汽车贷款 | 75% |
| SBA 贷款 | 0%（政府担保） |
| 建筑贷款 | 150% |
| CRE 抵押贷款 | 100% |

### CollateralType

为贷款提供担保的资产类别，及其回收预期。

| 属性 | 类型 | 说明 |
|---|---|---|
| `collateralTypeCode` | string | 标识符 |
| `name` | string | 显示名称 |
| `recoveryExpectation` | string | 预期回收率（例如 "high"、"moderate"、"low"） |
| `description` | string | 资产类别描述 |

## 新增关系

- **loanClassifiedAs**：`LoanType` → `ConcentrationCategory`（`many-to-one`）——每种贷款类型映射到一个集中度分桶
- **collateralClassifiedAs**：`CollateralType` → `ConcentrationCategory`（`many-to-one`）——抵押品类型也映射到集中度分桶
- **typicallySecuredBy**：`CollateralType` → `LoanType`（`many-to-many`）——连接哪些抵押品类型通常为哪些贷款类型提供担保

## 设计模式：枢纽实体

**ConcentrationCategory** 是一个*枢纽实体*——它将贷款分类子图连接到模型的其余部分。LoanType 和 CollateralType 都指向它，从而为监管分析创建一个共享的参照点。

在第 4 步中，RegulatoryLimit 也将连接到 ConcentrationCategory，使其成为合规查询的中心节点。

## Basel III 风险权重：为什么重要

Basel III 分配的风险权重决定了银行必须针对每种贷款类型持有多少资本。住宅抵押贷款 35% 的风险权重意味着银行每贷出一美元所需的资本较少，而建筑贷款 150% 的权重则意味着需要多得多的资本。

这直接影响：

- **盈利能力**：风险权重越低 = 占用的资本越少 = 股本回报率越高
- **投资组合策略**：银行在考虑风险权重的情况下优化其贷款组合
- **监管合规**：超过风险加权资产限额会触发监管行动

## 第 3 步图（相对第 2 步的差异）

<ontology-embed id="official/fibo-risk-step-3" diff="official/fibo-risk-step-2" height="440px"></ontology-embed>

*三个新实体构成贷款分类集群。ConcentrationCategory 是连接贷款类型和抵押品类型的枢纽。*

```quiz
Q: 为什么建筑贷款具有 150% 的 Basel 风险权重，而 SBA 贷款为 0%？
- 建筑贷款的办理时间更长
- SBA 贷款由政府担保，因此银行不承担信用风险，而建筑贷款具有较高的违约和完工风险 [correct]
- 建筑公司的盈利能力较低
- SBA 代表 Safe Banking Asset（安全银行资产）
> Basel III 风险权重反映了银行承担的信用风险。SBA（Small Business Administration，小企业管理局）贷款由美国政府支持，因此银行的信用风险为零。建筑贷款面临完工风险、市场风险和高违约率，要求银行持有 150% 的风险加权资本。
```
