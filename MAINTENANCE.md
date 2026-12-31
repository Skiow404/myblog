# Skiow 博客维护

项目保留 Hexo 和 Butterfly。当前主题是 themes/tide-signal。仓库只存源码，public 是可重新生成的产物。请在新副本中验证大改动，保留已经通过验收的版本。

## 本机开始

使用支持递归 readdir 和 node:test 的现代 Node。RC2 实测 Node 26.13.1、npm 11.20.0。先确认 package-lock.json 来自可信版本。

```sh
npm ci
npm run build
npm test
npm run server -- -s -i 127.0.0.1 -p 4180
```

先生成再测试。最后一条只提供本机静态预览，改稿后重新生成并刷新。测试涵盖主题、配图和发布检查，以本次输出的通过项和失败项为准。浏览器脚本独立使用 Playwright，详见主题内说明。其他端口请设置 TIDE_URL。

## 内容

用 blog-editor 撰稿时，先在站外完成校验、实页预览、改稿和按篇授权。不要用 hexo new 把待审稿直接写进正式文章目录。发布只同步已批准的源码和该文专属图片。自动构建由 GitHub main 的变更触发，预览期间只在本机生成。

- 文章可用 tide_highlights 字符串数组标出重点代码行，按完整行内的子串匹配。目录、全文搜索和小节定位依赖二级标题，旧文调整标题前先核对站内引用。
- 普通图使用本地 PNG、JPG 或 WebP。技术图可在 /img/文章短名/ 下给同名 PNG 配两份可信的 SVG，分别命名为 图名.svg 和 图名-small.svg，根节点提供 viewBox。小屏与桌面自动选版，缺少任一版本时保留 PNG。写清替代文字，检查昼夜配色和手机可读性。请勿把图稿、校验文件或未经审查的 SVG 放进公开目录。

- 新稿放 source/_posts/ 下的独立 Markdown。草稿放 source/_drafts/ 或站外。不要把未来日期当作保密措施，构建配置允许未来文章。仅构建自己审核过的内容。
- 新文章头部填写 use_abbrlink: true、title、date、description、keywords、toc: true、categories 和 tags。分类采用项目实战、后端筑基、算法或博客更新日志。使用二级标题分节，代码块标明语言。首次构建后核对生成并写回的 abbrlink 以及真实访问路径，把短码随原文一起保存。无短码、冲突或占位分类时暂停发布。
- 修改旧稿时保留日期、短码和已有小节锚点。变更标题后复核首页精选、项目引用、历史链接和搜索定位。插图放 source/img/，只保留可公开的展示副本。
- themes/tide-signal/_config.yml 管理精选 featured、导语 introductions、阅读提示 readers、标签顺序 promote_tags 和项目 projects。新项目沿用已有字段，项目和小节 id 使用稳定的小写字母、数字、连字符，以字母开头。普通条目可省略 demo。文章引用用 post 短码，anchor 填生成后的实际标题 id。加完直接访问 /projects/ 和详情短链。
- 更改独立项目或作者信息时同时检查 tools/fallback.cjs 的简版内容和分享摘要。勿把密钥、临时日志、个人目录、真实测试数据、备份放进源码或 public。

## 发布和回退

此仓库没有 Git 发布器，不恢复旧部署脚本、.deploy_git、旧指令文件或任何推送静态产物的任务。不要在原仓库运行 npm run deploy、hexo deploy 或 hexo d。Git 推送也可能触发云端构建，须得到单独授权。

发布前核对实际托管项目、域名、生产分支、根目录、Node 版本、锁文件安装、构建命令 npm run build 和产物 public。确认备份及可用回退版本，再整合经过验收的源码。只做快进或审核后的正常合并，禁止强推。发布后复测根路径、历史短链、搜索、分页、项目和关于页。

需要保留后续文章时，在最新源码的全新副本运行 npm ci 和 npm run build:butterfly。不要复用旧 public 或 db.json。兼容页保留项目内容和文章入口，全文搜索、分节和演示会降级。仅当没有后续内容时才可直接选用事先核对过的旧站快照。在新的干净副本用同一份最新内容执行默认构建和测试，即可恢复潮汐信号。切勿覆盖工作树或对共享历史执行回退重写。


## 插图和旧版素材

潮汐主题在生成时排除 source/img 中的 avatar.jpg、blog-banner.png、Favicon.png、logo.png。保留四个源文件供 Butterfly 回退使用。新增文章不要直接引用它们，发布时使用全新的 public 目录，防止旧文件残留。日常更新文章只需正常构建。

六张技术配图的绘制代码保存在 tools/diagrams.cjs。图稿修改后在单独安装好 Playwright 和浏览器的开发环境中运行 node tools/diagrams.cjs --png。可通过 EDGE_PATH 指定浏览器。连同尺寸表 themes/tide-signal/diagrams.json、主题下的 source/tide/figures 和 source/img 中对应的 PNG 一起验收。普通构建直接读取已保存的文件，无需临时安装绘图工具。

依赖锁中保留了针对 htmlparser2 和 jsdom 的定向版本覆盖。升级上游时核实 domutils 和 parse5 的实际版本与兼容性，复核 npm ls --all、npm audit、构建、搜索和回退，不要直接套用强制升级。
