# Folio Feature Map

| 模块 | 职责 |
| :--- | :--- |
| [src/userscript.ts](src/userscript.ts) | 油猴入口、SPA 路由监听、显式图表告警聚合与 Shadow DOM 面板挂载 |
| [src/utils.ts](src/utils.ts) | 公共正则与工具原语（`.md` 匹配、安全图片 Data URL 校验、Mermaid 图头剥离、文件读取与 Base64 转 Blob/File） |
| [src/markdown.ts](src/markdown.ts) | `unified` / `remark` / `rehype` 双路 AST 转换（H1 拆标题与统一标题提取、本地配图转 Data URL、标准与无标签 Mermaid 识别替换、Path A 无损 Markdown、Path B 严格 XSS 净化 + `rehype-highlight` 18 种语言高亮 HTML） |
| [src/themes/wechat.css](src/themes/wechat.css) | 微信公众号排版共享基底与 WCAG AA 达标 `.hljs-*` 语法高亮表（由 `stylis` 解析并按特异性行内化） |
| [src/themes/wechat-themes.ts](src/themes/wechat-themes.ts) | 4 套微信公众号编辑版式主题（纸本暖珀 `editorial`、澄澈企微 `enterprise`、冷岩极客 `geek`、松烟人文 `forest`）、共享样式构建器、对应 Mermaid 配色与 `localStorage` 持久化 |
| [src/mermaid.ts](src/mermaid.ts) | 免 `eval` / 免 CSP 阻断的 `@require` Mermaid 真渲染引擎、脏输入归一化、按主题切换配色与缓存隔离、`16px` 留白 2x PNG 导出 |
| [src/mermaid-vendor.ts](src/mermaid-vendor.ts) | 构建期 Tampermonkey 闭包安全补丁（生成 `dist/vendor/mermaid-${version}-tm.min.js`，保证 `globalThis.mermaid` 与 `window.mermaid` 稳定挂载） |
| [src/panel.tsx](src/panel.tsx) | Shadow DOM 面板挂载入口，导出 `mountPanel` 与 `mergePendingFiles` |
| [src/panel/](src/panel/PanelApp.tsx) | 拆分后的面板子模块：`PanelApp.tsx`（状态机与布局）、`styles.ts`（Shadow DOM 样式与视口高度保护）、`ThemeSwitcher.tsx`（公众号 4 主题切换器）、`StashSection.tsx`（暂存文章区）、`icons.tsx`（图标与文件归并） |
| [src/stash.ts](src/stash.ts) | 跨 8 平台共享文章暂存层（优先 `GM_getValue`/`GM_setValue`/`GM_addValueChangeListener` 跨站存储与多标签实时同步，测试环境透明退化至 `localStorage`/内存；复用 AST 标题提取、内容去重置顶、20 条上限淘汰与 4 MB 配图保留） |
| [src/position.ts](src/position.ts) | 面板坐标拖拽、键盘微调、`resize` 视口钳制、归位复位与 `localStorage` 按站点持久化 |
| [src/route.ts](src/route.ts) | Navigation API、`onurlchange` 与可见态兜底路由监听 |
| [src/dom.ts](src/dom.ts) | 共用 DOM 查找、标题写入、正文完整度校验 `assertReadBack`、Vue/React 实例图扫描 |
| [src/import.ts](src/import.ts) | 导入编排（路由识别 -> 读取文稿 -> 编辑器定位 -> AST 解析 -> 正文/标题写入） |
| [src/diagnostic.ts](src/diagnostic.ts) | 脱敏 URL 参数与结构化错误诊断 JSON |
| [src/platforms/](src/platforms/index.ts) | 8 大内容平台适配器与 `shared.ts` 公共标签/编辑器探测工具 |

## 线上分发与自动更新真源

- **官方自动更新 / 安装直链**：`https://acv.k-neco.com/tools/folio.user.js`（同时作为 `@updateURL` / `@downloadURL`，由 Cloudflare Worker `acv-worker` + R2 桶 `k-neco-archive` 承载）
- **外置 Mermaid 依赖直链**：`https://acv.k-neco.com/tools/vendor/mermaid-<version>-tm.min.js`（由 `vite.config.ts` 注入 `@require`）
- **标准发布流程**：
  1. 递增 `package.json` 的 `version`（Tampermonkey 仅在 `@version` 递增时识别新版本升级）。
  2. 在 `/Users/rin/.rin/Projects/folio` 运行 `npm run check` 验证并生成 `dist/folio.user.js` 与 `dist/vendor/mermaid-*-tm.min.js`。
  3. 使用 `wrangler r2 object put`（`--remote`，`--content-type "application/javascript; charset=utf-8"`）将 `dist/folio.user.js` 上传至 `k-neco-archive/tools/folio.user.js`，并将 `dist/vendor/mermaid-<version>-tm.min.js` 上传至 `k-neco-archive/tools/vendor/mermaid-<version>-tm.min.js`。
  4. 发布后用 `curl` 实测确认线上 `@version` 已更新、无旧缓存，且对应 vendor 资源返回 `HTTP 200`。
  5. **禁止直接往聊天发本地 `.user.js` 文件**，始终以官方线上直链交付更新。
