# 多语言支持（EN / 中文）技术方案

> 目标：在页面右上角提供 **EN / 中文** 语言切换按钮，默认 `EN`，切换后全站界面文案即时切换为中文，并跨会话记住用户选择。

---

## 1. 背景与需求

当前应用所有界面文案均为硬编码英文，中文用户使用不便。需求要点：

| # | 需求 | 说明 |
| --- | --- | --- |
| 1 | 语言切换入口 | 页面右上角，与主题选择器（Palette 图标）同区域 |
| 2 | 默认语言 | `EN`（不做浏览器语言自动检测，仅手动切换） |
| 3 | 目标语言 | `EN` / `zh`（简体中文） |
| 4 | 即时生效 | 切换后无需刷新页面，全站 UI 文案即时更新 |
| 5 | 记住选择 | 语言偏好持久化到 `localStorage`，刷新后保持 |
| 6 | 不翻译的内容 | 用户数据（导入的本体、RDF 标签、编辑器中的实体/关系名）不属于 UI 文案，不翻译 |

## 2. 现状分析

### 2.1 技术栈（与方案相关部分）

- React 19 + TypeScript（strict）+ Vite 8，纯静态构建
- 全局状态：Zustand（`src/store/appStore.ts`）
- 图标：lucide-react；动画：framer-motion
- 测试：Vitest + Testing Library（`npm run test`），无障碍测试（`npm run test:a11y`）
- 内容编译管线：`scripts/compile-catalogue.ts` → `public/catalogue.json`，`scripts/compile-learn.ts` → `public/learn.json`

### 2.2 英文文案分布

UI 文案目前以字符串字面量直接写在组件里，主要分布：

| 区域 | 组件（`src/components/`） |
| --- | --- |
| 顶栏 | `Header.tsx`（标题、按钮 tooltip、Share/Summary 等）、`AppFooter.tsx` |
| 主面板 | `QuestPanel.tsx`、`InspectorPanel.tsx`、`QueryPlayground.tsx`、`SearchFilter.tsx`、`OntologyStatsPanel.tsx`、`PathFinderPanel.tsx`、`GraphLegend.tsx`、`LargeGraphControls.tsx`、`SemanticDepthSlider.tsx`、`SourceFidelityNote.tsx`、`OntologyGraph.tsx`（图例与无障碍标签） |
| 弹窗 | `WelcomeModal`、`AboutModal`、`HelpModal`、`DataSourcesModal`、`ImportExportModal`、`FabricExportModal`、`GalleryModal`、`OntologySummaryModal`、`NLBuilderModal`、`CommandPalette` |
| 引导 | `GuidedTour.tsx`、`Toast.tsx` |
| 设计器 | `OntologyDesigner.tsx`、`designer/EntityForm.tsx`、`designer/RelationshipForm.tsx`、`designer/DesignerActions.tsx`、`designer/TemplatePicker.tsx`、`designer/SubmitCatalogueModal.tsx` |
| 学习页 | `LearnPage.tsx`（页面框架文案；正文来自 `content/learn/*.md`，见 §6 P2） |

数据层也有英文文案（quests 描述、示例本体、模板名等）：`src/data/quests.ts`、`src/data/questGenerator.ts`、`src/data/sampleOntologies.ts`、`src/data/designerTemplates.ts`、`src/data/ontology.ts`。这部分归入 P2（见 §6）。

### 2.3 可复用的既有模式：主题持久化

`appStore.ts` 已有成熟的偏好持久化模式，语言切换照搬即可：

```ts
// src/store/appStore.ts（现状）
function getInitialTheme(): ThemeId {
  // 读 localStorage['theme']，无效值回退 'dark'
}
// setTheme(theme) → 写 localStorage['theme'] + 更新 store
```

语言状态采用完全一致的模式：`localStorage['language']`，默认 `'en'`。

## 3. 方案选型

