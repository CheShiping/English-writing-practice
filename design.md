# 蓝晒图鉴 — 风格参考

> 让标本挡住光，留下枝端的纸白与枝间的普鲁士蓝。

**Theme:** mixed

蓝晒图鉴把接触印相的明暗关系用于界面。读者先在一整张深蓝纸上看到一株浅色标本，沿主轴追到末梢，再读页边的学名和观察记录。纸色露出得越多，遮光越强；透光薄膜和重叠处的浓淡不同。纸纹停在图像层，细小的命名人、科名和图版号始终清晰。翻到索引时反转纸墨关系，长表、筛选与笔记在纸白上阅读。

## Reference

参考链接：<https://www.metmuseum.org/art/collection/search/291634>

## Colors

| Name | Value | Token | Role |
|---|---|---|---|
| Prussian blue | `#083e78` | `--atlas-blue` | 图版的连续底色，也是纸面的细线与链接。 |
| Cotton paper | `#f3f1de` | `--atlas-paper` | 最不透光的主轴、题签文字和索引底色。 |
| Ink | `#082b55` | `--atlas-ink` | 纸面正文、表格和输入值，不在蓝底上使用。 |
| Wash | `#a5d2e1` | `--atlas-wash` | 细脉、蓝底上的次要文字和分隔线。 |
| Veil | `#d6e9e8` | `--atlas-veil` | 透光叶缘与索引当前行；当前行另有文字标记。 |

## Typography

### Georgia — 拉丁双名用斜体，命名人、科名、中文名与观察记录用正体。

- **Substitute:** Times New Roman, Songti SC, SimSun, serif
- **Weights:** 400
- **Sizes:** 16, 18, 28, 36, 64
- **Line height:** 1 (display), 1.2 (headings), 1.6 (body)
- **Letter spacing:** -0.02em on display, 0 on uppercase labels

### Courier New — 排图版号、翻页键与色值，不排长段落。

- **Substitute:** ui-monospace, Consolas, monospace
- **Weights:** 400
- **Sizes:** 12, 14, 16
- **Line height:** 1.2 (display), 1.4 (headings), 1.5 (body)
- **Letter spacing:** 0 on display, 0.1em on uppercase labels

### Type Scale

| Role | Family | Weight | Size | Line Height | Letter Spacing | Token |
|---|---|---|---|---|---|---|
| display | serif | 400 | 64px | 1 | -0.02em | `--text-display` |
| heading | serif | 400 | 36px | 1.2 | — | `--text-heading` |
| subheading | serif | 400 | 28px | 1.2 | — | `--text-subheading` |
| observation | serif | 400 | 18px | 1.6 | — | `--text-observation` |
| body | serif | 400 | 16px | 1.6 | — | `--text-body` |
| control | mono | 400 | 14px | 1.5 | — | `--text-control` |
| label | mono | 400 | 12px | 1.5 | 0.1em | `--text-label` |

## Spacing & Layout

**Base unit:** 4px
**Density:** airy

### Spacing Scale

| Name | Value | Token |
|---|---|---|
| 4 | 4px | `--spacing-4` |
| 8 | 8px | `--spacing-8` |
| 12 | 12px | `--spacing-12` |
| 16 | 16px | `--spacing-16` |
| 20 | 20px | `--spacing-20` |
| 24 | 24px | `--spacing-24` |
| 32 | 32px | `--spacing-32` |
| 48 | 48px | `--spacing-48` |
| 64 | 64px | `--spacing-64` |

### Border Radius

| Element | Value |
|---|---|
| cards | 0 |
| buttons | 0 |
| inputs | 0 |
| badges | 0 |

- **Page max-width:** 1200px
- **Section gap:** 64px
- **Card padding:** 20px
- **Element gap:** 12px

## Components

### Plate turn

**Role:** 逐张阅读图版。

前后键共用 1px 细框、14px 等宽字与 20px 水平内边距。下一张用纸白底，上一张留蓝底。

- **Sizes:** min-height 44px
- **States:** hover: veil; active: wash; focus-visible: 2px outline, 4px offset; wrap at both ends

### Contact print

**Role:** 呈现整株轮廓或观察局部。

600 × 560 坐标内画连贯枝条。粗轴接近不透明，薄叶在 60–90% 之间变化。放大时只裁切标本层，不动题签。

- **States:** whole / detail; reset on change of plate

### Specimen label

**Role:** 将图像与分类资料配对。

两条细线之间放 64px 斜体双名和 18px 正体命名人。编号靠左，分类靠右，观察记录另起一段。

### Register row

**Role:** 对照名称并直接打开图版。

按图版号排序，以 1px 横线分隔。学名作为下划线链接，右侧留出科名，窄屏把科名移至下一行。

- **States:** current: veil and marker; no match: reset filters

### Index lookup

**Role:** 按学名、俗名或科名检索。

纸白输入框外有 1px 深蓝线，字号 16px，左右各留 12px。提供可见标签、结果数和清除操作。

- **States:** empty / editing / no match; focus-visible: 2px ink outline

## Do's and Don'ts

### Do

