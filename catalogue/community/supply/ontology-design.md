# 工厂产线、设备、备件与维护文档 Ontology 设计方案

> 状态：Implemented v1.0
>
> 数据依据：`catalogue/community/supply/map.json`（2026-12-18 盘点）
> 当前交付：已生成并收录 `catalogue/community/supply/supply/ontology.rdf` 与 `metadata.json`；本文件继续说明语义模型、产线字典、数据映射规则和后续实例转换边界。

## 1. 背景与目标

`map.json` 是一份工厂维护知识的索引快照，包含文档页、设备/模块图片、基本条件（BC）图片与表格行。目标是在 Ontology Playground 中建立一个可浏览、可查询、可追溯的维护领域本体，支持以下问题：

1. 从产线或设备出发，找到相关手册、规程、SOP、OPL、备件目录和图片证据。
2. 按备件的故障说明或设备的基本条件文字筛选，快速回到设备、模块和原始图片证据。
3. 从文档页或备件图片出发，反查它适用于哪些设备、模块和产线。
4. 评估文档与证据覆盖情况，例如哪些设备有手册但没有备件图，哪些备件缺少名称或故障描述。

本阶段不覆盖库存数量、采购订单、供应商、工单、人员排班、维修历史和预测性维护算法，除非后续提供相应数据源。

## 2. 数据盘点

### 2.1 规模

| 项目 | 数量 | 说明 |
| --- | ---: | --- |
| 顶层记录 | 352 | 346 条文档记录、5 条设备/模块总览图片记录、1 条设备实拍记录 |
| 唯一文档 | 346 | 全部具有唯一 `global_id`；包含 329 条普通文档记录和 17 条 `bc_document` |
| 文档类型 | 13 | `WI`、`OPL`、`OM`、`EM`、`SPC`、`SOP`、`MM`、`CIL`、`TEM`、`PPT`、`IM`、`PM`、`BC` |
| 文档格式 | 4 | `docx`、`xlsx`、`pdf`、`pptx` |
| 文档页 | 9,388 | 每页有唯一 `unit_id`，并同时具有 Markdown 与图片路径 |
| 当前数据涉及的产线 | 2 | `LLP`（棒棒糖）、`IC`（冰淇淋）；完整产线字典见 6.5 |
| 设备/工位编码 | 27 | `LLP` 21 个、`IC` 6 个；当前数据中没有独立 `line_id` 字段 |
| BC 文档 | 17 | 15 份属于 `LLP/BU400`，2 份属于 `IC` |
| BC 图片 | 230 | 备件或基本条件图片 |
| BC 表格行 | 232 | 149 行包含 `failure_mode`，按原始文本去重后为 109 条 |
| 模块编码 | 15 | BC 明细中的 `A-1-A`、`B-2`、`C-3` 等 |
| 原始备件编码 | 172 | 含少量图片文件名型 token，不能全部视为正式备件编码 |
| 唯一媒体引用 | 9,627 | 9,388 个页面图片、230 个 BC 图片、9 个设备/总览图片 |

### 2.2 重要数据事实

1. `map.json` 有 `workshop` 和 `equip_id`，但没有 `line_id`、`factory_id` 或正式的设备到产线映射；完整产线范围由业务确认的 7 个目录补充定义。
2. 所有 `global_id` 都以 `YNG` 开头，可保留为工厂范围和来源前缀，但不能据此补造工厂名称。
3. 只有 `BU400` 和 `BNB800` 两条记录显式提供 `equip_name`，其余设备名称需要从目录或业务清单人工确认。
4. `IC-DIN-BC-001` 和 `IC-PKG-BC-001` 的 BC 行是基本条件参数，例如“压缩空气入口压力”，没有 `part_code` 和 `module_code`，不能把它们当作备件；首版只作为文档证据或设备摘要，不单独建实体。
5. 模块编码和备件编码都有局部复用。相同 `part_code` 可能对应不同设备限定名称，例如同时出现带 `BU300` 和 `BU400` 的名称，因此不能直接用裸编码作为全局实例键。
6. 一些 `part_code` 实际是 `IMG_...` 图片文件名，不能直接提升为正式备件编码。
7. `source` 为 `"null"`、`page_count` 为字符串等原值需要规范化，但原始值应保留用于追溯。

