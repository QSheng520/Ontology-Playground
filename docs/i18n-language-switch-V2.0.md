# 多语言支持（EN / 中文）技术方案 2.0

> 版本：2.0（2026-12-14）  
> 状态：待评审  
> 1.0 已交付：全局 Header 的 EN / 中文切换、全站 UI 文案、`localStorage` 持久化、`<html lang>` 同步。  
> 2.0 增量：Ontology School / 本体学堂页新增可见切换入口，并让课程元数据、文章正文与 quiz 支持英文 / 简体中文。

---

## 1. 背景与目标

Ontology School 目前有 13 个课程、61 篇文章。1.0 语言切换已经覆盖学习页框架文案，例如“Ontology School”“Back to”“Present”等，但文章数据模型中的 `title`、`description`、`html` 仍只有单一语言。用户切到中文后，页面框架变中文，正文仍保持英文。

2.0 的目标是：本体学堂页面右侧提供与全站一致的 **EN / 中文** 切换入口；切换后课程列表、课程详情、文章标题、文章正文、quiz、演示模式都跟随语言选择。对于尚未完成中文翻译的文章，显示英文原文并给出明确的 fallback 提示。

### 2.0 不引入第二个语言状态

语言状态继续复用 1.0 的 `appStore.language`。原因：

- 同一页面不应出现“界面语言”和“文章语言”两套激活语言；
- 从本体学堂返回主应用后，语言体验应一致；
- `<html lang>`、`localStorage`、无障碍播报逻辑已经由 `appStore.setLanguage()` 统一处理；
- 本体学堂没有复用全局 `Header`，因此需要在 `LearnPage` 自己的 header 中增加同款切换入口。

---

## 2. 范围

### 2.1 In scope

| 对象 | 处理方式 |
| --- | --- |
| 本体学堂页 header | 新增 `EN / 中文` 分段按钮，右侧与主题按钮同区域 |
| 课程元数据 | `_meta.md` 的 `title` / `description` 支持可选中文 |
| 文章元数据 | `title` / `description` 支持可选中文 |
| 文章正文 | Markdown 编译后的 HTML 支持可选中文 |
| Quiz | 随所在文章的 localized HTML 一起切换 |
| 演示模式 | 使用当前语言的文章标题和 HTML 重新分页 |
| 未翻译文章 | 中文选择下 fallback 到英文原文，并显示“英文原文”提示 |
| 构建产物 | 仍输出单个 `public/learn.json`，字段扩展为 localized value |

### 2.2 Out of scope

| 对象 | 说明 |
| --- | --- |
| Catalogue 本体标签、图节点名称 | 继续使用 RDF / catalogue 源语言，不在 2.0 翻译 |
| `<ontology-embed>` 图内的本体内容 | 只保证引用位置和 diff 交互不变，本体标签不翻译 |
| 用户导入 RDF、设计器输入、导出 RDF | 属于用户数据和语义内容，不做翻译 |
| `src/embed.tsx` 独立嵌入构建 | 保持 1.0 约定，仍为英文 |
| URL 增加 `?lang=` | 语言继续作为用户偏好持久化，不在 2.0 改路由协议 |
| 自动机器翻译流水线 | 2.0 只定义双语内容格式与人工翻译/审核流程 |

---

## 3. 现状分析

### 3.1 已有可复用能力

- `appStore.language`：`'en' | 'zh'`，默认 `en`，持久化 key 为 `localStorage['language']`。
- `appStore.setLanguage()`：写偏好、同步 `<html lang>`、触发订阅组件更新。
- `useTranslation()` / `t()`：已覆盖本体学堂页面框架文案。
- `Header.tsx` 已有 `.lang-switch` EN / 中文分段按钮样式。
- `compile-learn.ts` 已能把 `content/learn/**/*.md` 编译为 `public/learn.json`，并处理 quiz、sanitize、frontmatter 校验。

### 3.2 需要补齐的部分

