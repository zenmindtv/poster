# 海报设计 (Poster)

海报设计（Poster）V9.8 的静态网站，发布在 https://poster.zenmind.club 。

`index.html`、`app.js`、`core.js`、`print.js`、`motifs.js`、`templates.js`、`demo.js`、`card-md.js`（文字排版，含 V9.3 的局部样式）、`textedit.js`（画布上直接编辑文字）、`localfonts.js`（本机字体，只存在浏览器里）、`shapes.js`（形状色块）、`colorpick.js`（彩色铅笔色卡、吸管）、`photo-frames.js` 和 `fonts/` 都放在仓库根目录，要保持在一起。没有构建步骤，Cloudflare Pages 直接发布这些静态文件；本地用 file:// 打开也能用。

- 功能说明：`V9-说明.md`
- 视觉规矩：`DESIGN.md`（V9）。数值存在 `templates.js` 的 `PALETTES` 和各模板里。

V8 的代码（`design-tokens.js`、`style-poster.js`、风格海报模式和测试）在 git 历史里，提交号 e021171。


## 桌面版（Windows / Mac）
用 Pake 把 poster.zenmind.club 打包，安装包在 https://github.com/zenmindtv/poster/releases （网页左上角 GitHub 图标）。应用打开的是线上网站，网站更新后应用里自动是新版。重新打包：改 `.github/workflows/desktop.yml` 或图标（`icon.png/.ico/.icns`）后推送，或在 Actions 页面手动 Run workflow。
