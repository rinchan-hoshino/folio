# Folio

把 Markdown、本地图片和 Mermaid 图表一键导入八个内容平台编辑页的油猴脚本。脚本不会替你自动保存或发布。

## 支持平台

| 平台 | 编辑页路径 | 导入方式 |
| :--- | :--- | :--- |
| 知乎专栏 | `zhuanlan.zhihu.com/write*` | 保留 Markdown 原文并自动上传本地图片 |
| 微信公众号 | `mp.weixin.qq.com/cgi-bin/appmsg?t=media/appmsg_edit_v2` | 带主题排版的富文本、代码高亮与图表转图 |
| 开源中国 | `my.oschina.net/*/blog/ai-write*` | 直接写入 Markdown 正文 |
| 百家号 | `baijiahao.baidu.com/builder/rc/edit*` | 富文本正文写入与标题回填 |
| 今日头条 | `mp.toutiao.com/profile_v4/graphic/publish*` | 富文本正文写入与标题回填 |
| 搜狐号 | `mp.sohu.com/mpfe/v4/contentManagement/news/addarticle*` | 富文本正文写入，失败自动恢复原稿 |
| 阿里云市场 | `msp.aliyun.com/msp/commodity/list/~/publish/basic*` | 产品详情写入，图片上传失败自动恢复原稿 |
| 腾讯云市场 | `console.cloud.tencent.com/serviceprovider/products/createNew*` | 商品详情写入，同名图片去重上传并支持回滚 |

## 核心功能

- **多平台一键导入**：自动识别当前编辑页，提取一级标题填入标题框，正文与本地配图同步写入。
- **微信公众号四套主题**：内置纸本暖珀、澄澈企微、冷岩极客、松烟人文四套版式，切换后同步调整正文、代码块与图表配色。
- **跨站文章暂存**：支持把文稿与 4 MB 内本地配图暂存到跨站列表，在八个平台间随时选中复用，无需反复选文件。
- **Mermaid 图表自动转图**：通过油猴脚本头部静态预载 `mermaid-11.17.2-tm.min.js`，兼容常见粘贴格式问题，渲染为 2x 白底高清图。
- **轻量悬浮面板**：支持深浅色自适应、拖拽与方向键微调、双击胶囊归位、错误留屏查看与一键复制诊断信息。

## 开发与验证

```bash
npm install
npm run build   # 生成 dist/folio.user.js 与 dist/vendor/mermaid-11.17.2-tm.min.js
npm run check   # 依次运行类型检查、代码检查、单元测试、构建与浏览器测试
```
