---
title: 风险与分类器
description: 加入 FIBO 的所有权和留置权分类器，以支持承销和抵押品风险分析。
---

## 分类层

FIBO 高度依赖显式分类器——其主要作用是分类其他实体的实体。在最后一步中，我们加入两个对抵押贷款和担保贷款风险分析至关重要的概念：

- **OwnershipInterest** — 对抵押品的法定所有权类型进行分类（改编自 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 中的 `fibo-loan-ln-ln:OwnershipInterest`，其基础是 `fibo-fnd-oac-own:Ownership`）
- **LenderLienPosition** — 对贷款人对抵押资产的债权优先顺位进行分类（改编自 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 中的 `fibo-loan-ln-ln:LenderLienPosition`）

## 分类器为何重要

在 FIBO 抵押贷款模块（[LOAN/RealEstateLoans/Mortgages](https://github.com/edmcouncil/fibo/tree/master/LOAN/RealEstateLoans/Mortgages)）中，留置权顺位决定了止赎时的受偿优先级。第一留置权抵押贷款比次级留置权具有更强的受偿预期，这直接影响：

- 信用风险建模
- 违约损失估计
- 组合风险聚合
- 监管资本计算

> **FIBO 参考**：FIBO 抵押贷款本体使用 `owl:Restriction` 块来约束房地产抵押品和合同语义。在 LOAN 本体中，`SecurityAgreement` 和 `Loan` 进一步受到 `LenderLienPosition` 和 `OwnershipInterest` 等分类器用法的约束。参见 [LOAN/RealEstateLoans/Mortgages.rdf](https://github.com/edmcouncil/fibo/blob/master/LOAN/RealEstateLoans/Mortgages.rdf) 和 [LOAN/LoansGeneral/Loans.rdf](https://github.com/edmcouncil/fibo/blob/master/LOAN/LoansGeneral/Loans.rdf)。

## 新增关系

- **classifiesCollateralOwnership**：`OwnershipInterest` → `Collateral`（`one-to-many`）
- **hasLienPosition**：`Collateral` → `LenderLienPosition`（`many-to-one`）

## 第 4 步图（与第 3 步的差异）

<ontology-embed id="official/fibo-loans-step-4" diff="official/fibo-loans-step-3" height="460px"></ontology-embed>

*两个分类器实体（OwnershipInterest 和 LenderLienPosition）以风险与承销语义完善了模型。*

## 完整的改编模型

你还可以查看基于相同 FIBO 源概念构建的完整外部子集：

<ontology-embed id="external/fibo/loans-general" height="420px"></ontology-embed>

## 你构建了什么

现在你拥有一个循序渐进的、受 FIBO 启发的贷款本体，涵盖：

| 层次 | 实体 | FIBO 源模块 |
|---|---|---|
| 合同参与方 | Loan、Borrower、Lender | [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) |
| 担保与还款计划 | Collateral、LoanPaymentSchedule | [FBC/DebtAndEquities/Debt](https://github.com/edmcouncil/fibo/tree/master/FBC/DebtAndEquities/Debt) |
| 贷后服务运营 | Servicer、PaymentHistory、PaymentTransaction | [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) + [FBC/ProductsAndServices/ClientsAndAccounts](https://github.com/edmcouncil/fibo/tree/master/FBC/ProductsAndServices/ClientsAndAccounts) |
| 风险分类器 | OwnershipInterest、LenderLienPosition | [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) + [FND/OwnershipAndControl/Ownership](https://github.com/edmcouncil/fibo/tree/master/FND/OwnershipAndControl) |

这是一个坚实的基础，可据此扩展到领域特定模块——抵押贷款类型、HELOC 产品、汽车贷款或小微企业贷款。

## 延伸阅读

- **FIBO GitHub**：[github.com/edmcouncil/fibo](https://github.com/edmcouncil/fibo)
- **FIBO 规范**：[spec.edmcouncil.org/fibo](https://spec.edmcouncil.org/fibo/)
- **EDM Council**：[edmcouncil.org](https://edmcouncil.org/)
- **FIBO 贷款模块**：[LOAN/LoansGeneral/Loans 源代码](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans)
- **FIBO 抵押贷款模块**：[LOAN/RealEstateLoans/Mortgages 源代码](https://github.com/edmcouncil/fibo/tree/master/LOAN/RealEstateLoans/Mortgages)
- **FIBO 债务模块**：[FBC/DebtAndEquities/Debt 源代码](https://github.com/edmcouncil/fibo/tree/master/FBC/DebtAndEquities/Debt)
- **FIBO 客户与账户模块**：[FBC/ProductsAndServices/ClientsAndAccounts 源代码](https://github.com/edmcouncil/fibo/tree/master/FBC/ProductsAndServices/ClientsAndAccounts)

## 许可

本实验课中引用的所有 FIBO 本体内容：

- **版权**归 EDM Council, Inc. 与 Object Management Group, Inc. 所有（确切年份范围请见模块头）
- **许可**遵循 [MIT 许可证](https://opensource.org/licenses/MIT)

MIT 许可证允许在保留版权声明的前提下使用、修改和再分发本体文件，包括用于商业目的。本实验课中的本体文件是为教育目的创建的改编子集。

```quiz
Q: 在抵押品模型中加入 LenderLienPosition 的主要价值是什么？
- 它取代了对借款人信息的需求
- 它捕获贷款人债权的优先顺位，这对信用风险和损失建模至关重要 [correct]
- 它存储还款时间戳
- 它自动确定贷款利率
> 留置权顺位捕获债权优先级（例如第一留置权与次级留置权），这直接影响止赎时的受偿预期。这对承销、组合风险模型和监管资本计算至关重要——这是 FIBO 债务与股权模块中的一个关键概念。
```
