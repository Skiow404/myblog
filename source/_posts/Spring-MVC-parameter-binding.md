---
use_abbrlink: true
title: Spring MVC 参数绑定：来源、默认值与常见异常
categories:
  - 后端筑基
  - 框架与Web开发
tags:
  - Spring MVC
  - Spring Boot
  - Java
description: >-
  整理 Spring MVC 中 @RequestBody、@PathVariable、@RequestParam 与
  @ModelAttribute 的参数来源、默认绑定规则、常见陷阱及异常排查。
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

Spring MVC 的参数绑定看起来只是给方法参数加几个注解，真正踩坑时却常常混在一起：参数到底该从 URL、Query 还是 JSON Body 里取？为什么少传一个参数会返回 400，有时又变成 500？这篇把常见来源、默认规则和异常对照整理成一张便于回查的知识地图。

## 一、参数从哪来：三个常见来源

| 注解 | 参数来源 | 典型写法 |
| --- | --- | --- |
| `@RequestBody` | JSON Body | `Content-Type: application/json` |
| `@PathVariable` | URL 占位符 | `/status/{status}` |
| `@RequestParam` | Query 或表单 | `?page=1`、`status=1` |

除了显式注解，DTO / POJO 还有一条隐式绑定路径：不写注解时，Spring MVC 默认按 `@ModelAttribute` 处理。

## 二、Query / 表单来源的两种写法

### 1. 简单类型、数组和集合

`int`、`Integer`、`String` 等简单类型，以及数组、`List`，通常直接使用 `@RequestParam`：

```java
@GetMapping("/page")
public Result page(
        @RequestParam int page,
        @RequestParam int pageSize,
        @RequestParam(required = false) Integer status) {
    // ...
}
```

### 2. DTO / POJO 自动绑定

DTO / POJO 不需要加注解，不写时默认按 `@ModelAttribute` 处理：

- `WebDataBinder` 按**字段名**批量绑定；
- 字段需要有对应的可写属性，也就是通常所说的 setter；
- 它只能接收 Query / 表单，**不能读取 JSON Body**；
- 如果要接收 JSON，必须换成 `@RequestBody`。

```java
@GetMapping("/page")
public Result page(DishPageQueryDTO queryDTO) {
    // Query 参数会按字段名绑定到 queryDTO
}
```

这里容易混淆的是简单类型：即使不写注解，它们也可能完成绑定。原因是 `RequestParamMethodArgumentResolver` 的 `useDefaultResolution = true`，会继续按形参名尝试取值，效果接近 `@RequestParam(required = false)`。

但这种隐式绑定无法直观设置默认值，可读性也更差，而且依赖编译时保留参数名。因此规范写法仍是显式添加注解。关于 DTO、VO、Entity 的职责划分，可以继续阅读{% post_link backend-five-details '《后端开发中的五个细节》' %}。

## 三、必须记住的默认值与陷阱

### `@RequestParam`

- `required` 默认是 `true`，缺少参数会直接返回 400。
- 可选参数需写成 `@RequestParam(required = false)`，或提供 `defaultValue`。
- 设置 `defaultValue` 等同于 `required = false`；传入空串 `?page=` 时也会回落到默认值。

```java
@RequestParam(defaultValue = "1") int page
```

对于基本类型 `int`，不写注解又缺少参数时，Spring MVC 拿不到 `null` 值，会抛出 `IllegalStateException`，最终通常表现为 500。

所以“必传参数”应写成：

```java
@RequestParam int page
```

此时缺少 `page` 会抛出 `MissingServletRequestParameterException`，返回语义更准确的 400。

### `@PathVariable`

- `required` 同样默认是 `true`。
- 形参名与占位符名称不一致时，必须显式写出映射名。

```java
@PutMapping("/status/{status}")
public Result updateStatus(
        @PathVariable("status") Integer dishStatus,
        @RequestParam Long id) {
    // ...
}
```

### `@RequestBody`

- 一个方法**最多只有一个** `@RequestBody`，因为请求体只能读取一次。
- 它可以和 `@RequestParam`、`@PathVariable` 混用。
- GET 请求通常没有请求体；在 GET 方法上要求 `@RequestBody` 时，缺失 Body 会在请求处理阶段返回 400，业务方法不会执行。

### 无注解绑定依赖参数名

不加注解时，Spring MVC 会按**形参名**绑定。编译时需要保留参数名，常见方式是启用 `-parameters` 或保留调试信息。

如果参数名信息被关闭，运行时可能报：

```text
Name for argument of type [int] not specified
```

## 四、异常信息 → 原因速查

| 报错 | 真实原因 |
| --- | --- |
| `Required request body is missing` | 在 GET 或无 Body 的请求上使用了 `@RequestBody` |
| `MissingServletRequestParameterException: Required request parameter 'x'` | 显式 `@RequestParam` 的必填参数没有传 |
| `Optional int parameter 'page' is present but cannot be translated into a null value` | 基本类型参数缺失，且使用无注解或非必填的隐式绑定 |
| `Name for argument of type [int] not specified` | 未加注解，且编译后没有保留参数名 |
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
| `(int page, int pageSize, Integer status)`（无注解） | `user/OrderController#page` | 简单类型隐式绑定，`status` 采用可选参数语义 |

其中菜品状态与 Mapper 设计的实际业务背景，见{% post_link dish-management-mapper-design '《外卖管理：菜品状态与 Mapper 设计》' %}。

## 口诀

> Body 只能有一个，Path 专管占位；  
> Query 上的简单类型显式加注解，DTO 不加注解自动绑定。