| 方案 | 优点 | 缺点 | 结论 |
| --- | --- | --- | --- |
| A. 自研轻量 i18n（类型安全字典 + hook） | 零新依赖；bundle 影响小；`en.ts` 作为 key 源，中文缺 key 在编译期报错；实现量小（约 100 行） | 需自己处理插值/复数（当前只有两种语言、无复数需求，可忽略） | ✅ **推荐** |
| B. react-i18next | 生态成熟，插值/复数/懒加载齐全 | 新增依赖与包体；需学习配置；对两语言场景过重 | 备选（未来 ≥3 种语言时再迁移） |

选 **方案 A**。核心思路：`en.ts` 字典既是英文文案又是 key 的唯一来源（`as const`），`zh.ts` 类型约束为 `Record<TranslationKey, string>`，任何 key 在中文字典缺失都会导致 `tsc` 编译失败——不需要额外的 key 完整性检查脚本。

## 4. 总体设计

### 4.1 语言状态与持久化（`appStore.ts`）

```ts
// 新增类型（或放 src/i18n/types.ts 再由 store 引入）
export type LanguageId = 'en' | 'zh';

// AppState 新增
language: LanguageId;
setLanguage: (lang: LanguageId) => void;

// 初始化：与 getInitialTheme 同模式
function getInitialLanguage(): LanguageId {
  if (typeof window === 'undefined' || !('localStorage' in window)) return 'en';
  try {
    const stored = window.localStorage.getItem('language');
    return stored === 'zh' ? 'zh' : 'en';   // 未知值一律回退 EN
  } catch {
    return 'en';
  }
}

// setLanguage: 写 localStorage['language'] + 更新 store + 同步 <html lang>
```

要点：

- 默认 `'en'`，只有显式存过 `'zh'` 才恢复中文（满足需求 2、5）。
- `setLanguage` 内同步 `document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'`，保证屏幕阅读器按正确语言发音（无障碍要求）。

### 4.2 翻译资源结构（新增 `src/i18n/`）

```
src/i18n/
├── types.ts          # LanguageId、TranslationKey、TranslateFn 类型
├── translate.ts      # t(key, params?) 纯函数（可脱离 React 复用，如 Toast/quest 文案）
├── useTranslation.ts # React hook：订阅 store.language，返回绑定当前语言的 t
└── locales/
    ├── en.ts         # key 源 + 英文文案（as const）
    └── zh.ts         # Record<TranslationKey, string>，缺 key 直接编译报错
```

字典按组件/域分组，key 用点号命名：

```ts
// src/i18n/locales/en.ts
export const en = {
  'header.share': 'Share',
  'header.summary': 'Summary',
  'header.theme': 'Theme',
  'header.language': 'Language',
  'stats.points': 'points',
  'stats.badges': 'badges',
  'toast.questComplete': 'Quest Complete! Earned: {{badge}}',
  // ...按组件域继续分组
} as const;

export type TranslationKey = keyof typeof en;

// src/i18n/locales/zh.ts —— 类型保证与 en 一一对应
import type { TranslationKey } from '../types';
export const zh: Record<TranslationKey, string> = {
  'header.share': '分享',
  'header.summary': '概览',
  // ...
```

插值规则：`t('toast.questComplete', { badge: 'Graph Master' })`，实现上就是简单的 `{{name}}` 字符串替换；本应用无复数/日期本地化需求，不引入 Intl 复杂度（若后续有数字格式化需求再用 `Intl.NumberFormat`）。

### 4.3 `t` 与 `useTranslation`

```ts
// translate.ts —— 不依赖 React
import { en, type TranslationKey } from './locales/en';
import { zh } from './locales/zh';
import type { LanguageId } from './types';

const dicts: Record<LanguageId, Record<TranslationKey, string>> = { en, zh };

export function translate(
  language: LanguageId,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  let text: string = dicts[language][key] ?? dicts.en[key];
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replaceAll('{{' + k + '}}', String(v));
    }
  }
  return text;
}
```