- `LearnPage` 有独立 header，目前只有返回、标题、主题按钮，没有语言切换。
- `src/types/learn.ts` 中 `LearnCourse.title` / `description`、`LearnArticle.title` / `description` / `html` 都是 `string`。
- `scripts/compile-learn.ts` 只读取一个 Markdown 正文，不识别 `.zh.md` 并排文件。
- `LearnPage` 的课程卡片、课程详情、文章视图、演示模式直接读取单语言字段。
- 未翻译内容会自然 fallback 英文，但没有 UI 提示，屏幕阅读器也不知道 fallback 片段是英文。

---

## 4. 交互设计

### 4.1 Learn 页 header

本体学堂自己的 header 改为：

```text
[← 返回] [Ontology School]        [EN | 中文] [🌞 / 🌙]
```

- 语言切换器放在主题按钮左侧；
- 复用或抽取全局 `LanguageSwitcher`，保持视觉与主 Header 一致；
- 使用 `role='group'` + `aria-label`；
- `EN` / `中文` 两个按钮分别使用 `aria-pressed` 表示激活态；
- 按钮文本本身保持 `EN`、`中文`，不要被当前语言再翻译；`中文` 按钮继续加 `lang='zh-CN'`；
- 切换时焦点留在当前按钮，不跳转路由，不刷新页面。

### 4.2 语言选择与内容 fallback

| 当前语言 | 数据是否存在中文 | 展示 |
| --- | --- | --- |
| `en` | 不关心 | 英文元数据 + 英文正文 |
| `zh` | `title.zh` / `description.zh` / `html.zh` 存在 | 中文元数据 + 中文正文 |
| `zh` | 中文不存在 | 英文元数据 + 英文正文，并显示“英文原文”提示 |

Fallback 是**整篇正文粒度**，而不是段落级机器混合。即：只要有 `.zh.md`，就按整篇文章使用中文版本；没有 `.zh.md`，整篇显示英文原文。

### 4.3 Fallback 可见性与无障碍

中文选择下遇到英文原文时：

- 在文章 toolbar 中显示一个轻量 badge，例如“英文原文”；
- fallback 的 `<article>` 容器增加 `lang='en'`，避免 `<html lang='zh-CN'>` 导致屏幕阅读器按中文发音朗读英文；
- 英文 fallback 不阻断文章浏览，也隐藏后续中文内容入口；
- 文章列表、课程标题等英文 fallback 文本也应尽量在对应文本元素上补充 `lang='en'`。

### 4.4 演示模式与 quiz

- `PresentationMode` 使用 localized title 和 localized HTML，切换语言后重新计算 slides；
- 如果当前 slide index 超过新语言 slide 数量，clamp 到最后一个有效 slide；
- Quiz 文本来自 localized HTML 编译出的 `data-quiz`，因此中文文章可以有中文题目、选项和解析；
- 本期不做双语同屏对照。

---

## 5. 数据模型

### 5.1 类型定义

新增一个通用 localized value 类型：

```ts
export interface Localized<T> {
  en: T;
  /** Optional translation; absent means runtime must fallback to `en`. */
  zh?: T;
}

export interface LocalizedResolution<T> {
  value: T;
  language: LanguageId;
  fallback: boolean;
}

export function resolveLocalized<T>(
  value: Localized<T>,
  preferred: LanguageId,
): LocalizedResolution<T> {
  if (preferred === 'zh' && value.zh !== undefined) {
    return { value: value.zh, language: 'zh', fallback: false };
  }
  return {
    value: value.en,
    language: 'en',
    fallback: preferred === 'zh' && value.zh === undefined,
  };
}
```

### 5.2 `src/types/learn.ts` 目标结构

```ts
export interface LearnArticle {
  slug: string;
  order: number;
  embed?: string;
  reviewStatus?: string;
  title: Localized<string>;
  description: Localized<string>;
  html: Localized<string>;
}

export interface LearnCourse {
  slug: string;
  type: 'path' | 'lab';
  icon: string;
  title: Localized<string>;
  description: Localized<string>;
  articles: LearnArticle[];
}

export interface LearnManifest {
  generatedAt: string;
  courses: LearnCourse[];
}
```

输出示例：

