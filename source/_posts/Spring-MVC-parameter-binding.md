---
use_abbrlink: true
title: Spring MVC 参数绑定：少传一个 page，会查第一页吗？
categories:
  - 后端筑基
  - 框架与Web开发
tags:
  - Spring MVC
  - Spring Boot
  - Java
description: 查历史订单时，只传 pageSize，不传 page，会查第一页吗？对照当前 Controller 和几种参数写法，看看缺参、空值和类型转换分别在哪里出错。
keywords:
  - Spring MVC
  - 参数绑定
  - RequestBody
  - RequestParam
  - PathVariable
toc: true
abbrlink: 7b46a8e2
date: 2026-12-09 16:33:56
---

查历史订单时，假如我只传 `pageSize=10`，后端会不会默认帮我查第一页？

翻到 `user/OrderController`，方法签名里压根没写「第一页」。`page` 是必填的，旁边的 `status` 倒是可以不传。把它们放在一起看，比单记 `required` 的默认值好懂多了。

## 一、参数从哪来：三个常见来源

| 注解 | 参数来源 | 典型写法 |
| --- | --- | --- |
| `@RequestBody` | 请求体，这里用 JSON | `Content-Type: application/json` |
| `@PathVariable` | URL 占位符 | `/status/{status}` |
| `@RequestParam` | Query 或表单 | `?page=1`、`status=1` |

拿菜品停售举个例子。`POST /admin/dish/status/0?id=42` 里，`0` 在路径上，`42` 在问号后面。Controller 分别用 `@PathVariable` 和 `@RequestParam` 接住它们。

## 二、Query / 表单来源的两种写法

### 1. 简单类型、数组和集合

我这份苍穹外卖代码里，历史订单接口现在是这样写的。省略了方法体。

```java
@GetMapping("/historyOrders")
public Result<PageResult> page(
        @RequestParam int page,
        @RequestParam int pageSize,
        @RequestParam(required = false) Integer status) {
    // ...
}
```

`GET /user/order/historyOrders?page=1&pageSize=10` 就能提供这两个必填参数。这里没传 `status`，它可以接收 `null`。如果要按一组 ID 批量删除菜品，项目里用的是 `@RequestParam List<Long> ids`。

### 2. DTO / POJO 自动绑定

再看管理端的菜品分页。它也要页码，但 Controller 里找不到单独的 `page` 参数。

```java
@GetMapping("/page")
public Result<PageResult> page(DishPageQueryDTO dishPageQueryDTO) {
    // ...
}
```

这里的 `DishPageQueryDTO` 是个普通 Java 对象，没有其他参数解析器接手时，Spring MVC 会按 `@ModelAttribute` 处理。像 `?page=1&pageSize=10` 这样的请求参数，会按名字绑定到对象的可写属性上。换成提交订单时发来的 JSON，就看 `@RequestBody OrdersSubmitDTO` 那条路径。

旧笔记里，我把历史订单接口列成了无注解的例子。对照现在的 `OrderController`，三个参数都有注解。下面的 `int page` 只用来比较几种写法。

## 三、必须记住的默认值与陷阱

### `@RequestParam`

先把其他条件固定下来。假设请求已经通过登录校验，`pageSize` 也传了，只漏掉 `page`。下面第一行是项目现有写法，其余是对照例子。

| 方法参数 | 没传 page 会怎样 |
| --- | --- |
| `@RequestParam int page` | 默认必填，缺少参数时抛出 `MissingServletRequestParameterException` |
| `@RequestParam(defaultValue = "1") int page` | 取 1。传空串 `?page=` 也会用这个默认值 |
| `@RequestParam(required = false) Integer page` | 可以接收 `null`，后续怎么处理由业务决定 |
| `@RequestParam(required = false) int page` | 允许缺参，可 `int` 接不住 `null` |

**那 400 和 500 又是怎么回事？**

