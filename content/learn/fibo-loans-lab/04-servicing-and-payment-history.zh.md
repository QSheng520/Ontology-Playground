---
title: 贷后服务与还款历史
description: 使用 FIBO 的贷后服务机构与可审计的还款事件扩展模型。
---

## 运营生命周期

在发起之后，贷款进入贷后服务运营。FIBO 通过两个模块对此转变进行建模：

- **Servicer** — 负责收取和处理还款的组织（改编自 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 中的 `fibo-loan-ln-ln:Servicer`）
- **PaymentHistory** — 汇总的还款记录（改编自 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 中的 `fibo-loan-ln-ln:PaymentHistory`，后者扩展了 [FBC/ProductsAndServices/ClientsAndAccounts](https://github.com/edmcouncil/fibo/tree/master/FBC/ProductsAndServices/ClientsAndAccounts) 中的交易记录模式）
- **PaymentTransaction** — 原子级还款事件（改编自 `fibo-loan-ln-ln:IndividualPaymentTransaction`，后者本身基于 `fibo-fbc-pas-caa:IndividualTransaction`）

这反映了真实贷款平台如何将合同意图与执行日志分开。

## 新增属性

### Servicer

| 属性 | 类型 | 说明 |
|---|---|---|
| `servicerId` | string | 标识符 |
| `organizationName` | string | 贷后服务组织的名称 |

### PaymentHistory

| 属性 | 类型 | 说明 |
|---|---|---|
| `paymentHistoryId` | string | 标识符 |

### PaymentTransaction

| 属性 | 类型 | 说明 |
|---|---|---|
| `paymentTransactionId` | string | 标识符 |
| `amount` | decimal (USD) | 还款金额 |
| `postedAt` | datetime | 还款被记录的时间 |

## 新增关系

- **servicedBy**：`Loan` → `Servicer`（`many-to-one`）——多笔贷款可由同一组织提供贷后服务
- **hasPaymentHistory**：`LoanPaymentSchedule` → `PaymentHistory`（`one-to-one`）——将计划预期与实际记录关联起来
- **hasIndividualPayment**：`PaymentHistory` → `PaymentTransaction`（`one-to-many`）——每份历史记录包含许多交易事件

## 审计追踪

借助这些链接，你可以在模型中追踪一条清晰的路径：

`Loan` → `LoanPaymentSchedule` → `PaymentHistory` → `PaymentTransaction`

该路径支持审计查询、拖欠分析和贷后服务质量指标——这正是本体驱动的数据集成之所以有价值的图遍历类型。

> **FIBO 参考**：在生产级 FIBO 中，贷后服务与还款历史模式连接了 LOAN 和 FBC 模块：`Loan` 关联到贷款专用账户，还款历史建模为交易记录，单笔还款交易则捕获事件级事实。我们简化后的模型保留了这一核心模式。参见 [LOAN/LoansGeneral/Loans](https://github.com/edmcouncil/fibo/tree/master/LOAN/LoansGeneral/Loans) 和 [FBC/ProductsAndServices/ClientsAndAccounts](https://github.com/edmcouncil/fibo/tree/master/FBC/ProductsAndServices/ClientsAndAccounts)。

## 第 3 步图（与第 2 步的差异）

<ontology-embed id="official/fibo-loans-step-3" diff="official/fibo-loans-step-2" height="420px"></ontology-embed>

*三个新实体（Servicer、PaymentHistory、PaymentTransaction）构成了用于跟踪贷款生命周期事件的运营层。*

```quiz
Q: 哪个实体应包含 amount 和 postedAt 这类原子级还款事件？
- Loan
- Servicer
- PaymentHistory
- PaymentTransaction [correct]
> PaymentHistory 是聚合容器。原子事件属于 PaymentTransaction，它存储用于对账和审计追踪的事件级细节。这种分离遵循 FIBO 将聚合记录与单笔交易区分开的建模模式。
```