## 3. 建模原则

1. **领域语义优先于目录结构**：目录只用于来源定位，不直接等同于业务实体。
2. **控制图规模**：采用 7 个核心实体类型，与相邻生产线和供应链 ontology 的 7 至 9 类规模保持一致。
3. **证据可追溯**：文档、页面、图片和表格行都保留原始 ID 或路径。
4. **局部编码使用复合键**：设备、模块、备件采用包含上级范围的实例键，同时保留原始编码属性。
5. **维护说明保持简单**：故障现象作为 `SparePart` 的可选文字属性，基本条件作为 `Equipment` 的可选摘要属性；只有后续出现复杂筛选需求时再拆成独立实体。
6. **固定产线字典**：使用业务确认的 7 个目录作为产线范围。`GEN` 表示全厂通用范围，其余 6 个表示具体产品或手工产线。
7. **本体与实例分离**：Catalogue 条目保存模式（类、属性、关系），不把 9,000 多个页面实例塞入 `ontology.rdf`。

## 4. 实体设计

### 4.1 概念关系

```mermaid
graph LR
    PL[ProductionLine] -->|containsEquipment| EQ[Equipment]
    EQ -->|hasModule| MOD[EquipmentModule]
    MOD -->|hasSubmodule| MOD
    MOD -->|containsPart| PART[SparePart]
    DOC[KnowledgeDocument] -->|documents| EQ
    DOC -->|hasPage| PAGE[DocumentPage]
    DOC -->|includesMedia| MEDIA[MediaAsset]
    PAGE -->|usesImage| MEDIA
    MEDIA -->|depictsEquipment| EQ
    MEDIA -->|depictsModule| MOD
    MEDIA -->|depictsPart| PART
```

### 4.2 实体清单

| 实体类型 | 领域含义 | 标识属性 | 核心属性 | `map.json` 依据 |
| --- | --- | --- | --- | --- |
| `ProductionLine` | 全厂通用范围或一类产品的产线 | `lineId` | `lineName`、`sourceFolder`、`displayOrder`、`lineScope` | 业务确认的 7 个目录；当前 `map.json` 只包含 `LLP`、`IC` 数据 |
| `Equipment` | 产线上的设备或工位 | `equipmentKey` | `equipmentCode`、`equipmentName`、`equipmentType`、`sourcePath`、`basicCondition` | `equip_id`、设备目录；`equipmentName` 仅在少数记录中显式存在，`basicCondition` 可选 |
| `EquipmentModule` | 设备下的功能模块或子模块 | `moduleKey` | `moduleCode`、`moduleName`、`moduleLevel` | `module_code`、`module_name`、`equipment_overview_photos.level` |
| `SparePart` | 模块中的备件或可更换部件 | `partKey` | `partCode`、`partName`、`originalFilename`、`partNameStatus`、`failureMode` | BC 图片和 BC 行中的 `part_code`、`part_name`、`orig_filename`、`failure_mode` |
| `KnowledgeDocument` | 手册、规程、SOP、OPL、培训资料、BC 等文档 | `globalId` | `docId`、`title`、`docType`、`format`、`pageCount`、`sourceFile`、`libraryFile` | 346 条文档记录 |
| `DocumentPage` | 文档中的证据页或检索单元 | `unitId` | `pageNumber`、`sectionTitle`、`markdownPath` | 9,388 个 `pages[]` 条目 |
| `MediaAsset` | 页面图片、备件图、模块图或设备实拍 | `assetId` | `assetType`、`relativePath`、`label`、`originalFilename`、`sourceRecordId` | 页面 `image`、BC `photo`、设备/总览 `photo` |