```ts
// useTranslation.ts
import { useAppStore } from '../store/appStore';
import { translate } from './translate';

export function useTranslation() {
  const language = useAppStore((s) => s.language);
  const t = (key: TranslationKey, params?: Record<string, string | number>) =>
    translate(language, key, params);
  return { t, language } as const;
}
```

组件用法（替换硬编码字符串）：

```tsx
const { t } = useTranslation();
// 原：<button title="Share this ontology via link">
<button title={t('header.shareTooltip')} aria-label={t('header.share')}>
```

非组件环境（quest 文案生成、Toast 消息拼接等）直接调用 `translate(useAppStore.getState().language, key)`。

### 4.4 语言切换按钮（右上角）

位置：`Header.tsx` 的 `.header-actions` 容器内，放在主题选择器（Palette）**左侧**，与 `Data Sources` 等图标按钮同一排，即页面右上角。移动端汉堡菜单同步提供切换项。

推荐实现为双态分段按钮（无需下拉菜单，两种语言点一下即切）：

```tsx
<div className='lang-switch' role='group' aria-label={t('header.language')}>
  <button
    className={'lang-option' + (language === 'en' ? ' active' : '')}
    onClick={() => setLanguage('en')}
    aria-pressed={language === 'en'}
  >EN</button>
  <button
    className={'lang-option' + (language === 'zh' ? ' active' : '')}
    onClick={() => setLanguage('zh')}
    aria-pressed={language === 'zh'}
  >中文</button>
</div>
```

样式（`src/styles/app.css`）：复用 `.theme-picker` / `.theme-menu` 的视觉语言（圆角、`var(--border)`、active 高亮色），宽度紧凑，移动端在 `@media` 断点内缩小或收进汉堡菜单。

### 4.5 语言上下文不需要 React Context

语言在 Zustand store 中，所有组件通过 `useTranslation()` 订阅，`setLanguage` 触发的重渲染自然覆盖全站——与现有 `theme` 的分发方式一致，无需额外 Provider。

## 5. 涉及文件清单

| 类型 | 文件 |
| --- | --- |
| 新增 | `src/i18n/types.ts`、`src/i18n/translate.ts`、`src/i18n/useTranslation.ts`、`src/i18n/locales/en.ts`、`src/i18n/locales/zh.ts`、`src/i18n/__tests__/translate.test.ts` |
| 修改 | `src/store/appStore.ts`（language 状态）、`src/components/Header.tsx`（切换按钮 + 文案替换）、§2.2 表中所有组件（文案替换）、`src/styles/app.css`（`.lang-switch`）、受影响的 `*.test.tsx` |
| 不动 | `src/lib/`（RDF 解析/序列化等与 UI 无关）、`src/embed.tsx`（独立嵌入构建，见 §6）、`scripts/`（P2 之前不动） |

文案替换工作量是本需求的大头（约 30 个组件、数百条字符串），建议按组件域拆成多个小提交（见 §7），每步可编译、可测试。

## 6. 翻译范围与分阶段计划

| 阶段 | 范围 | 说明 |
| --- | --- | --- |
| **P0 基础设施** | i18n 模块 + store 语言状态 + Header 切换按钮 + `<html lang>` 同步 | 交付后即可手动切换，但多数文案仍为英文 |
| **P1 全站 UI 文案** | §2.2 全部组件 chrome 文案（按钮、标题、tooltip、弹窗、引导、空态、错误提示、aria-label） | 主体工作量；组件测试同步改 |
| **P2 内容层文案** | ① quests/示例本体/模板等 `src/data/*.ts` 内的描述文案；② Learn 页面框架之外的正文（`content/learn/*.md`）；③ catalogue 本体的 `rdfs:label` 多语言 | ① 双语字段（如 `label: { en, zh }`）或并排字典，按 store 语言选取；② `content/learn/<path>/article.zh.md` 并排文件 + `scripts/compile-learn.ts` 扩展 `learn.json` 结构（`{ en, zh }`），`LearnPage` 按 store 语言取；③ `catalogue/*.rdf` 增加 `xml:lang="zh"` 标签，`compile-catalogue.ts` 透出 |
| **不在范围** | 用户数据（导入 RDF/设计器输入）、RDF 导出内容、`src/embed.tsx` 嵌入构建 | 嵌入组件是独立最小构建，是否跟随语言切换留待单独决策 |

