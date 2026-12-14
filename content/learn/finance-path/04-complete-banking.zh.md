---
title: 完整的银行模型
description: 添加 Loan 和 Investment 完善银行本体——连接信贷产品和投资组合持仓。
---

## 金融产品

除了基础账户和交易之外，银行还提供两大类产品：

- **Loans**——银行出借资金的信贷产品
- **Investments**——客户用于增长财富的持仓

添加这些内容可以补全整体图景，并创造出有趣的多路径关系。

## Loan（贷款）

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `loanId` | string | ✓ |
| `principal` | decimal (USD) | |
| `apr` | decimal (%) | |
| `term` | integer (months) | |
| `status` | string | |

`term` 是一个以月为单位的整数——这是持续时间属性的常见模式。`apr`（年化利率，Annual Percentage Rate）使用百分比单位。

## Investment（投资）

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `holdingId` | string | ✓ |
| `symbol` | string | |
| `shares` | decimal | |
| `purchasePrice` | decimal (USD) | |
| `currentValue` | decimal (USD) | |

`symbol` 属性（例如 MSFT、AAPL）标识股票。同时拥有 `purchasePrice` 和 `currentValue` 可以计算收益/亏损。

## 新增关系

四个关系连接这些金融产品：

- **has_loan**——`Customer` → `Loan`（一对多）
  一个客户可以拥有多笔贷款。

- **funds**——`Account` → `Loan`（一对多）
  账户是贷款还款的支付来源。

- **holds**——`Customer` → `Investment`（一对多）
  客户的投资组合。

- **linked_to**——`Account` → `Investment`（一对多）
  经纪账户与投资持仓相关联。

> **多路径模式：** Investment 通过*两条*不同的路径连接到 Customer：直接通过 `holds`，以及间接通过 `Account → linked_to`。这种冗余是有意为之——它同时建模了所有权（谁持有它？）和资金来源（哪个账户为它提供支持？）。

## 完整的图

<ontology-embed id="official/finance-step-3" diff="official/finance-step-2" height="500px"></ontology-embed>

*完整的银行与金融本体：5 个实体、6 个关系。Loan 和 Investment 同时通过 Customer 和 Account 连接。*

## 完整模型能做什么

| 问题 | 图路径 |
|---|---|
| 哪些高风险客户拥有大额贷款？ | Customer (riskProfile=high) → Loan (principal > 100K) |
| 我们最重要客户的投资组合价值是多少？ | Customer → Investment (sum currentValue) |
| 哪些账户同时为贷款和投资提供资金？ | Account → Loan AND Account → Investment |
| 哪些客户的投资收益超过了其贷款成本？ | Customer → Investment (currentValue) vs Customer → Loan (principal × apr) |

## GQL 查询示例

查找投资组合价值超过其贷款本金总额的客户：

```gql
MATCH (c:Customer)-[:holds]->(inv:Investment),
      (c)-[:has_loan]->(loan:Loan)
WITH c, SUM(inv.currentValue) AS portfolio, SUM(loan.principal) AS debt
WHERE portfolio > debt
RETURN c.name, portfolio, debt
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Customer, Account | 2 | 所有权、金融标识符 |
| 2 | Transaction | 3 | 活动追踪、日期时间精度 |
| 3 | Loan, Investment | 5 | 金融产品、多路径关系 |

## 关键要点

1. **所有权链**（Customer → Account → Transaction）支持合规查询
2. **日期时间精度**对金融数据至关重要
3. **多路径关系**对同一连接的不同方面进行建模
4. **持续时间属性**（以月为单位的 term）使用带单位的整数
5. 金融本体描述数据形状——敏感数据留在源系统中

```quiz
Q: 为什么 Investment 既连接到 Customer（通过“holds”）又连接到 Account（通过“linked_to”）？
- 这是个错误——只需要一个关系
- 每个关系建模不同的方面：所有权与资金来源 [correct]
- Investment 至少需要两个关系才有效
- 一对多关系总是成对出现
> “holds”关系回答“谁拥有这项投资？”，而“linked_to”回答“哪个账户为它提供资金？”。这是两个不同的问题，答案也可能不同（例如，一个联名账户为某人的投资提供资金）。
```

你已完成银行与金融学习路径！从[本体目录](#/catalogue)加载任意步骤，即可交互式地探索它。