### 4.3 关键属性约束

#### 标识键

- `ProductionLine.lineId`：固定使用 `GEN`、`LLP`、`IC`、`GUM`、`SKT`、`DD`、`SUG`；完整目录名保留在 `sourceFolder`。
- `Equipment.equipmentKey`：建议由 `YNG/lineId/equipmentCode` 组成，当前可生成 `YNG/LLP/BU400`。
- `EquipmentModule.moduleKey`：建议由 `equipmentKey/moduleCode` 组成，解决不同设备复用 `A-1-A` 等模块编码的问题。
- `SparePart.partKey`：建议由 `equipmentKey/moduleCode/partCode` 组成，解决相同备件编码跨设备冲突的问题。
- `KnowledgeDocument.globalId`、`DocumentPage.unitId` 可直接使用源数据，当前均唯一。
- `MediaAsset.assetId`：可由 `relativePath` 规范化或哈希得到；`relativePath` 本身在源数据中唯一。

#### 属性类型

- `docType` 使用枚举：`WI`、`OPL`、`OM`、`EM`、`SPC`、`SOP`、`MM`、`CIL`、`TEM`、`PPT`、`IM`、`PM`、`BC`。在业务未确认缩写全称前，不擅自扩写。
- `format` 使用枚举：`docx`、`xlsx`、`pdf`、`pptx`。
- `lineScope` 使用枚举：`shared`、`production`。`GEN` 取 `shared`，其余产线取 `production`。
- `moduleLevel` 使用枚举：`module`、`submodule`。
- `partNameStatus` 使用枚举：`named`、`unnamed`、`candidate`，用于隔离 `IMG_...` 或不完整名称。
- `assetType` 使用枚举：`pageImage`、`partPhoto`、`overviewPhoto`、`equipmentPhoto`。
- `SparePart.failureMode` 和 `Equipment.basicCondition` 都是可选字符串，保留业务原文，不做复杂分类或拆分。
- 路径字段全部保留源数据中的相对路径，不改写为不存在的本地绝对路径。

## 5. 关系设计

| 关系 | 方向 | 基数 | 说明 |
| --- | --- | --- | --- |
| `containsEquipment` | `ProductionLine` -> `Equipment` | one-to-many | 一条产线包含多台设备或工位 |
| `hasModule` | `Equipment` -> `EquipmentModule` | one-to-many | 一台设备具有多个模块 |
| `hasSubmodule` | `EquipmentModule` -> `EquipmentModule` | one-to-many | 表达 `A` -> `A-1` -> `A-1-A` 的层级；只连接已确认的父子编码 |
| `containsPart` | `EquipmentModule` -> `SparePart` | one-to-many | 一个模块包含多个备件条目 |
| `documents` | `KnowledgeDocument` -> `Equipment` | many-to-many | 一份文档可覆盖多台设备，一台设备也可有多份文档 |
| `hasPage` | `KnowledgeDocument` -> `DocumentPage` | one-to-many | 文档由页面组成 |
| `includesMedia` | `KnowledgeDocument` -> `MediaAsset` | one-to-many | 文档关联 BC 图片、设备图或其他证据图 |
| `usesImage` | `DocumentPage` -> `MediaAsset` | one-to-one | 页面与其渲染图片对应 |
| `depictsEquipment` | `MediaAsset` -> `Equipment` | many-to-one | 设备实拍或总览图指向设备 |
| `depictsModule` | `MediaAsset` -> `EquipmentModule` | many-to-one | 模块或子模块图指向模块 |
| `depictsPart` | `MediaAsset` -> `SparePart` | many-to-one | 备件图指向备件；不能确认时留空 |

## 6. `map.json` 映射规则

### 6.1 文档标准记录