```json
{
  "generatedAt": "2026-12-14T00:00:00.000Z",
  "courses": [
    {
      "slug": "ontology-fundamentals",
      "type": "path",
      "icon": "📚",
      "title": {
        "en": "Ontology Fundamentals",
        "zh": "本体基础"
      },
      "description": {
        "en": "From first principles to hands-on design.",
        "zh": "从基础概念到动手设计。"
      },
      "articles": [
        {
          "slug": "what-is-an-ontology",
          "order": 1,
          "title": {
            "en": "What is an ontology?",
            "zh": "什么是本体？"
          },
          "description": {
            "en": "Start with the core idea.",
            "zh": "从核心概念开始。"
          },
          "html": {
            "en": "<p>...</p>",
            "zh": "<p>...</p>"
          }
        }
      ]
    }
  ]
}
```

未翻译文章的 `html` 只包含 `en`，不输出 `zh: null` 或空字符串。

---

## 6. 内容目录与编译器设计

### 6.1 双语文件布局

保持英文文件为 source of truth，中文使用并排 sidecar：

```text
content/learn/
  ontology-fundamentals/
    _meta.md                              # 英文课程元数据，source of truth
    _meta.zh.md                           # 可选中文课程 title / description
    01-what-is-an-ontology.md             # 英文文章，source of truth
    01-what-is-an-ontology.zh.md          # 可选中文文章
    02-understanding-rdf-and-owl.md
    02-understanding-rdf-and-owl.zh.md
```

命名规则：

- 英文默认文件继续使用现有 `<file>.md`，不要求改成 `.en.md`；
- 中文文件必须是 `<file>.zh.md`，且与英文文件一一对应；
- `_meta.zh.md` 只补充可本地化字段；
- 不使用独立的 `content/learn/zh/` 目录，避免课程结构和文章清单漂移。

### 6.2 中文 sidecar frontmatter

`_meta.zh.md` 示例：

```md
---
title: 本体基础
description: 从基础概念到动手设计，系统理解并构建本体。
---
```

`01-what-is-an-ontology.zh.md` 示例：

````md
---
title: 什么是本体？
description: 从现实业务对象出发，理解本体、实体类型和关系。
---

## 为什么需要本体

中文正文……

```quiz
Q: 本体的主要作用是什么？
- 只用于画图
- 描述业务实体、属性和关系 [correct]
- 替代数据库
- 只用于导出 RDF
> 本体用统一模型描述业务实体、属性和关系。
```
````

### 6.3 Source-of-truth 规则

| 字段 | source of truth | 中文 sidecar 是否可覆盖 | 说明 |
| --- | --- | --- | --- |
| `slug` | 英文 `_meta.md` / 英文文章 | 否 | 保证 URL 不随语言变化 |
| `order` | 英文文章 | 否 | 保证课程步骤顺序一致 |
| `type` | 英文 `_meta.md` | 否 | 课程类型不是文本展示内容 |
| `icon` | 英文 `_meta.md` | 否 | 保持课程识别一致 |
| `embed` | 英文文章 | 否 | 中英文应引用同一本体步骤 |
| `reviewStatus` | 英文文章 | 否 | 审核状态属于 lesson 级状态 |
| `title` / `description` | 英文文件 | 是 | 供 localized value 输出 |
| 正文 / quiz | 英文文件 | 是 | 编译、sanitize 后进入 `html.zh` |

如果中文 sidecar 中也写了 `slug`、`order`、`embed`、`reviewStatus`，编译器可以接受但必须校验它与英文文件完全一致；不一致时构建失败。这样既允许复制完整 frontmatter，又不允许造成 URL 或 lesson 状态漂移。

### 6.4 编译器校验

`compile-learn.ts` 需要增加以下校验：

1. `.zh.md` 必须存在同名英文 `.md`；孤立的中文文章或 `_meta.zh.md` 构建失败。
2. 中文文章 frontmatter 必须有非空 `title` 和 `description`。
3. 中文正文不能为空。
4. 中文正文必须能通过 `marked.parse()` 和 `sanitizeLearnHtml()`。
5. 中文 quiz 与英文 quiz 的 quiz block 数量一致，且每个中文 quiz 满足现有 `Q:`、options、`[correct]` 校验。
6. 中文文章与英文文章的 `<h2>` 数量一致，保证演示模式分页结构基本一致；确有结构性例外时必须修改校验并说明原因。
7. 同一课程内英文文章 `slug` 不能重复。
8. 英文文章删除或重命名后，对应 `.zh.md` 必须同步处理，否则构建失败。
9. `html.zh` 只有在 sidecar 成功编译后才输出。

