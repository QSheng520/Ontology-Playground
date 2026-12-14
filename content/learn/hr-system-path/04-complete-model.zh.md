---
title: 完整的人力资源模型
description: 添加 PerformanceReview，并将完整的人力资源本体应用于真实的劳动力分析问题。
---

## 完成人员分析层

最后一个实体是 **PerformanceReview**。它将评估结果跨评估周期与员工关联起来。

关系：

- `Employee` -> `PerformanceReview`（一对多）

### PerformanceReview 属性

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `reviewId` | string | ✓ |
| `reviewPeriod` | string | |
| `rating` | enum | |
| `reviewDate` | date | |

现在，本体可以在同一张图中支持运营和战略性的人力资源问题。

## 完整图

<ontology-embed id="community/ravi-chandu/hr-system" height="460px"></ontology-embed>

*包含 5 个实体的人力资源系统本体：Employee、Department、Position、Assignment、PerformanceReview。*

## 示例图问题

| 问题 | 图路径 |
|---|---|
| 哪些部门的资深员工最多？ | Department <- Assignment <- Employee（`jobLevel=senior`） |
| 去年哪些员工换了角色？ | Employee -> Assignment（按日期排列的多条记录）-> Position |
| 哪些团队的优秀评估最多？ | Department <- Assignment <- Employee -> PerformanceReview（`rating=outstanding`） |
| 哪些任职记录不再有效？ | Assignment（已设置 `endDate` 或 `isPrimary=false`） |

## 关键要点

1. 将**人**、**组织单元**和**角色**拆分为不同的实体。
2. 使用 **Assignment** 作为连接实体，表示时间感知的人员配置历史。
3. 使用 **PerformanceReview** 将可衡量的结果附加到劳动力实体上。
4. 保持标识符稳定，并通过枚举值控制状态。

```quiz
Q: 哪个实体支持对角色和部门随时间变化的历史分析？
- Employee
- Department
- Assignment [correct]
- PerformanceReview
> Assignment 记录特定员工-部门-职位链接的开始和结束日期。没有它，你就无法清晰地跟踪人员配置历史。
```

你已经完成了人力资源系统路径。在[本体目录](#/catalogue/community/ravi-chandu/hr-system)中打开该模型，或继续在[设计器](#/designer/community/ravi-chandu/hr-system)中迭代。
