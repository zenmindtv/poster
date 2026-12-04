# 海报设计 (Poster)

静态网站，正式站 https://poster.zenmind.club （`main` 分支）。

## V9（`v9` 分支，预览中）

界面、交互和模板整体改版，说明见 `V9-说明.md`。

`index.html`、`app.js`、`core.js`、`templates.js`、`demo.js`、`card-md.js`、`photo-frames.js` 与 `fonts/` 放在仓库根目录、保持在一起。没有构建步骤，Cloudflare Pages 直接发布这些静态文件，本地用 file:// 打开也能用。

注意：V9 是按「用新的审美整体重做」的要求做的，和 `DESIGN.md`（V8 视觉规矩）有几处不一致，比如满版照片上可以压标题、提供 8 套配色。是否以 V9 替换 V8、`DESIGN.md` 要不要随之更新，等确认后再合并到 `main`。V8 的 `design-tokens.js`、`style-poster.js`（风格海报模式）和测试在 `main` 分支和 git 历史里都还在。