- 一条 `doc_id` 记录生成一个 `KnowledgeDocument`。
- 每个 `pages[]` 条目生成一个 `DocumentPage`，页面 `image` 生成一个 `pageImage` 类型的 `MediaAsset`。
- `global_id` 用作文档标识，`unit_id` 用作页面标识，避免拼接名称造成冲突。
- `documents` 关系只连接到有明确设备上下文的文档；跨设备共用情况需通过 `equip_id` 或人工清单确认。

### 6.2 备件型 BC 文档

- `bc_document` 本身仍是 `KnowledgeDocument`，不另建 `BCDocument` 类，避免文档类型膨胀。
- 当 BC 图片同时具备备件语境、可识别的 `part_code` 和可用的备件名称时，生成 `SparePart` 候选，并生成 `partPhoto` 类型的 `MediaAsset`。
- `failure_mode` 非空且能定位到明确备件时，直接写入 `SparePart.failureMode` 字符串；不拆故障类型，也不新增故障实体。
- 只有图片名或图片时间戳、没有正式编码和名称的 token 不直接生成确认态备件，保留为候选证据。
- 同一编码在不同设备下出现不同名称时不合并实例，通过复合 `partKey` 保持设备限定语义。

### 6.3 参数型 BC 文档

- `IC-DIN-BC-001`、`IC-PKG-BC-001` 等行即使字段名为 `part_name`，只要缺少备件编码且语义为条件或参数，就不生成 `SparePart`。
- 不逐行建模基本条件参数。表内细节继续保存在原始 BC 文档和 `MediaAsset` 中。
- 如业务需要设备级提示，可在 `Equipment.basicCondition` 中保存一句摘要；没有摘要时该属性留空。

### 6.4 设备与模块图片

- `equipment_overview_photos` 和 `equipment_photos` 不新增“图片分组”实体，直接生成 `overviewPhoto` 或 `equipmentPhoto` 类型的 `MediaAsset`。
- `related_bc_docs` 作为可追溯的来源引用保存在映射阶段；如后续需要查询，可通过图片所在文档或 `sourceRecordId` 追溯。
- 模块编号中 `A`、`B`、`C` 与 `A-1`、`A-1-A` 的父子关系必须先通过总览图和业务确认，不能仅按字符串前缀自动建立全部层级。

### 6.5 产线字典

产线范围固定为以下 7 个。`GEN` 是“全厂通用”范围，其余 6 个是具体产线：

| `lineId` | `lineName` | `sourceFolder` | `displayOrder` | `lineScope` |
| --- | --- | --- | ---: | --- |
| `GEN` | 全厂通用 | `00_GEN_全厂通用` | 0 | `shared` |
| `LLP` | 棒棒糖 | `01_LLP_棒棒糖` | 1 | `production` |
| `IC` | 冰淇淋 | `02_IC_冰淇淋` | 2 | `production` |
| `GUM` | 口香糖 | `03_GUM_口香糖` | 3 | `production` |
| `SKT` | 彩虹糖 | `04_SKT_彩虹糖` | 4 | `production` |
| `DD` | 大大手工线 | `05_DD_大大手工线` | 5 | `production` |
| `SUG` | 瑞士糖 | `06_SUG_瑞士糖` | 6 | `production` |

- 当前 `map.json` 只包含 `LLP` 和 `IC` 的数据；`GEN`、`GUM`、`SKT`、`DD`、`SUG` 先作为完整产线字典保留，等待后续数据进入。
- 设备目录的第一级目录用于确定 `lineId`；`map.json` 中的 `workshop` 值也可直接对应已出现的 `LLP`、`IC`。
- 产线通过 `containsEquipment` 关联设备。`GEN` 用于全厂通用设备或共享资产，不把 `equip_id` 当作产线标识。
- 现有 `LLP` 与 `IC` 设备目录下的设备可直接归属对应产线；对于尚未出现的目录，不做无依据的设备归属推断。

## 7. 典型查询场景