### 6.5 构建产物策略

2.0 继续输出一个 `public/learn.json`：

- 优点：运行时仍一次 fetch，语言切换是纯内存选择，体验最接近 1.0 的“无刷新即时切换”；
- 当前内容约 61 篇，未翻译文章不会重复英文 HTML，因此初期 JSON 增量可控；
- `LearnPage` 不需要维护两个语言 manifest 的加载/缓存状态；
- 如果未来文章规模显著增长，可在 3.0 拆分为 `learn.en.json` / `learn.zh.json` 或按课程懒加载；2.0 不做。

构建命令保持不变：

```bash
npm run learn:build
```

---

## 7. 运行时渲染改造

### 7.1 组件层

| 组件 / 区域 | 修改 |
| --- | --- |
| `Header.tsx` | 抽取可复用 `LanguageSwitcher`，原位置行为不变 |
| `LearnPage.tsx` | header 增加 `LanguageSwitcher` |
| `CourseCatalogue` | 课程 `title` / `description` 用 `resolveLocalized()` |
| `CourseDetail` | 课程与文章 `title` / `description` 用 `resolveLocalized()` |
| `ArticleView` | 文章标题、fallback badge、toolbar 使用 localized 数据 |
| `ArticleContent` | 使用 localized HTML 分段渲染 |
| `PresentationMode` | 使用 localized title / HTML 计算 slides，并 clamp slide index |
| `AppFooter`（如出现在 learn 页） | 继续走既有 `t()`，不读取 learn content |

### 7.2 Fallback 判断

```tsx
const { language } = useTranslation();
const html = resolveLocalized(article.html, language);
const title = resolveLocalized(article.title, language);

<article
  className="learn-article-content"
  lang={html.fallback ? 'en' : undefined}
>
```

课程卡片和列表中的英文 fallback 文本也用类似方式标注：

```tsx
const title = resolveLocalized(course.title, language);
const description = resolveLocalized(course.description, language);
```

### 7.3 Badge 文案

新增字典 key：

```ts
'learn.fallbackEnglish': 'English original',
'learn.fallbackEnglishHelp': 'This article is not available in Simplified Chinese yet.',
```

中文对应：

```ts
'learn.fallbackEnglish': '英文原文',
'learn.fallbackEnglishHelp': '这篇文章暂无简体中文版本。',
```

只在 `language === 'zh' && html.fallback` 时显示。英文界面不需要显示 badge。

---

## 8. 文件清单

| 类型 | 文件 |
| --- | --- |
| 新增 | `src/components/LanguageSwitcher.tsx` |
| 新增 | `src/i18n/localized.ts`（或 `src/i18n/localizedValue.ts`） |
| 修改 | `src/types/learn.ts`：localized course / article 类型 |
| 修改 | `scripts/compile-learn.ts`：识别 `.zh.md` / `_meta.zh.md`，输出 localized manifest |
| 修改 | `src/components/LearnPage.tsx`：语言切换、localized 渲染、fallback |
| 修改 | `src/components/Header.tsx`：复用 `LanguageSwitcher` |
| 修改 | `src/styles/app.css`：learn header 内 language switcher 与 fallback badge |
| 修改 | `src/i18n/locales/en.ts`、`src/i18n/locales/zh.ts`：fallback 文案 |
| 修改 | `public/learn.json`：由 `npm run learn:build` 重新生成 |
| 修改 | `docs/learn-content-guide.md`：双语内容格式与翻译规范 |
| 修改 | `README.md` / `README.zh-CN.md`、`TODO.md`：功能与路线更新 |
| 修改 | 相关 `*.test.tsx` / `*.test.ts` |

---

## 9. 实施步骤

### Step 1：类型与编译器

