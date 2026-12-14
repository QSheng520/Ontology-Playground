---
title: 教职工
description: 添加 Professor 来跟踪谁教授什么——通过授课分配将教职工与课程和学生连接起来。
---

## 添加教职工

谁教授这些课程？**Professor** 实体增加了教学维度——将教职工与课程连接起来，并进而传递到学生。

添加 Professor 可以支持：
- “哪位教授教授的 400 级课程最多？”
- “Smith 教授课程的平均 GPA 是多少？”
- “哪些终身教职教师教授入门课程？”

## Professor 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `professorId` | string | ✓ |
| `name` | string | |
| `rank` | string | |
| `tenured` | boolean | |
| `officeHours` | string | |

`rank` 属性（Assistant、Associate、Full）反映学术层级。`tenured` 布尔属性支持关于职业保障和机构投入的查询。

## 新关系

- **teaches** — `Professor` → `Course`（一对多）
  一位教授每学期教授一门或多门课程。

- **advises** — `Professor` → `Student`（一对多）
  一位教授指导其学术项目中的学生。

> **传递查询：** 有了 Professor → Course ← Enrollment ← Student，你现在可以提出跨越授课关系的问题：“哪些学生在选修终身教职教授的课程？”这需要遍历 Professor → Course → Enrollment → Student。

## 不断生长的图

<ontology-embed id="official/university-step-2" diff="official/university-step-1" height="400px"></ontology-embed>

*Professor 带着授课和指导关系加入。diff 高亮显示了新增内容。*

## 我们学到了什么

- **布尔属性**（tenured）创建是/否分类以用于过滤
- **传递查询**遍历多个关系以连接相距较远的实体
- **学术职称**遵循已定义的层级（Assistant → Associate → Full）
- 该图现在同时支持以学生为中心和以教职工为中心的查询

```quiz
Q: 跨大学本体的传递查询是什么样子的？
- 查询单个实体的属性
- 遍历多个关系，例如 Professor → Course → Enrollment → Student，以连接相距较远的实体 [correct]
- 根据 ID 查找教授
- 统计系统中课程的数量
> 传递查询是基于图的本体最大的优势之一。通过遍历 Professor → Course → Enrollment → Student，你可以回答诸如“哪些学生在终身教职教授的班级中？”这样的问题——连接那些没有直接关系但通过中间节点相连的实体。
```

接下来，我们将添加 Department 来组织学术结构。