1. “BU400 的 A-1-A 模块有哪些备件、故障说明和图片？”
2. “包含‘破膜’故障说明的备件分别位于哪些模块和设备？”
3. “多道包装机有哪些基本条件摘要，原始 BC 文档和图片在哪里？”
4. “哪些设备有操作或维护手册，但没有备件图和图片证据？”
5. “这份 WI 或 OPL 覆盖哪些设备、模块或备件，页面证据在哪里？”

这些场景要求图中的关系保持有向、名称短、路径可回溯。文档页和图片作为证据节点保留，不在模型中只存一个没有出处的文本字段。

## 8. 实施计划

### 阶段 1：设计评审（已完成）

- 已确认 7 类实体和 11 条关系。
- 已确认不单独建立故障现象和基本条件参数实体，均改为简单文字属性或文档证据。
- 已确认使用 7 条固定产线：`GEN`、`LLP`、`IC`、`GUM`、`SKT`、`DD`、`SUG`。
- 已确认本体放在当前目录下的 `catalogue/community/supply/supply/` 子目录。

### 阶段 2：生成可编辑本体（已完成）

按确认结果，在当前目录的 `supply/` 子目录生成：

```text
catalogue/community/supply/
├── map.json
├── ontology-design.md
└── supply/
    ├── metadata.json
    └── ontology.rdf
```

目录发现说明：采用标准的 `community/<owner>/<slug>/` 结构。`catalogue/community/supply/supply/` 会编译为 `community/supply/supply`，可直接在 Catalogue 页面中打开；`map.json` 和本设计稿保留在上一级 `catalogue/community/supply/` 目录中。

建议的元数据基线：

```json
{
  "name": "Factory Maintenance and Asset Knowledge",
  "description": "An ontology for factory production lines, equipment modules, spare parts, maintenance notes, manuals, pages, and visual evidence.",
  "category": "manufacturing",
  "author": "QSheng520",
  "tags": [
    "factory",
    "production-line",
    "equipment",
    "spare-parts",
    "maintenance",
    "manual"
  ]
}
```

实现后执行：

```bash
npm run validate -- catalogue/community/supply/supply/ontology.rdf
npm run catalogue:build
npx tsc --noEmit
npm run build
```

### 阶段 3：可选的实例数据转换

如需把 `map.json` 真正转换为实例图，再单独增加转换脚本和归一化产物，建议输出到独立的数据目录，而不是写入 catalogue 的 `ontology.rdf`。转换脚本至少需要：

- 校验 346 个 `global_id` 和 9,388 个 `unit_id` 的唯一性。
- 校验设备、模块、备件复合键。
- 将 `failure_mode` 写入备件文字属性，把参数型 BC 保留为文档与图片证据。
- 统计未映射的产线、未命名设备和候选备件。
- 生成可重复运行的校验报告。

## 9. 验收标准

1. 7 个实体均有清晰描述、唯一标识属性、3 至 8 个核心属性和至少一条关系。
2. 每条关系具有动词名称、方向、基数和简短说明。
3. 产线字典完整包含 `GEN`、`LLP`、`IC`、`GUM`、`SKT`、`DD`、`SUG` 七项。
4. `map.json` 中四类主要数据结构都有明确映射：普通文档、BC 文档、设备/模块图片、文档页面。
5. 不把参数行误判成备件，不把图片文件名误判成正式备件编码，不把设备编码误判成产线编码。
6. 本体文件位于 `catalogue/community/supply/supply/`，由 catalogue 编译器收录为 `community/supply/supply`，RDF 校验与构建通过。

## 10. 待确认问题

1. 当前 `map.json` 只有 `LLP`、`IC` 数据；其余 5 条产线是否后续会提供同结构目录或数据文件？
2. 后续是否需要在 `ontology.rdf` 之外生成 `map.json` 的实例数据转换产物？
3. 文档类型缩写是否已有正式业务全称？如没有，首版保留原编码。
