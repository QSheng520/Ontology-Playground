---
title: 核心贷款三元组
description: 使用属性和关系，对 FIBO 的基础贷款三角——Loan、Borrower 和 Lender——进行建模。
---

## 合同核心

每个贷款系统都从 FIBO 贷款与债务模块中的三个核心概念开始：

- **Loan** — 债务工具与合同封装（`LOAN/LoansGeneral/Loans`）
- **Borrower** — 承担还款义务的参与方角色（`FBC/DebtAndEquities/Debt`）
- **Lender** — 提供初始资金的参与方角色（`FBC/DebtAndEquities/Debt`）

在 FIBO 的 OWL 本体中，这些分别建模为 `fibo-loan-ln-ln:Loan`、`fibo-fbc-dae-dbt:Borrower` 和 `fibo-fbc-dae-dbt:Lender`。
LOAN 模块会导入并约束这些参与方角色概念，以供贷款特定场景使用。我们简化了类层次结构，但保留了核心语义。

## 关键属性

### Loan

| 属性 | 类型 | 说明 |
|---|---|---|
| `loanId` | string | 标识符 |
| `principalAmount` | decimal (USD) | 最初合同约定的金额 |
| `isInterestOnly` | boolean | 借款人在初始期限内是否只支付利息 |

### Borrower

| 属性 | 类型 | 说明 |
|---|---|---|
| `borrowerId` | string | 标识符 |
| `name` | string | 参与方名称 |
| `creditScore` | integer | 承销指标（例如 FICO 评分） |

### Lender

| 属性 | 类型 | 说明 |
|---|---|---|
| `lenderId` | string | 标识符 |
| `name` | string | 组织名称 |
| `lenderType` | string | 分类（例如 "bank"、"credit union"、"mortgage company"） |

## 关系

FIBO 将贷款参与方角色建模为从合同对象指向参与方的关系：

- **owedBy**：`Loan` → `Borrower`（`many-to-one`）——一笔贷款恰好由一个借款人承担，但一个借款人可以持有多笔贷款
- **originatedBy**：`Loan` → `Lender`（`many-to-one`）——一笔贷款由一家贷款人发起，但一家贷款人可以发起多笔贷款

> **FIBO 参考**：在完整的 FIBO 模型中，借款人和贷款人是通过债务与贷款本体使用的合同参与方角色概念，其角色语义建立在参与方与合同模式之上。为清晰起见，我们采用简化的直接实体模型。参见 [FBC Debt](https://github.com/edmcouncil/fibo/tree/master/FBC/DebtAndEquities/Debt)、[LOAN LoansGeneral](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 和 [FND Parties](https://github.com/edmcouncil/fibo/tree/master/FND/Parties)。

## 第 1 步图

<ontology-embed id="official/fibo-loans-step-1" height="340px"></ontology-embed>

*三个实体和两个关系构成核心贷款三角——这是每个 FIBO 贷款模型的基础。*

```quiz
Q: 哪个关系最能体现贷款的还款责任？
- Borrower → Loan (originatedBy)
- Loan → Borrower (owedBy) [correct]
- Lender → Loan (owedBy)
- Loan → Lender (hasCollateral)
> 在该模型中，贷款通过 `owedBy` 指向借款人，使还款义务从合同对象出发得到明确表达。这遵循了 FIBO 从工具到参与方进行方向性建模的模式。
```
