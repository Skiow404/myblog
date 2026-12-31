---
use_abbrlink: true
title: 微信小程序登录流程与 JWT 鉴权实现
categories:
  - 项目实战
  - 外卖管理系统
tags:
  - 外卖管理
  - 微信登录
  - JWT
  - Spring Boot
keywords: '外卖管理, 微信小程序登录, HttpClient, 微信服务器, openid, JWT令牌, yml配置'
description: 小程序传来的是 code，微信返回的是 openid，后端查订单用的却是用户表里的 ID。顺着 wxLogin 和 Controller 看这几个值怎么接起来。
toc: true
abbrlink: 9b61c233
date: 2026-11-27 23:29:05
---

## 一、 业务背景：微信登录的基本闭环

写用户端时，有三个值很容易混在一起。小程序给后端的是 `code`，微信返回的是 `openid`，可到了查历史订单的时候，用的却是用户表里的 `id`。

中间是怎么换过来的？我把跟着课程做的登录流程，按现在项目里的代码重新顺了一遍。

| 拿到的值 | 从哪儿来 | 在这个项目里怎么用 |
| --- | --- | --- |
| `code` | 小程序调用 `wx.login` | 交给后端，向微信换取登录信息 |
| `openid` | 微信返回 | 用它在本地用户表里找人 |
| `user.getId()` | 本地用户表 | Controller 把它写进 JWT，后续请求用它识别当前用户 |

## 二、 服务端通信利器：HttpClient

以前写接口，常见的是前端发请求，Controller 来接。到这里换成我的 Java 程序发请求了，接请求的是微信。

`UserServiceImpl.getOpenid` 把小程序的配置和临时凭证放进参数表，再用项目封装的 `HttpClientUtil` 发出请求。这里摘出传递 `code` 和读取结果的几行，省去了其他参数。

```java
map.put("js_code", code);
String json = HttpClientUtil.doGet(WX_LOGIN, map);
JSONObject jsonObject = JSONObject.parseObject(json);
String openid = jsonObject.getString("openid");
```

小程序交给我的是 `code`，往微信那边传的时候，参数名叫 `js_code`。

## 三、 微信小程序开发入门

小程序这一端，我先记住了两个调用。`wx.login` 拿临时凭证，`wx.request` 再把凭证发给自己的后端。对应到这个项目，接收请求的是 `POST /user/user/login`，请求体里的 `code` 会被装进 `UserLoginDTO`。

这时候还没拿到我们自己发的 JWT。翻到 `WebMvcConfiguration` 就能看到，用户端拦截器排除了登录接口，查询店铺营业状态的接口也排除在外。

## 四、 核心业务实现与 JWT 配置

### 登录核心业务逻辑

旧笔记把生成 token 的代码也写进了 Service。我现在这份工程里，`wxLogin` 做到返回 `User` 就结束了。下面是 `UserServiceImpl` 里的主要逻辑，省略了日志。

```java
String openid = getOpenid(userLoginDTO.getCode());
if (openid == null) {
    throw new LoginFailedException(MessageConstant.LOGIN_FAILED);
}
User user = userMapper.getByOpenid(openid);
if (user == null) {
    user = User.builder()
            .openid(openid)
            .createTime(LocalDateTime.now())
            .build();
    userMapper.insert(user);
}
return user;
```

以前登录过的用户，从表里一查就有 ID。第一次来的呢？`UserMapper.xml` 的 `insert` 配了 `useGeneratedKeys="true" keyProperty="id"`，插入后生成的 ID 会写回这个 `user` 对象。两条路径走到 Controller，都可以取 `user.getId()`。

接下来这段才是用户端 `UserController.login` 里签发 JWT 的地方。

```java
User user = userService.wxLogin(userLoginDTO);
Map<String, Object> claims = new HashMap<>();
claims.put(JwtClaimsConstant.USER_ID, user.getId());
String token = JwtUtil.createJWT(
        jwtProperties.getUserSecretKey(), jwtProperties.getUserTtl(), claims);

UserLoginVO userLoginVO = UserLoginVO.builder()
        .id(user.getId())
        .openid(user.getOpenid())
        .token(token)
        .build();
return Result.success(userLoginVO);
```

返回给小程序的 `UserLoginVO` 里同时有 `id`、`openid` 和 `token`。要看写进 JWT 的用户标识是哪一个，直接看 `claims.put` 那一行。

### 配置管理（yml）

微信相关配置在 `sky.wechat` 下，用户端 JWT 的签名密钥、有效期和请求头名称从 `sky.jwt` 下读取。这里记住配置入口就够了，实际密钥不贴进来。

## 五、 总结

再往后看一步。用户请求历史订单时，`JwtTokenUserInterceptor` 从请求头取出 token，解析出 `USER_ID`，再调 `BaseContext.setCurrentId(userId)`。业务代码这时拿到的就是本地用户 ID。

到了[模拟支付](/2026/12/25/e4cccf4f/)，光知道当前用户是谁还不够。前端传来的那个订单号，真的是他的吗？
