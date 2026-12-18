# 海报设计 (Poster)

海报设计（Poster）V9.4 的静态网站，发布在 https://poster.zenmind.club 。

`index.html`、`app.js`、`core.js`、`print.js`、`motifs.js`、`templates.js`、`demo.js`、`card-md.js`（文字排版，含 V9.3 的局部样式）、`textedit.js`（画布上直接编辑文字）、`localfonts.js`（本机字体，只存在浏览器里）、`photo-frames.js` 和 `fonts/` 都放在仓库根目录，要保持在一起。没有构建步骤，Cloudflare Pages 直接发布这些静态文件；本地用 file:// 打开也能用。

- 功能说明：`V9-说明.md`
- 视觉规矩：`DESIGN.md`（V9）。数值存在 `templates.js` 的 `PALETTES` 和各模板里。

V8 的代码（`design-tokens.js`、`style-poster.js`、风格海报模式和测试）在 git 历史里，提交号 e021171。
