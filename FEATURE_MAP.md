# Folio Feature Map

| 模块 | 职责 |
| :--- | :--- |
| [src/userscript.ts](src/userscript.ts) | 油猴入口、SPA 路由监听、显式图表告警聚合与 Shadow DOM 面板挂载 |
| [src/markdown.ts](src/markdown.ts) | `unified` / `remark` / `rehype` 双路 AST 转换（H1 拆标题、本地配图转 Data URL、标准与无标签 Mermaid 识别替换、Path A 无损 Markdown、Path B 严格 XSS 净化 + `rehype-highlight` 18 种语言高亮 HTML） |
| [src/themes/wechat.css](src/themes/wechat.css) | 微信公众号排版共享基底与 WCAG AA 达标 `.hljs-*` 语法高亮表（由 `stylis` 解析并按特异性行内化） |
| [src/themes/wechat-themes.ts](src/themes/wechat-themes.ts) | 4 套微信公众号编辑版式主题（纸本暖珀 `editorial`、澄澈企微 `enterprise`、冷岩极客 `geek`、松烟人文 `forest`）、对应 Mermaid `themeVariables` 配色与 `localStorage` 持久化 |
| [src/mermaid.ts](src/mermaid.ts) | 免 `eval` / 免 CSP 阻断的 `@require` Mermaid 真渲染引擎、脏输入归一化（破折号箭头、单行粘连、斜杠节点引号、`<br/>` 换行）、按主题切换 `themeVariables`、按 `themeKey` 隔离缓存与 `16px` 留白 2x PNG 导出 |
| [src/mermaid-vendor.ts](src/mermaid-vendor.ts) | 构建期 Tampermonkey 闭包安全补丁（生成 `dist/vendor/mermaid-${version}-tm.min.js`，保证 `globalThis.mermaid` 与 `window.mermaid` 稳定挂载） |
| [src/panel.tsx](src/panel.tsx) | `Preact` 声明式 Shadow DOM 悬浮胶囊与导入卡片（公众号模式 4 主题纯平分段切换器、拖拽追加/去重、粘贴、独立「添加到缓存」文件导入、缓存列表点击选中/取消选中、按选中态导入并保留缓存、原位二次确认清空、进度、多行错误告警、诊断复制与统一四态交互原语） |
| [src/stash.ts](src/stash.ts) | 跨 8 平台共享文章暂存层（优先 Tampermonkey `GM_getValue`/`GM_setValue`/`GM_addValueChangeListener` 跨站存储与多标签实时同步，测试环境透明退化至 `localStorage`/内存；支持 H1 标题提取、内容去重置顶、20 条上限淘汰、4 MB 本地配图 Data URL 保留与超限显式提示） |
| [src/position.ts](src/position.ts) | 面板坐标拖拽、键盘微调与 `localStorage` 按站点持久化 |
| [src/route.ts](src/route.ts) | Navigation API、`onurlchange` 与可见态兜底路由监听 |
| [src/dom.ts](src/dom.ts) | 共用 DOM 查找、标题写入、正文回读校验 `assertReadBack`、Vue/React 实例图扫描 |
| [src/import.ts](src/import.ts) | 导入编排（路由识别 -> 读取文稿 -> 编辑器定位 -> AST 解析 -> 正文/标题写入） |
| [src/diagnostic.ts](src/diagnostic.ts) | 脱敏 URL 参数与结构化错误诊断 JSON |
| [src/platforms/](src/platforms/index.ts) | 8 大内容平台适配器（知乎、公众号、开源中国、百家号、今日头条、搜狐号、阿里云市场、腾讯云市场） |

## 线上分发与自动更新真源

- **官方自动更新 / 安装直链**：`https://acv.k-neco.com/tools/folio.user.js`（同时作为 `@updateURL` / `@downloadURL`，由 Cloudflare Worker `acv-worker` + R2 桶 `k-neco-archive` 承载）
- **外置 Mermaid 依赖直链**：`https://acv.k-neco.com/tools/vendor/mermaid-<version>-tm.min.js`（由 `vite.config.ts` 注入 `@require`）
- **标准发布流程**：
  1. 递增 `package.json` 的 `version`（Tampermonkey 仅在 `@version` 递增时识别新版本升级）。
  2. 在 `/Users/rin/.rin/Projects/folio` 运行 `npm run check` 验证并生成 `dist/folio.user.js` 与 `dist/vendor/mermaid-*-tm.min.js`。
  3. 使用 `wrangler r2 object put`（`--remote`，`--content-type "application/javascript; charset=utf-8"`）将 `dist/folio.user.js` 上传至 `k-neco-archive/tools/folio.user.js`，并将 `dist/vendor/mermaid-<version>-tm.min.js` 上传至 `k-neco-archive/tools/vendor/mermaid-<version>-tm.min.js`。
  4. 发布后用 `curl` 实测确认线上 `@version` 已更新、无旧缓存，且对应 vendor 资源返回 `HTTP 200`。
  5. **禁止直接往聊天发本地 `.user.js` 文件**，始终以官方线上直链交付更新。