1. 新增 `Localized<T>` 和 `resolveLocalized()`；
2. 修改 `src/types/learn.ts`；
3. 修改 `compile-learn.ts`，支持 `_meta.zh.md` 和 `*.zh.md`；
4. 重新生成 `public/learn.json`；
5. 补编译器单测和现有 quiz/sanitize 测试。

建议提交：`feat(i18n): add localized learn content model`

### Step 2：Learn 页语言切换入口

1. 从 `Header.tsx` 抽取 `LanguageSwitcher`；
2. 在 `LearnPage` header 加入语言切换器；
3. 保持全局语言与持久化行为；
4. 补 Learn 页切换器测试。

建议提交：`feat(i18n): add language switcher to Ontology School`

### Step 3：localized 渲染

1. 课程列表和课程详情读取 localized metadata；
2. 文章视图、quiz、presentation 读取 localized HTML；
3. 添加中文 fallback badge 和 `lang='en'`；
4. 更新受影响的测试 fixture。

建议提交：`refactor(i18n): render localized learn content`

### Step 4：翻译试点

先用一个课程或一篇文章打通内容、审核和 UI 流程：

- 推荐：`content/learn/ontology-fundamentals/_meta.zh.md`
- 推荐：`content/learn/ontology-fundamentals/01-what-is-an-ontology.zh.md`
- 运行 `npm run learn:build`；
- 在中文模式下验证课程卡、课程详情、文章、quiz、演示模式。

建议提交：`feat(i18n): add Chinese pilot Ontology School lesson`

### Step 5：文档与路线

1. 更新 `docs/learn-content-guide.md`；
2. 更新 README 的 Bilingual UI 描述；
3. 更新 `TODO.md` 中 P2 项；
4. 按 AGENTS 约定对完整分支 diff 启动独立只读 code review。

建议提交：`docs(i18n): document bilingual learning content workflow`

---

## 10. 测试与验收

### 10.1 编译器测试

覆盖以下场景：

- 仅英文文章时输出 `title.en` / `description.en` / `html.en`；
- 有 `.zh.md` 时输出可选 `zh` 字段；
- `_meta.zh.md` 不改变 `slug` / `type` / `icon`；
- 中文文章继承英文 `order` / `embed` / `reviewStatus`；
- 孤立 `.zh.md` 构建失败；
- `slug` / `order` / `embed` / `reviewStatus` 与英文不一致时构建失败；
- 中文 frontmatter 缺 `title` 或 `description` 构建失败；
- 中文 quiz 数量与英文不一致构建失败；
- 中文 HTML 经过同样的 sanitize 校验；
- `learn.json` 不输出空 `zh` 字段。

### 10.2 运行时测试

- `resolveLocalized()`：
  - `en` 始终取 `en`；
  - `zh` 存在时取 `zh`，`fallback=false`；
  - `zh` 不存在时取 `en`，`fallback=true`；
- `LearnPage`：
  - header 能点击 EN / 中文；
  - 切换中文后课程与文章标题变化；
  - 未翻译文章显示英文原文和 fallback badge；
  - 已翻译文章显示中文正文；
  - quiz 中文内容可正常交互；
  - presentation 在语言切换后 slide index 不越界；
  - 刷新后语言偏好保持；
  - 清空 `localStorage` 后回到默认 EN。

### 10.3 无障碍测试

- 语言切换器是可聚焦按钮组；
- 每个语言按钮有正确 `aria-pressed`；
- `aria-label` 跟随当前 UI 语言；
- fallback 英文片段有 `lang='en'`；
- 键盘切换后焦点仍在切换器；
- 深色 / 浅色 / 主题色下 badge 和 switcher 对比度达标；
- `npm run test:a11y` 通过。

### 10.4 验收清单

