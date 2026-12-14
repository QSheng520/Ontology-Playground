---
title: 任职记录
description: 添加 Assignment 作为连接实体，对员工、部门和职位之间的人员配置历史建模。
---

## 人员配置历史的问题

员工可以随着时间在部门或职位之间调动。一个部门可以容纳许多员工。一个职位可以随着时间由不同的人担任。

这不是简单的一对一结构。

## 将 Assignment 作为连接实体

创建 **Assignment**，用于连接：

- `Employee` -> `Assignment`（一对多）
- `Assignment` -> `Department`（多对一）
- `Assignment` -> `Position`（多对一）

Assignment 持有关系的上下文。

### Assignment 属性

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `assignmentId` | string | ✓ |
| `startDate` | date | |
| `endDate` | date | |
| `isPrimary` | boolean | |

有了 `startDate` 和 `endDate`，你可以回答历史性问题，例如：

- “第二季度谁在财务部门？”
- “今年哪些员工换了部门？”

## 设计模式实践

这是许多领域都使用的同一种通用模式：

- 学生-课程，通过选课（Enrollment）
- 客户-产品，通过订单行项目
- 员工-部门-职位，通过任职记录（Assignment）

当关系需要自己的属性时，就使用连接实体。

```quiz
Q: Assignment 应该成为独立实体的主要原因是什么？
- 它能让图中的图标选择更美观
- 它承载 startDate 和 endDate 等关系专属属性 [correct]
- 它消除了对标识符的需求
- 它阻止多对一关系
> Assignment 存储随着时间推移的人员配置上下文。这些属性属于关系，而不是单独属于 Employee、Department 或 Position。
```

接下来，我们添加绩效评估，以完成人力资源分析模型。
