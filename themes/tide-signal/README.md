# 潮汐信号

Hexo 7 的独立主题。文章和 Permalink 仍由原博客管理。只在本地工作区选择此主题，保留 Butterfly 的代码和配置。

## 本地预览

从仓库根目录运行。切换主题时先清理当前工作区的 Hexo 缓存和生成目录，避免混用两套资源。

```powershell
npm run clean
npm run build
node --test test/tide.test.cjs test/featured.test.cjs test/catalog.test.cjs test/projects.test.cjs test/about.test.cjs
npm run server -- --static --ip 127.0.0.1 --port 4173
```

访问 [本地首页](http://127.0.0.1:4173/)。静态服务只读取生成结果。修改模板后重新构建，刷新浏览器即可。要预览旧主题，在工作区根目录的 `_config.yml` 中把 `theme` 改为 `butterfly`，重新清理、构建和启动服务。切回 `tide-signal` 时重复这三步。

## 内容和资源

- 在本主题的 `_config.yml` 中用 `featured` 指定原文的 `abbrlink`。导语按短码存放在 `introductions`，其中 `anchor` 对应正文标题的实际 HTML ID。没有单独配置时使用原文标题和摘要。
- `short_titles` 只改变首页近作与文章目录显示的文字。原文标题、正文、日期和链接不变。形似科学记数法的短码要用引号包起来。
- `scripts/pages.js` 提供关于页面和统一页面标题。分类、标签、归档、分页仍由 Hexo 生成。
- `source/tide/sea.js` 在首页绘制潮汐和纸船。桌面和手机使用不同的波形。画面离开视口时暂停绘制，系统启用「减少动态效果」时使用静帧。
- 文章按二级标题分节，导语放在第一节，子标题保留在所属小节内。想调整目录短标题或高亮代码时，可在主题配置的 `readers` 下按文章短码填写 `labels` 和 `highlights`。高亮按代码片段匹配，原文改动后检查命中行。
- 浏览器在本站保存主题 `skiow.theme`、字号偏移 `skiow.font` 和最近阅读小节 `skiow.read`。直接访问文章或小节时优先使用链接，只有点「接着读」才会跳转到书签。脚本不可用时显示夜海，访客可以直接阅读完整文章。

## 文章目录和全文搜索

- `scripts/catalog.js` 在生成站点时从已发布的文章中提取标题、关键词、日期、原生标签、小节锚点、正文和代码行。沿用 Hexo 渲染器安装的 jsdom 解析 HTML。新文章无需手写搜索摘要。发布、编辑或撤下文章后重新构建。
- 在主题配置的 `topics` 中维护四个栏目及对应的原分类。`promote_tags` 可调整每篇文章优先显示的两个标签，搜索仍覆盖所有原生标签。未映射的文章也可从「全部文章」找到。
- `/archives/` 及其分页每页显示 7 篇。按 `/` 聚焦，按回车进入首条结果，按 Esc 清空。搜索覆盖原题和短标题，兼容中英文标点及大小写，按字面查找代码。可用空格组合关键词，正文中的多个词需落在同一小节。
- 搜索词、标签、分类分别使用 `q`、`tag`、`topic` 参数，翻页沿用 Hexo 的分页地址。搜索使用浏览器本地匹配，首次输入时加载站内 `tide/search.json`。分享结果和小节链接时地址中也包含搜索词。
- `find.js` 统一构建和阅读时的文本提取方式。小节采用正文已有的二级标题 ID，命中行号不依赖 Markdown 的行号。无二级标题的文章按全文处理。索引未加载成功时可查文章信息并重试。禁用脚本后仍可浏览目录、分类、标签和分页。

## 项目目录

[项目目录](http://127.0.0.1:4173/projects/)按主题 `_config.yml` 的 `projects` 顺序展示，每组最多 4 项。每个项目都生成独立的 `/projects/<id>/` 地址，同页切换通过浏览器历史记录保持原生前进和后退。复制链接可以直接进入某个主题（如 `#payment`）或演示（如 `#demo` 和 `#demo/payment`）。没有脚本时仍可通过目录访问各项目并阅读全部实现说明。

新增项目时在 `projects` 下追加一条资料。标识使用小写英文字母开头，可包含数字和短横线。标识用于链接，确定后尽量不要改。以下是最简字段示意，按实际项目填写。

```yaml
  - id: project-id
    name: 项目名称
    type: 工具
    kind: 开发工具
    stack: [Java]
    contribution: 自己做了什么
    detail: 怎样实现，如何验证
```

- 要分主题讲解时用 `topics` 替换 `detail`，每项填写 `id`、`label`、`text`。可用 `note` 标注实现边界。
- 项目或主题可附 `links`。每条链接可使用文章短码 `post` 和可选的 HTML 小节 `anchor`，或使用站内相对路径 `path`、外部 HTTPS 地址 `url`，并填写 `label`。撤稿后自动略过文章链接。标题改变导致锚点失效时构建会提示并退回文章开头。
- 项目资料与首页精选分开维护。所有项目共用 SVG 纸船，点击可以拆看折面。只有指定 `demo: shop` 或 `demo: lighthouse` 才会启用对应场景。小店仅做前端模拟，不调用真实商家服务。灯塔使用全站主题开关。

## 关于我

[本地关于页](http://127.0.0.1:4173/about/) 单独加载书桌和人物。主题配置中的 `profile.github` 填用户名，`profile.email` 填公开邮箱。不填某项时页面会略过对应入口。更新地址后请核实对外公开范围，并同步检查联系信息测试。

- `layout/about.ejs` 维护个人介绍、兴趣、学习经历和技术栈。每个技术按钮的 `data-tech` 对应一段 `data-use`。函数 `reference` 用文章短码和原始小节 ID 生成链接。小节改名会退回文章开头，撤稿会退回文章目录。
- `source/tide/about.css` 按当前主题选择 `study-night.webp` 或 `study-day.webp`。移动端复用同一张图，分开裁切书桌和人物。换图时需要复核电脑、发饰以及剪辑台预览的取景位置。
- `source/tide/about.js` 处理电脑、发饰、纸飞机、复制和技术切换。`cut.js` 处理两秒钟的剪辑台。每秒 24 帧，第二声鼓在第 24 帧，初始切点晚 5 帧。开启鼓声时才加载本地单次鼓声 `beat.wav`。收起、切到后台或离页时停止。

## 跨页转场

主导航保留普通链接。`source/tide/shell.js` 加载目标页生成的 HTML，在当前文档里替换主内容，更新标题、地址、导航与历史记录。请求超时会恢复普通跳转。仅启动主题登记的脚本，换页时通过 AbortController 清理上一页的事件、监听器、音频与动画。浏览器空闲时会提前准备主栏目插画，省流量模式下跳过预取。

`source/tide/voyage.js` 负责折叠与飞行。首页的飞机朝右上方飞出，窗边的小飞机沿相同方向出现。页面交接期间先退去旧文字，新标题只显示一次。点击小节锚点、恢复滚动位置或启用减少动态效果时，优先展示目标内容。动效脚本独立异步加载，缺失时仍能浏览。

在预览服务运行时，可以从仓库根目录执行下面的浏览器检查。它们使用单独的 Playwright 测试环境，博客运行与构建均无需安装 Playwright。可设置 `EDGE_PATH` 指向 Edge，`STAGE_DIR` 指向已存在的验收目录，用来输出 JSON。Chrome 项使用 Playwright 的 Chrome for Testing，Firefox 使用配套的测试构建。

```powershell
node themes/tide-signal/checks/browse.cjs edge flow
node themes/tide-signal/checks/browse.cjs chrome flow
node themes/tide-signal/checks/browse.cjs firefox flow
node themes/tide-signal/checks/browse.cjs edge check
node themes/tide-signal/checks/browse.cjs edge grace
node themes/tide-signal/checks/browse.cjs edge perf
node themes/tide-signal/checks/browse.cjs edge real
node themes/tide-signal/checks/browse.cjs chrome real
```

性能测试独立运行。`perf` 使用新浏览器上下文检查首屏，在预热后测三轮。`real` 按录屏顺序跑三轮，第一轮也计入，模拟 1278 × 662、两倍像素密度。每段记录从点击前一帧到交接结束后两帧。数组依次记录栏目、点击反馈、动画开始、最长帧间隔和超过 45 毫秒的间隔，时间单位为毫秒。帧间隔取自浏览器回调，无法量出显示器实际呈现时间。触控仍需另做真机检查。

## 回归检查

`test/fixtures/butterfly-paths.json` 保存首次切换前从 Butterfly 全量构建得到的 65 个路径。不要用待检查的新站输出覆盖这份清单。测试还会读取现有 Markdown，检查原文标题、代码块数量、站内地址、图片和小节锚点。

`test/featured.test.cjs` 在独立的临时 Hexo 站点中模拟发文、更换代表作、草稿与撤稿，核对首页和索引。原站和当前分支的文章都不会参与该模拟。

`test/catalog.test.cjs` 核对公开路径、目录顺序、原文章节、正文和代码，并用三个检索例子检查定位、书签和高亮后的原文。

`test/projects.test.cjs` 核对项目入口、演示状态、文章锚点和项目切换，并在临时 Hexo 站点中添加 10 个无专属插画的项目，检查三页目录及首页精选。

`test/about.test.cjs` 检查公开联系方式、本地资源、电脑与发饰的状态、六项技术、学习经历的原文链接以及剪辑切点。图像与触控位置、鼓声同步和飞行路径还需在浏览器中检查。
