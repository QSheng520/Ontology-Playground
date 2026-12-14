---
title: 学术核心
description: 定义 Student、Course 和 Enrollment——支撑学业记录管理的连接实体模式。
---

## 学业记录的基础

学业记录围绕一个核心问题：*哪些学生选修哪些课程，他们的表现如何？* 三个实体回答了这个问题：

- **Student** — 谁在学习？
- **Course** — 教的是什么？
- **Enrollment** — 把学生与课程连同成绩连接起来的记录

## 定义实体

### Student

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `studentId` | string | ✓ |
| `name` | string | |
| `gpa` | float | |
| `enrollmentYear` | integer | |
| `major` | string | |

`gpa` 属性是 float 类型——平均绩点（Grade Point Average）范围为 0.0 到 4.0。这个聚合指标支持学业状况查询和荣誉榜计算。

### Course

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `courseId` | string | ✓ |
| `title` | string | |
| `credits` | integer | |
| `level` | string | |
| `maxEnrollment` | integer | |

`level` 属性（100、200、300、400）表示课程难度和先修要求。`maxEnrollment` 整型属性支持容量规划。

### Enrollment

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `enrollmentId` | string | ✓ |
| `semester` | string | |
| `grade` | string | |
| `enrollDate` | date | |
| `status` | string | |

Enrollment 是一个**连接实体**——它的存在就是为了把 Student 和 Course 连同额外上下文（成绩、学期、状态）连接起来。

## 关系

- **enrolls_in** — `Student` → `Enrollment`（一对多）
  一名学生在多个学期有多个选课记录。

- **for_course** — `Enrollment` → `Course`（多对一）
  每条选课记录都对应一门具体课程。

> **连接实体模式：** 当两个实体之间存在带属性的多对多关系时，你就创建一个连接实体。一名学生选修多门课程。一门课程有多名学生。Enrollment 位于两者之间，承载成绩、学期和状态。这是本体设计中最常见的模式之一。

## 目前的图

<ontology-embed id="official/university-step-1" height="350px"></ontology-embed>

*Student 和 Course 通过 Enrollment 连接——经典的连接实体模式。*

## 我们学到了什么

- **连接实体**（Enrollment）解决带属性的多对多关系
- **浮点属性**（GPA）支持聚合计算和阈值判断
- **整型属性**（credits、maxEnrollment）支持容量和工作量规划
- 学术核心遵循 Student → Enrollment → Course

```quiz
Q: 为什么将 Enrollment 建模为单独的实体，而不是直接的 Student–Course 关系？
- 为了让图拥有更多节点
- 因为 Enrollment 承载自己的属性（成绩、学期、状态），这些属性不属于 Student 或 Course 中的任何一个 [correct]
- 本体要求至少有三个实体
- 不允许实体之间存在直接关系
> 直接的 Student–Course 关系无法承载成绩、学期或状态信息。连接实体模式为关系本身创建一个一等实体，从而支持诸如“这名学生本学期在这门课程中得了什么成绩？”这样的查询——这需要连接上的属性，而不是两端任一实体上的属性。
```

接下来，我们将添加 Professor 来跟踪教师分配。
