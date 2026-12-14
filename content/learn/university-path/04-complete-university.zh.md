---
title: 完整的大学模型
description: 添加 Department 以完成大学本体——将教职工、课程和学生组织成学术项目。
---

## 组织结构

大学被组织成**院系**——容纳教职工、开设课程并授予学位的行政单位。添加 Department 创建了将所有内容联系起来的组织层级。

## Department 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `departmentId` | string | ✓ |
| `name` | string | |
| `building` | string | |
| `budget` | float | |
| `headOfDept` | string | |

`budget` 浮点属性支持资源分配查询。`headOfDept` 属性引用领导该院系的教授——这是组织层级中常见的自引用模式。

## 新关系

- **belongs_to** — `Professor` → `Department`（多对一）
  教授隶属于某个院系。

- **offers** — `Department` → `Course`（一对多）
  院系作为其学术项目的一部分开设课程。

> **组织层级：** Department 位于大学本体的顶层。它向下同时连接 Professor（教职工）和 Course（课程体系）。这种枢纽位置使 Department 非常适合聚合查询：“院系级统计”。

## 完整的图

<ontology-embed id="official/university-step-3" diff="official/university-step-2" height="500px"></ontology-embed>

*完整的大学本体：5 个实体、6 个关系。Department 同时组织教职工和课程体系。*

## 完整模型能做什么

| 问题 | 图路径 |
|---|---|
| 哪些院系的平均学生 GPA 最高？ | Department → Course ← Enrollment ← Student（平均 GPA） |
| 哪些教授教授其院系以外的课程？ | Professor → Department vs Professor → Course → Department |
| 每个院系的选课率是多少？ | Department → Course ← Enrollment（计数） / Course.maxEnrollment |
| 哪些院系拥有最多的终身教职教师？ | Department ← Professor（tenured=true，计数） |

## GQL 查询示例

找出学生表现吃力的院系（平均成绩低于 B）：

```gql
MATCH (d:Department)-[:offers]->(c:Course)<-[:for_course]-(e:Enrollment)<-[:enrolls_in]-(s:Student)
WHERE e.grade IN ['C', 'D', 'F']
RETURN d.name, c.title, COUNT(e) AS struggling_count
ORDER BY struggling_count DESC
```

## 我们构建了什么

| 步骤 | 新增实体 | 累计 | 关键概念 |
|---|---|---|---|
| 1 | Student、Course、Enrollment | 3 | 连接实体、多对多 |
| 2 | Professor | 4 | 传递查询、布尔属性 |
| 3 | Department | 5 | 组织层级、枢纽实体 |

## 关键要点

1. **连接实体**（Enrollment）解决带属性的多对多关系
2. **传递查询**通过遍历多跳路径揭示洞见
3. **布尔属性**（tenured）支持分类过滤
4. **组织层级**（Department）提供聚合分组
5. **枢纽实体**（Department）连接本体的多个分支

```quiz
Q: 为什么 Department 在大学本体中被视为“枢纽实体”？
- 因为它拥有最多的属性
- 因为它同时连接 Professor 和 Course，处于组织层级的顶层 [correct]
- 因为它最后才被添加
- 因为枢纽实体必须拥有 budget 属性
> Department 向下同时连接 Professor（通过 belongs_to）和 Course（通过 offers）。这种双重连接使其成为组织枢纽——非常适合在院系层面组合教职工和课程数据的聚合查询。
```

你已完成大学系统学习路径！从[本体目录](#/catalogue)加载任意步骤即可交互式探索。
