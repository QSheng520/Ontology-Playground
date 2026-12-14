---
title: 交易
description: 添加 Transaction 记录，追踪账户上的每一笔借记、贷记和转账。
---

## 追踪活动

没有交易历史的账户只是一个静态余额。添加 **Transaction** 可以记录资金的流动——每一笔消费、存款、转账和费用。

这使得我们可以提出这样的问题：

- “这位客户上个月在餐厅消费了多少？”
- “哪些账户存在异常的交易模式？”
- “每种账户类型的平均交易金额是多少？”

## Transaction 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `transactionId` | string | ✓ |
| `amount` | decimal (USD) | |
| `type` | string | |
| `timestamp` | datetime | |
| `merchant` | string | |

`timestamp` 是 datetime（而不仅仅是 date），因为金融交易需要精度——对于欺诈检测来说，下午 2:30 的一笔消费与 2:31 的一笔消费是不同的。

`merchant` 属性记录交易发生的地点——对消费类别分析很有用。

## 新增关系

- **has_transaction**——`Account` → `Transaction`（一对多）
  每个账户随时间会有许多交易，但每笔交易只属于一个账户。

这扩展了所有权链：`Customer → Account → Transaction`。

## 不断扩展的图

<ontology-embed id="official/finance-step-2" diff="official/finance-step-1" height="400px"></ontology-embed>

*Transaction 增加了活动层。所有权链随之扩展：Customer → Account → Transaction。*

## 我们学到了什么

- **日期时间精度**在金融和合规场景中很重要
- **所有权链**（Customer → Account → Transaction）支持下钻查询
- `merchant` 属性无需添加 Merchant 实体就能开启消费分析
- 每个新实体都深化了你能回答的问题

```quiz
Q: 为什么 Transaction 的 timestamp 使用 datetime 类型而不是 date？
- datetime 是所有时间字段的默认属性类型
- 金融交易需要一天中的时间精度，以支持欺诈检测和审计追踪 [correct]
- date 类型在现代本体中已被弃用
- datetime 比 date 占用更少的存储空间
> 金融合规和欺诈检测需要精确的时间戳。同一日期但相隔几分钟的两笔交易可能表明存在欺诈模式。datetime 同时捕获日期和时间，提供所需的精度。
```

接下来，我们将添加 Loan 和 Investment，以补全银行产品套件。
