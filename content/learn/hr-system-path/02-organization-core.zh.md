---
title: 组织核心
description: 定义 Employee、Department 和 Position，为核心组织结构建模。
---

## 构建组织骨架

每个人力资源本体都从三个核心实体开始：

- **Employee**——你劳动力中的个人
- **Department**——组织工作的业务单元
- **Position**——描述职责和层级的角色定义

这三个实体为招聘、汇报和劳动力规划提供了最低限度的结构。

## 实体设计

### Employee

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `employeeId` | string | ✓ |
| `name` | string | |
| `hireDate` | date | |
| `employmentStatus` | enum | |
| `jobLevel` | enum | |

`employeeId` 是稳定的业务标识符。避免使用像电子邮件这样可变的属性作为主键。

### Department

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `departmentId` | string | ✓ |
| `name` | string | |
| `budget` | decimal | |
| `status` | enum | |

部门预算允许在同一张图中进行资源规划和成本中心分析。

### Position

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `positionId` | string | ✓ |
| `title` | string | |
| `level` | enum | |
| `salaryBand` | string | |

Position 将角色定义与当前被分配到该角色的人区分开来。

## 为什么这种分离很重要

如果你把这些概念合并成一个“EmployeeProfile”实体，就会失去以下方面的灵活性：

- 历史人员配置变化
- 角色转换
- 在招聘之前就存在的空缺职位

分离的实体能让模型保持清晰且可扩展。

```quiz
Q: 为什么要把 Position 建模为独立实体，而不是只把角色字段直接存储在 Employee 上？
- 因为本体工具要求至少有三个实体
- 因为 Position 是可复用的角色定义，可以独立于特定员工存在 [correct]
- 为了减少关系的数量
- 为了避免使用标识符属性
> Position 表示角色本身（title、level、salaryBand），而 Employee 表示一个人。将二者分离可以支持空缺职位、角色转换，以及更清晰的人员配置分析。
```

接下来，我们添加 Assignment，用来记录谁在何时、何处填补了哪个角色。
