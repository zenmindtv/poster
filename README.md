# 海报设计 (Poster)

这是海报设计（Poster）V7 的静态网站。

`index.html`、`photo-frames.js`、`card-md.js`、`style-poster.js` 与 `fonts/` 必须放在仓库根目录并保持在一起。没有构建步骤，直接发布这些静态文件即可。

V7 在原有模式之上增加「风格海报」（CD / 体育场 / 画板 / 千禧 / 书籍封面）。逻辑测试：`node --test test/style-v7.test.js`。本机有 Chrome 时还可以跑 `node test/browser-v7.mjs`，检查五种版式、文字旋转和 PNG 导出。