第一行在参数解析时就发现少了必填项。按 Spring MVC 的[默认异常处理](https://docs.spring.io/spring-framework/docs/5.3.22/javadoc-api/org/springframework/web/servlet/mvc/support/DefaultHandlerExceptionResolver.html)，对应 HTTP 400，Controller 方法还没开始执行。

最后一行稍微绕一点。框架允许缺参，往下走却发现必须给 `int` 传一个值。Spring 5.3 的 [handleNullValue](https://github.com/spring-projects/spring-framework/blob/v5.3.22/spring-web/src/main/java/org/springframework/web/method/annotation/AbstractNamedValueMethodArgumentResolver.java#L236-L247) 在这里会抛 `IllegalStateException`。如果应用没有另外处理它，就可能看到 500。只写 `int page` 时，在默认解析器能按参数名绑定的前提下，漏传也可能走到这里。

所以我会先看异常名。光凭一个 500，猜不出接口少了哪个注解。这几种响应是按框架规则推出来的，没有逐个发请求实测。

还有一种容易混在一起的情况。`?page=abc` 明明传了值，却转不成整数。给 `page` 加[默认值](https://docs.spring.io/spring-framework/docs/5.3.22/javadoc-api/org/springframework/web/bind/annotation/RequestParam.html)也解决不了它。

### `@PathVariable`

回到菜品的例子，`/status/{status}` 里的占位符叫 `status`。如果 Java 形参想叫 `dishStatus`，可以写 `@PathVariable("status") Integer dishStatus`。

### `@RequestBody`

这个项目把同一个 JSON 请求体里的字段收进一个 DTO。路径变量和查询参数仍然可以另外接收。碰到 `Required request body is missing`，先看请求到底带没带正文。

### 无注解绑定依赖参数名

只写 `int page`，甚至写了 `@RequestParam` 但省略了参数名，框架都得能从方法上拿到 `page` 这个名字。编译时可以用 `-parameters` 保留它，也可以直接写 `@RequestParam("page") int page`。

## 四、异常信息 → 原因速查

| 报错 | 我会先看哪里 |
| --- | --- |
| `Required request body is missing` | 请求体是否为空，方法是否要求读取正文 |
| `MissingServletRequestParameterException: Required request parameter 'x'` | 显式 `@RequestParam` 的必填参数没有传 |
| `Optional int parameter 'page' is present but cannot be translated into a null value` | 参数允许缺省，接收它的却是基本类型 `int` |
| `Name for argument of type [int] not specified` | 是否省略了显式参数名，运行时又拿不到形参名 |
| `HttpMessageNotReadableException` | Body 不是合法 JSON，或 JSON 结构无法转换为 DTO |
| `HttpMediaTypeNotSupportedException`（415） | `Content-Type` 与绑定方式不匹配，例如 JSON Body 没有使用 `application/json` |
| `BindException` / `MethodArgumentTypeMismatchException` | Query 参数转换失败，例如 `status=abc` 无法转成 `Integer`，底层常提示 `Failed to convert value of type 'String' to required type 'Integer'` |

## 五、本项目实例索引

| 写法 | 接口 | 说明 |
| --- | --- | --- |
| `@RequestBody OrdersSubmitDTO` | `user/OrderController#submit` | POST + JSON Body |
| `@PathVariable Integer status` + `@RequestParam Long id` | `admin/DishController#updateStatus` | Path 与 Query 混用 |
| `@RequestParam List<Long> ids` | `admin/DishController#delete`、`SetmealController#delete` | 批量 ID 从 Query 绑定 |
| `DishPageQueryDTO`（无注解） | `admin/DishController#page` | DTO 自动绑定 Query |
| 三个参数都用 `@RequestParam` | `user/OrderController#page` | `page`、`pageSize` 必填，`status` 可选 |

想接着看前面的菜品 ID 传到 Service 后做了什么，可以读{% post_link dish-management-mapper-design '《停售一道菜，哪些套餐要跟着下架？》' %}。

## 口诀

再回头看这个接口，我会先问一句。**没传页码时，这个接口究竟该做什么？**

如果想让调用方补齐，就把它写成必填。如果约好从第一页开始，就把 1 写进默认值。至于「没传」本身也有意义的筛选条件，我会像历史订单里的 `status` 那样，留一个能接住 `null` 的位置。