## 7. 实施步骤（Git 工作流）

按 `AGENTS.md` 约定执行：

1. **分支**：在 `main-lang-cn` 分支上工作（本地已创建并切换，与 `main` 同步）；如从其他分支开始，先 `git checkout main-lang-cn`
2. **提交拆分**（conventional commits，每个提交前 `npx tsc --noEmit` + `npm run build` 通过）：
   - `feat(i18n): add language state and translation infrastructure` —— store + `src/i18n/` + 单测
   - `feat(i18n): add language switcher to header` —— Header 按钮 + CSS
   - `refactor(i18n): translate <component domain>` —— 按组件域逐个/成组提交，如 modals、panels、designer、tour、learn chrome
   - `test(i18n): update component tests for language switch`
3. **本地验证**：`npm run dev` 手工走查主页面/设计器/学习页切换效果；`npm run test`、`npx tsc --noEmit`
4. **合并前**：按 `AGENTS.md` 要求——更新 `README.md`（功能描述）与 `TODO.md`（标记完成）；对完整分支 diff 启动独立只读 `code-review` 代理红队审查；确认 GitHub checks 通过后再合并

## 8. 测试与验收标准

### 8.1 单元测试（新增）

- `translate.ts`：key 查找、插值、未知 key 回退英文、zh/en 字典 key 完全一致（类型层面已保证，测试兜底）
- `useTranslation` / store：初始值 `en`；`setLanguage('zh')` 更新 store 并写 `localStorage['language']`；预置 `'zh'` 时初始化为中文；非法值回退 `en`；`<html lang>` 同步

### 8.2 组件测试（改造既有）

- 既有断言英文文案的用例，改为通过 store 设置语言后断言对应文案，或用 `data-testid` 断言结构而非文本（仅限确实需要语言无关的场景，避免滥用）
- 覆盖：Header 切换按钮点击 → 文案变化；刷新后语言保持

### 8.3 验收清单

- [ ] 页面右上角可见 EN/中文 切换，默认选中 EN，首屏与现状完全一致（无回归）
- [ ] 切到中文后，无需刷新，顶栏/面板/弹窗/引导/学习页框架文案即时变为中文
- [ ] 刷新页面后语言保持中文；清空 localStorage 后回到默认 EN
- [ ] `<html lang>` 随切换更新为 `zh-CN` / `en`
- [ ] `npm run build`、`npm run test`、`npx tsc --noEmit` 全部通过
- [ ] `npm run test:a11y` 通过；切换按钮有正确 `role`/`aria-*`
- [ ] 深色/浅色主题、移动端断点下切换按钮显示正常

## 9. 风险与对策

| 风险 | 对策 |
| --- | --- |
| 文案量大，迁移遗漏 | key 唯一来源是 `en.ts`，新 key 必须同时写 zh（编译期兜底）；代码评审时用 grep 检查组件内残留英文字面量 |
| 组件测试大量断言英文 | 分组件改造；优先语义断言（role/testid），文本断言绑定 t() 结果 |
| bundle 体积增加（两份字典） | 两份纯文本字典预计 < 30KB（未压缩），可接受；如需优化再改为 `import()` 懒加载 zh |
| P2 内容层涉及构建管线改动 | 与 P0/P1 解耦，单独提交与测试（`catalogue:build`、`learn:build` 均有独立脚本可验证） |
| 英文文案含动态拼接（如 `` `Quest Complete! Earned: ${badge}` ``） | 全部改为 key + 插值参数，禁止在组件里拼翻译串 |
| embed 构建行为不一致 | 明确列为不在本期范围，在 README 标注 |
