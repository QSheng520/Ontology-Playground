---
title: 场景概览
description: 什么是 FIBO、它从何而来，以及我们将在本实验课中构建什么。
---

## 什么是 FIBO？

**金融行业业务本体**（Financial Industry Business Ontology，FIBO）是由 [EDM Council](https://edmcouncil.org/) 与[对象管理组织](https://www.omg.org/)（Object Management Group，OMG）共同开发的行业标准本体族。它为金融工具、参与方、合同和监管概念提供了一套形式化、机器可读的词汇表。

FIBO 是：

- **开源的**，遵循 [MIT 许可证](https://opensource.org/licenses/MIT)
- **托管在 GitHub** 上：[edmcouncil/fibo](https://github.com/edmcouncil/fibo)
- **以 OWL 本体形式发布**：[spec.edmcouncil.org/fibo](https://spec.edmcouncil.org/fibo/)
- **自 2012 年起持续开发**，并获得大型金融机构、监管机构和标准组织的贡献

> **来源**：本实验课中的概念主要改编自 `LOAN/LoansGeneral/Loans`，并辅以 `FBC/DebtAndEquities/Debt`、`FBC/ProductsAndServices/ClientsAndAccounts` 和 `FND/OwnershipAndControl/Ownership` 中的概念。完整源模块请见 [FIBO GitHub 仓库](https://github.com/edmcouncil/fibo)。

## 为什么设置本实验课

FIBO 规模庞大——包含数百个本体模块，覆盖证券、衍生品、公司行为、指数等。仅 `LOAN` 领域就横跨多个子模块：

| FIBO 模块 | 涵盖内容 |
|---|---|
| `LOAN/LoansGeneral/Loans` | 贷款生命周期概念（贷款、贷后服务、还款历史、留置权与所有权分类器） |
| `FBC/DebtAndEquities/Debt` | 借款人与贷款人角色、抵押品、担保协议、债务条款 |
| `FBC/ProductsAndServices/ClientsAndAccounts` | 还款历史所使用的交易记录与单笔交易 |
| `LOAN/RealEstateLoans/Mortgages` | 房地产特定的约束（房地产抵押品与抵押贷款构造） |
| `FND/OwnershipAndControl/Ownership` | 贷款所有权分类器复用的所有权语义 |

*（来源：[FIBO 本体结构](https://github.com/edmcouncil/fibo/tree/master/LOAN)）*

本实验课提取了一个便于教学、聚焦贷款合同与还款流程的子集，让你无需浏览完整的模块层次结构即可学习 FIBO 建模模式。

## 我们将构建什么

在四个循序渐进的步骤中，我们将构建一个包含 10 个实体类型和 10 个关系的 **Loans 本体**：

1. **核心贷款三元组** — `Loan`、`Borrower`、`Lender`
2. **抵押品与还款计划** — `Collateral`、`LoanPaymentSchedule`
3. **贷后服务与还款历史** — `Servicer`、`PaymentHistory`、`PaymentTransaction`
4. **风险分类器** — `OwnershipInterest`、`LenderLienPosition`

## 该模型支持的真实问题

- 哪些有抵押品的贷款处于次级留置权顺位？
- 哪些借款人的本金超过阈值的贷款是只付息贷款？
- 还款交易模式如何因贷后服务机构而异？
- 哪些所有权结构与还款问题相关？

## 许可与署名

本实验课改编自 EDM Council 的 FIBO 本体：

- **版权**：EDM Council, Inc. 与 Object Management Group, Inc.（确切年份范围请见模块头）
- **许可证**：[MIT 许可证](https://opensource.org/licenses/MIT)
- **源仓库**：[github.com/edmcouncil/fibo](https://github.com/edmcouncil/fibo)
- **规范**：[spec.edmcouncil.org/fibo](https://spec.edmcouncil.org/fibo/)

本实验课中的本体文件是经过简化的、适合课堂使用的改编版本。它们保留了 FIBO 的核心语义，同时降低了复杂度，以便逐步讲解。

```quiz
Q: 哪个组织负责开发和维护 FIBO？
- 世界银行
- EDM Council 与对象管理组织（OMG） [correct]
- 欧洲中央银行
- W3C Web 本体工作组
> FIBO 由 EDM Council（企业数据管理委员会）与对象管理组织合作开发。它采用 MIT 许可证开源，并托管在 GitHub 的 edmcouncil/fibo。
```
