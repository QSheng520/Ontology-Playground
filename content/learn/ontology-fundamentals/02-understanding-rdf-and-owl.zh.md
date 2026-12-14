---
title: 理解 RDF 与 OWL
description: 了解本体如何用 RDF/OWL 表示——语义网中描述类、属性和关系的标准语言。
---

## 什么是 RDF？

**RDF**（Resource Description Framework，资源描述框架）是 W3C 标准，用于将信息描述为由相互连接资源构成的图。RDF 中的一切都是用**三元组**表达的：主语 → 谓语 → 宾语。

```
:Customer  rdf:type       owl:Class .
:name      rdf:type       owl:DatatypeProperty .
:name      rdfs:domain    :Customer .
:name      rdfs:range     xsd:string .
```

上面的三元组表示：“存在一个名为 Customer 的类，它有一个名为 name 的属性，该属性是字符串。”

## OWL 建立在 RDF 之上

**OWL**（Web Ontology Language，Web 本体语言）在 RDF 基础上扩展了更丰富的建模能力——基数约束、类层次结构和逻辑公理。对于本体设计，关键的 OWL 构造是：

| OWL 概念 | 对应 | 示例 |
|-------------|---------|---------|
| `owl:Class` | 实体类型 | `Customer`、`Product` |
| `owl:DatatypeProperty` | 具有原始值的属性 | `name`（string）、`price`（decimal） |
| `owl:ObjectProperty` | 实体之间的关系 | `placedBy`（Order → Customer） |
| `rdfs:domain` / `rdfs:range` | 属性属于哪个实体 / 它的类型 | `price` 属于 `Product`，类型为 `xsd:decimal` |

## 命名空间让一切无歧义

RDF 中的每个资源都有全局唯一的 **URI**。为了避免到处写长 URI，RDF/XML 使用**命名空间前缀**：

```xml
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
         xmlns:owl="http://www.w3.org/2002/07/owl#"
         xmlns="https://mycompany.com/ontology/">
```

`xmlns=` 默认命名空间意味着 `<owl:Class rdf:about="Customer">` 实际上就是 `https://mycompany.com/ontology/Customer`。

## 读取 RDF/OWL 文件

下面是一个最小本体，包含一个实体类型和一个属性：

```xml
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"
         xmlns:rdfs="http://www.w3.org/2000/01/rdf-schema#"
         xmlns:owl="http://www.w3.org/2002/07/owl#"
         xmlns:xsd="http://www.w3.org/2001/XMLSchema#"
         xmlns="https://example.com/shop/">

  <!-- Entity type: Product -->
  <owl:Class rdf:about="Product">
    <rdfs:label>Product</rdfs:label>
  </owl:Class>

  <!-- Property: productName (string, identifier) -->
  <owl:DatatypeProperty rdf:about="productName">
    <rdfs:domain rdf:resource="Product"/>
    <rdfs:range rdf:resource="http://www.w3.org/2001/XMLSchema#string"/>
    <rdfs:label>productName</rdfs:label>
  </owl:DatatypeProperty>
</rdf:RDF>
```

Ontology Playground 可以直接导入这样的文件——你也可以可视化设计并导出为 RDF。

<ontology-embed id="official/ecommerce" height="400px"></ontology-embed>

*E-Commerce 本体展示了一个更丰富的示例，包含多个实体类型以及连接它们的对象属性。*

## JSON 与 RDF——何时使用哪种

| | JSON | RDF/OWL |
|---|------|---------|
| **可读性** | 易于阅读和编辑 | 冗长但精确 |
| **工具** | 任意文本编辑器 | 语义网工具、SPARQL 端点 |
| **互操作性** | 特定于应用 | W3C 标准，普遍理解 |
| **最适合** | 快速原型、应用配置 | 正式数据模型、跨系统集成 |

Ontology Playground 同时支持两种格式：在可视化编辑器中设计，导出为 JSON 以便快速使用，或导出为 RDF/OWL 以便正式发布。

## 关键要点

- RDF 将知识表示为**主语 → 谓语 → 宾语**三元组
- OWL 在 RDF 之上增加了类、数据属性和对象属性
- 命名空间让 URI 简短且无歧义
- Playground 可以导入和导出标准 RDF/OWL——无需手工编码

```quiz
Q: 在 RDF 中，信息表示为：
- 带有行和列的表格
- JSON 键值对
- 主语 → 谓语 → 宾语三元组 [correct]
- 二进制数据流
> RDF 使用三元组——即通过谓语将主语连接到宾语的三部分陈述——来把信息描述为由相互连接资源构成的图。
```

```quiz
Q: owl:ObjectProperty 表示什么？
- 具有原始值（如字符串）的属性
- 两个实体类型之间的关系 [correct]
- 本体的命名空间
- 对数据类型的约束
> 在 OWL 中，ObjectProperty 定义两个类（实体类型）之间的关系，例如将 Order 连接到 Customer 的 "placedBy"。DatatypeProperty 则用于原始值。
```