- [ ] 本体学堂页 header 可见 EN / 中文切换；
- [ ] 默认 EN 时学习页与 1.0 现状一致；
- [ ] 切到中文后页面框架、课程元数据、已翻译文章正文即时变化；
- [ ] 未翻译文章显示英文原文和“英文原文”提示；
- [ ] URL、文章 `slug`、步骤顺序不随语言变化；
- [ ] quiz 与演示模式跟随语言；
- [ ] 刷新页面后语言保持；
- [ ] `<html lang>` 正确同步；
- [ ] `npm run learn:build` 通过；
- [ ] `npm run build` 通过；
- [ ] `npm run test` 通过；
- [ ] `npx tsc --noEmit` 通过；
- [ ] `npm run test:a11y` 通过；
- [ ] README、TODO、Learning Content Guide 已更新。

---

## 11. 翻译流程与质量门槛

### 11.1 翻译范围

中文 `.zh.md` 应翻译：

- 文章标题和描述；
- 正文段落、列表、表格说明；
- H2/H3 标题；
- quiz 问题、选项、解析；
- 面向人类的提示和说明。

不应翻译：

- 代码块和命令；
- RDF / OWL 标识符；
- 本体实体、属性、关系 ID；
- 文件名、API 名称；
- `<ontology-embed>` 的 `id`、`diff` 属性；
- 品牌名和专有名词，除非项目已有稳定中文译法。

### 11.2 结构保持

翻译者必须保持：

- Markdown heading 层级；
- `<h2>` 分页边界；
- fenced code block；
- quiz block 数量和正确答案语义；
- `<ontology-embed>` 位置与属性；
- 原文中的列表和表格语义。

### 11.3 审核流程

继续使用现有 Ontology School review workflow：

1. 新增 `.zh.md` 的 PR 中，将对应英文 lesson 的 `reviewStatus` 设为 `under-human-review`；
2. 创建 lesson review issue，`Lesson Path` 填对应英文 lesson 路径；
3. Reviewer 检查中文术语、业务含义、quiz 答案和本体引用是否一致；
4. Review 通过后按现有流程移除 `reviewStatus`；
5. 自动化 PR 重新编译 `public/learn.json`。

这样可以复用现有 lesson 级审核状态，不需要 2.0 额外引入一套中文翻译状态机。

---

## 12. 风险与对策

| 风险 | 对策 |
| --- | --- |
| `.zh.md` 与英文原文漂移 | 编译器校验 slug/order/embed/reviewStatus、quiz 数量和 H2 数量；英文更新时要求同步中文或暂时删除中文 sidecar |
| 翻译质量不一致 | sidecar PR 走现有人工审核；建立术语表和保留词规则 |
| `learn.json` 变大 | 初期只为已翻译文章输出 `zh`；超过性能阈值后拆分语言 manifest 或按课程懒加载 |
| 现有测试 fixture 使用 string 字段 | 一次性迁移到 `Localized<string>`，测试 helper 统一构造 localized value |
| fallback 中混入英文导致读屏语言错误 | 对 fallback 容器/文本添加 `lang='en'` |
| 中文正文结构破坏演示模式 | 校验 H2 与 quiz 数量；presentation 中 clamp slide index |
| Catalogue / embed 图内容仍英文 | 明确列为 2.0 非目标，文档中说明；后续可在 3.0 规划 catalogue bilingual labels |
| 部分内容已中文、部分英文造成体验割裂 | 中文下用 fallback badge 明示原文语言；按课程优先级推进翻译 |

---

## 13. 里程碑

| 阶段 | 内容 | 出口条件 |
| --- | --- | --- |
| M1 | 类型、编译器、localized manifest | `learn:build` / `build` / tests 通过 |
| M2 | Learn 页 switcher + localized 渲染 | 中英切换、fallback、a11y 验证通过 |
| M3 | 试点翻译 | 至少 1 篇完整中文文章通过 review 并在 UI 中可见 |
| M4 | 批量翻译 | 按 foundational course → domain paths → labs 推进；每批独立 PR |
| M5 | 文档与 review | README / TODO / content guide 更新，完整 diff 通过独立 code review |

---

## 14. 版本说明

- **1.0**：全局语言基础设施与 UI chrome。
- **2.0**：本体学堂文章内容双语化；新增 Learn 页语言入口； localized course/article metadata、正文、quiz 和 fallback。
- **3.0 候选**：语言级 manifest 拆分、catalogue bilingual labels、embed widget 双语化。