- 在枝间保留可见的蓝色通道。
- 用遮光程度而非彩色描边区分组织。
- 把图版、题签与记录绑定到同一编号。
- 标题旁给出一条图中可见的观察线索。
- 切换图版时保留焦点并播报名称。
- 注明原创数字习作与参考来源。

### Don't

- 不要把负像处理成工程蓝图。
- 不以装饰色团填补空白。
- 不让纹理干扰小字号。
- 不使用投影和胶囊标签。
- 不自动翻页或强迫观看过渡动画。
- 不把模拟印相当作历史原件。

## Surfaces

| Level | Name | Value | Purpose |
|---|---|---|---|
| 0 | Paper | `#f3f1de` | Register and margins / 索引与页边 |
| 1 | Plate | `#083e78` | Negative impression / 标本负像 |
| 2 | Veil | `#d6e9e8` | Current entry / 当前条目 |

## Elevation

- **Sheet:** `none`
- **Inset label:** `none`

## Imagery

以接触印相为原理独立绘制，不描摹馆藏。先画附着点和主轴，再加不等长的侧枝。让透光的末梢与厚实的交叠处形成明暗差异。纸张纤维带来轻微边缘散射，局部涂布浓度有变化，不能用发光替代。

## Layout

版心最宽 1200px，宽屏左侧约 58% 放图，右侧题签与翻页键对齐。窄屏先图后文，长学名可换行，整株模式不裁边。索引和笔记落在纸白下半页。

## Agent Prompt Guide

### Implementation Contract

- 以用户请求中的页面、用户任务和真实内容为依据，只实施指定范围；标明缺失的业务信息，不编造数据或能力。
- 先检查现有项目、技术栈与组件；沿用项目结构、路由和依赖，复用已有组件，不重建未要求的页面或功能。
- 沿用项目断点，调整窄屏与桌面的网格和留白；保留信息层级，避免意外横向溢出。
- 对本次涉及的交互，处理键盘焦点与减少动态效果；补齐适用的禁用、加载、空内容与错误状态。
- 完成后按项目现有脚本检查，仅报告实际运行的测试与视觉检查，并列出未验证项。

QUICK COLOR REFERENCE:

- blue: `#083e78`
- paper: `#f3f1de`
- ink: `#082b55`
- wash: `#a5d2e1`
- veil: `#d6e9e8`

EXAMPLE COMPONENT PROMPTS:

1. 在深蓝纸上绘制角叉菜与泡叶藻的原创负像，标明学名和科名。提供整株与细节切换，翻页后回到整株。窄屏保留标签和翻页焦点。
2. 制作按名称检索的蕨类图册，白纸索引与蓝底图版共用编号。空结果时显示清除操作，按标本保存本页观察记录。

## Similar Brands

- **Blueprint** (`blueprint`) — 同为蓝底浅色，图鉴靠遮光轮廓而非尺寸线。
- **Victorian Botanical** (`victorian-botanical`) — 共享植物学命名，蓝晒只保留单色接触印相。
- **Editorial** (`editorial`) — 都讲究版心与题签，图鉴以单株标本为阅读起点。

## 参考与边界

安娜·阿特金斯的《Porphyra laciniata》（约 1853 年，大都会艺术博物馆）提供蓝晒摄影技法参照。示例为原创数字图版，不是馆藏扫描件，也不按实物比例绘制。

## Quick Start

```css

:root {
  /* Colors */
  --atlas-blue: #083e78;
  --atlas-paper: #f3f1de;
  --atlas-ink: #082b55;
  --atlas-wash: #a5d2e1;
  --atlas-veil: #d6e9e8;

  /* Typography — Font Families */
  --font-serif: 'Georgia', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-mono: 'Courier New', ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;

  /* Typography — Scale */
  --text-display: 64px;
  --leading-display: 1;
  --tracking-display: -0.02em;
  --text-heading: 36px;
  --leading-heading: 1.2;
  --text-subheading: 28px;
  --leading-subheading: 1.2;
  --text-observation: 18px;
  --leading-observation: 1.6;
  --text-body: 16px;
  --leading-body: 1.6;
  --text-control: 14px;
  --leading-control: 1.5;
  --text-label: 12px;
  --leading-label: 1.5;
  --tracking-label: 0.1em;

  /* Typography — Weights */
  --font-weight-regular: 400;

  /* Spacing */
  --spacing-unit: 4px;
  --spacing-4: 4px;
  --spacing-8: 8px;
  --spacing-12: 12px;
  --spacing-16: 16px;
  --spacing-20: 20px;
  --spacing-24: 24px;
  --spacing-32: 32px;
  --spacing-48: 48px;
  --spacing-64: 64px;

  /* Layout */
  --page-max-width: 1200px;
  --section-gap: 64px;
  --card-padding: 20px;
  --element-gap: 12px;
  --density: airy;

  /* Border Radius */
  --radius-cards: 0;
  --radius-buttons: 0;
  --radius-inputs: 0;
  --radius-badges: 0;

  /* Surfaces */
  --surface-paper: #f3f1de;
  --surface-plate: #083e78;
  --surface-veil: #d6e9e8;
}

```
