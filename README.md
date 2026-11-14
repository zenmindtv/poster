# 海报设计 (Poster)

这是海报设计（Poster）V8 的静态网站，发布在 https://poster.zenmind.club 。

`index.html`、`design-tokens.js`、`photo-frames.js`、`card-md.js`、`style-poster.js` 与 `fonts/` 必须放在仓库根目录并保持在一起。没有构建步骤，Cloudflare Pages 直接发布这些静态文件。

V8 按 `DESIGN.md` 的视觉规矩统一了所有模式：同一套字体（思源宋体、思源黑体、Inter，全部站内自带）、同一套颜色（朱红 #C8452E 是唯一强调色）、8px 网格、三种边框样式，文字和色块不压照片，导出 2 倍 PNG。规矩的数值只在 `design-tokens.js` 里改。

`fonts/` 里新加的粗体和 Inter 是 base64 文本（`*.woff2.txt`），页面打开后在后台解码加载；用 file:// 直接打开时这几个字体不加载，标题会用浏览器合成的粗体。

测试：`node --test test/*.test.js`（规矩和逻辑测试）。本机有 Chrome 时还可以跑 `node test/browser-v8.mjs`（每个模式和版式的自查、字体加载、2 倍导出）和 `node test/browser-v7.mjs`（风格海报五个版式的旧检查）。
