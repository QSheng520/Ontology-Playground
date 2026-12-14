---
title: 客户与账户
description: 定义 Customer 和 Account——银行的基础——以及它们的所有权关系和金融属性。
---

## 银行的基础

每家金融机构都从两个核心概念开始：

- **Customer**——谁持有账户？
- **Account**——资金在哪里存储和管理？

这一对概念构成了任何银行本体的基础。其他所有金融产品都通过它们连接。

## 定义实体

### Customer（客户）

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `customerId` | string | ✓ |
| `name` | string | |
| `ssn` | string | |
| `creditScore` | integer | |
| `riskProfile` | string | |

`creditScore` 是一个整数（300–850），用于贷款决策。`riskProfile` 属性记录银行为合规和监控而做出的评估。

> **敏感数据说明：** 像 `ssn` 这样的属性在本体中作为元数据出现——它们描述*存在*哪些数据，而不是实际的值。本体是模式，不是数据库。

### Account（账户）

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `accountNumber` | string | ✓ |
| `type` | string | |
| `balance` | decimal (USD) | |
| `interestRate` | decimal (%) | |
| `openDate` | date | |

`type` 属性区分支票账户、储蓄账户和经纪账户。`interestRate` 使用百分比单位。

## 所有权关系

- **owns**——`Customer` → `Account`（一对多）
  一个客户可以拥有多个账户（支票、储蓄、经纪），但每个账户只属于一个客户。

## 目前的图

<ontology-embed id="official/finance-step-1" height="300px"></ontology-embed>

*Customer 和 Account 通过所有权关系连接。简单，但却是基础。*

## 我们学到了什么

- **整数属性**适合表示分数和评级（creditScore）
- **百分比单位**（%）表示基于比率的属性
- **owns** 关系建立了基本的所有权链
- 本体描述的是数据的*形状*，而不是数据本身——像 SSN 这样的敏感字段只是元数据

```quiz
Q: 为什么 creditScore 被建模为整数而不是字符串？
- 字符串更难存储在数据库中
- 整数类型支持数值比较和范围查询（例如 creditScore > 700） [correct]
- 信用评分总是恰好三位数
- 整数占用的存储空间更少
> 通过使用整数类型，本体表明 creditScore 支持数值操作——比较、范围、平均值和阈值。字符串属性无法向查询引擎传达这种能力。
```

接下来，我们将添加 Transaction，用于追踪账户活动。
