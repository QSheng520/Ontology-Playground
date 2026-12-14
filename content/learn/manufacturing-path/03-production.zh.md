---
title: 生产跟踪
description: 添加 Work-Order 和 Part 来跟踪正在生产的内容——将机器与其制造产出连接起来。
---

## 从监控到生产

传感器告诉我们机器的*运行状况*，但我们还需要知道它们在生产*什么*。**Work-Order** 和 **Part** 实体为工厂模型添加了生产跟踪。

添加生产跟踪后，可以实现：
- “本班次哪台机器生产的零件最多？”
- “有多少工单落后于计划？”
- “CNC-01 目前正在制造哪些零件？”

## Work-Order 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `workOrderId` | string | ✓ |
| `priority` | string | |
| `status` | string | |
| `startDate` | date | |
| `dueDate` | date | |

工单同时具有 `startDate` 和 `dueDate`——支持计划遵守情况的计算。结合 `priority`，可支持生产计划查询。

## Part 实体

| 属性 | 类型 | 标识符？ |
|---|---|---|
| `partId` | string | ✓ |
| `name` | string | |
| `material` | string | |
| `weight` | float | |
| `tolerance` | float | |

`tolerance` 属性定义可接受的制造偏差。公差更紧的零件需要更高精度的机器——这是生产计划中的一个关键约束。

## 新关系

- **assigned_to**——`Work-Order` → `Machine`（多对一）
  工单被分配给特定机器进行生产。

- **produces**——`Work-Order` → `Part`（一对多）
  一个工单生产一个或多个零件。

- **has_part**——`Machine` → `Part`（一对多）
  机器生产零件（从产出的角度）。

> **生产链：** `Machine ← Work-Order → Part` 这条链通过一个调度实体将设备与产出连接起来。这类似于医疗领域中 Appointment 连接 Patient 和 Provider 的方式——中间的实体表示事件。

## 不断扩展的图

<ontology-embed id="official/manufacturing-step-2" diff="official/manufacturing-step-1" height="400px"></ontology-embed>

*Work-Order 和 Part 加入图中，为物联网基础添加生产跟踪。diff 显示了新增内容。*

## 我们学到了什么

- **生产链**通过调度实体（Work-Order）将设备与产出连接起来
- **双日期属性**（startDate/dueDate）支持计划遵守情况跟踪
- **公差属性**编码制造精度要求
- 工厂模型现在同时覆盖监控（传感器）和生产（工单）

```quiz
Q: Part 实体上的 tolerance 属性表示什么？
- 允许存在缺陷的零件最大数量
- 可接受的制造偏差——超出公差的零件需要更高精度的机器 [correct]
- 制造该零件允许的时间
- 零件能承受的温度范围
> 公差定义零件的实际尺寸可以偏离规格的程度。更紧的公差需要更高精度的机器和更严格的质量控制——这使其成为生产计划中的关键约束。
```

接下来，我们将添加 Quality-Check 来闭合生产循环。
