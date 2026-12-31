---
use_abbrlink: true
title: 营业状态查询与修改：用 Redis 存储状态
categories:
  - 项目实战
  - 外卖管理系统
tags:
  - 外卖管理
  - Redis
  - Spring Boot
keywords:
  - 营业状态
  - Redis
  - Controller
  - 别名
  - 接口重名
description: 记录营业状态查询与修改功能的开发，状态采用 Redis 存储，以及商家端与客户端 Controller 重名时通过别名区分的处理。
toc: true
abbrlink: d1134714
date: 2026-11-26 20:42:47
---

## 功能背景

本次开发营业状态的查询与修改功能：商家端可以修改营业状态，客户端可以查询当前营业状态。状态是典型的热点数据，读写频繁、结构简单，正适合用 Redis 存储。

## 状态用 Redis 存储

商家点「营业」，管理端的 `ShopController` 把 1 写到 Redis 的 `shopStatus`。小程序下次请求 `GET /user/shop/status`，用户端的 `ShopController` 读的也是这个键。

```java
// 商家端 setStatus
redisTemplate.opsForValue().set(KEY, status);

// 用户端 getStatus
Integer status = (Integer) redisTemplate.opsForValue().get(KEY);
```

商家刚刚打烊，顾客手机上还显示着营业中，有可能只是那个页面还没再查一次。

## 踩坑：两端 Controller 重名

运行时发现一个问题：商家端和客户端的接口类**都叫** `ShopController`，名字重复会导致冲突。我给两个 Bean 分别起了名字，商家端用 `@RestController("adminShopController")`，用户端用 `@RestController("userShopController")`。

## 小结

- 热点、简单的状态数据放 Redis，读写快；
- 同类接口在不同端出现时，注意类名冲突，用别名区分。
