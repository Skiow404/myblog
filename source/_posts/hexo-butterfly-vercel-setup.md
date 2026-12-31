---
use_abbrlink: true
title: Hexo + Butterfly 博客从零搭建到 Vercel 上线全记录（含踩坑）
categories:
  - 博客更新日志
tags:
  - Hexo
  - Butterfly
  - Vercel
abbrlink: 32aefb93
date: 2026-11-22 18:01:42
---
## 前言

刷到别人写的博客，又听了些建议，我也想给自己搭一个。平时写项目、做算法题，总得有个地方把这些东西记下来。

经过一番折腾，终于成功上线。本文记录从零搭建 Hexo + Butterfly 主题，到部署至 Vercel 的完整流程，以及在这个过程中踩过的坑，希望能帮到后来的同学。

## 一、 技术选型

- **框架**：Hexo（基于 Node.js 的静态博客框架，轻量、极速、支持 Markdown）
- **主题**：Butterfly（GitHub 上非常火的极客风格主题，配置丰富，生态好）
- **代码托管**　GitHub
- **部署平台**：Vercel（免费、支持绑定自定义域名、推送代码自动构建部署）

## 二、 环境准备与本地跑通

1. 一开始先把本地 Git 的提交邮箱和托管平台上的邮箱核对了一遍。
2. **基础环境**：注册 GitHub，安装 Node.js（使用 fnm 进行版本管理，附带 npm）。
3. **本地初始化**：使用终端命令跑通 Hexo 基础框架。

    ```bash
    npm install -g hexo-cli
    hexo init myblog
    cd myblog
    npm install
    hexo s
    ```

4. **更换主题**：将 Butterfly 主题克隆到 themes 目录，并在 `_config.yml` 中修改 `theme: butterfly`。随后根据官方文档配置了菜单导航、分类、标签以及侧边栏卡片。
5. **创作第一篇**：使用 `hexo new "文章名"` 生成 Markdown 文件，用 VSCode 进行编写。

## 三、 部署上线与 Vercel 踩坑

### 1. 推送到 GitHub

在 GitHub 新建仓库，本地执行 `git init` 并配置 `.gitignore`（忽略 `node_modules` 和 `public` 等巨型文件夹），然后将代码推送到远程 main 分支。

### 2. Vercel 部署（核心踩坑）

第一次把 Butterfly 版博客交给 Vercel 构建，它提示我要配置多个服务。我就搭了个静态博客，哪来的这么多服务？

我当时怀疑主题目录里的一些配置干扰了识别。后来清理了多余的配置文件，又手动指定构建命令 `npm run build` 和输出目录 `public`，这才跑起来。这几处是一起改的，没单独验证过究竟是哪一项起了作用。

注册时也遇到过账号验证的问题。后来重新授权成功了，具体是什么触发了拦截，我没法确定。

## 四、 下一步计划

当时 Vercel 给的地址已经能打开了。我给自己留了这几件事。

1. 等待阿里云购买的域名审核通过。
2. 绑定自定义域名并开启 SSL。
3. 正式开始日更(可能...)，把项目总结和每日算法题写进来。

## 结语

搭建博客的过程虽然踩了不少坑，但也锻炼了看文档、使用工具、排查问题的能力。希望我的经历可以帮助后来的大家，如果有想一同学习的同学，欢迎通过我的邮箱联系我。当然，无论出于什么原因，都欢迎大家通过邮箱与我联系！[点击这里给我发邮件](mailto:Skiow404@gmail.com)
