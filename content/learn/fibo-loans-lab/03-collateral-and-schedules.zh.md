---
title: 抵押品与还款计划
description: 使用 FIBO 的抵押品和还款计划概念，加入担保协议与还款节奏。
---

## 从合同到结构

当你加入 FIBO 中的两个概念后，贷款才具有运营意义：

- **Collateral** — 为还款提供担保的资产（改编自 [FBC/DebtAndEquities/Debt](https://github.com/edmcouncil/fibo/tree/master/FBC/DebtAndEquities/Debt) 中的 `fibo-fbc-dae-dbt:Collateral`）
- **LoanPaymentSchedule** — 还款预计如何随时间进行（改编自 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 中的 `fibo-loan-ln-ln:LoanPaymentSchedule`）

这些新增内容涵盖 FIBO 关注的两个核心问题：**担保协议**与**时间性义务**。

## 新增属性

### Collateral

| 属性 | 类型 | 说明 |
|---|---|---|
| `assetType` | string | 标识符——资产类型（例如 "real property"、"vehicle"、"securities"） |
| `appraisedValue` | decimal (USD) | 评估时的市场价值 |

> **FIBO 参考**：在完整本体中，债务抵押品建模为 `fibo-fbc-dae-dbt:Collateral`，可表示有形与无形的质押资产。在 FIBO 抵押贷款模块（[LOAN/RealEstateLoans/Mortgages](https://github.com/edmcouncil/fibo/tree/master/LOAN/RealEstateLoans/Mortgages)）中，`LoanSecuredByRealEstate` 将抵押品约束为 `fibo-fnd-plc-rp:RealProperty`，并通过 `owl:Restriction` 块链接到 `SecurityAgreement`。

### LoanPaymentSchedule

| 属性 | 类型 | 说明 |
|---|---|---|
| `scheduleId` | string | 标识符 |
| `expectedPayments` | integer | 预计的还款期数 |

## 新增关系

- **securedBy**：`Loan` → `Collateral`（`one-to-many`）——一笔贷款可由多项资产担保
- **repaidBySchedule**：`Loan` → `LoanPaymentSchedule`（`one-to-one`）——每笔贷款有一个主还款计划

## 第 2 步图（与第 1 步的差异）

<ontology-embed id="official/fibo-loans-step-2" diff="official/fibo-loans-step-1" height="380px"></ontology-embed>

*新增实体高亮显示：Collateral 和 LoanPaymentSchedule 为贷款模型扩展了担保与时间结构。*

```quiz
Q: 在 FIBO 中，Collateral 概念源自哪里？
- LOAN/LoansGeneral/Loans
- FBC/DebtAndEquities/Debt [correct]
- FND/Agreements/Contracts
- FND/Places/RealProperty
> Collateral 定义在 FIBO 的 FBC（金融业务与商务）领域下的 DebtAndEquities/Debt 中。它表示用于担保还款义务的质押资产——这是一个适用于所有担保贷款类型（而不仅是抵押贷款）的概念。
```
