---
use_abbrlink: true
title: 后端开发中的五个细节：从 DTO 分层到 AOP 静默失败
categories:
  - 后端筑基
  - 框架与Web开发
tags:
  - DTO
  - AOP
  - MyBatis
  - Java
keywords:
  - DTO VO Entity
  - AutoFill
  - Integer 缓存池
  - 短路求值
  - 外键回填
  - 参数校验
description: 套餐状态改了，更新时间怎么没动？顺着这一类问题，记下对象怎么传、切面怎么填字段、什么时候要查库，以及菜品关系里的套餐 ID 从哪来。
toc: true
abbrlink: fe8c2a7e
date: 2026-11-25 19:38:08
---


套餐管理写到后来，有些地方光看接口返回的「成功」还真看不出来。

比如点了一下起售，起售的是哪一份套餐？更新时间跟着变了吗？要是这个 ID 根本不存在呢？把这些问题一个个往回找，正好串起了我写套餐时记下的五个细节。

## 一、DTO、VO、Entity（PO）的分工

同一份套餐，保存时收进来的是 `SetmealDTO`，更新主表时交给 Mapper 的是 `Setmeal`，编辑页拿到的又是 `SetmealVO`。

| 类型 | 职责 | 典型场景 |
| --- | --- | --- |
| Entity（PO） | 对应数据库表 | 与表字段一一映射 |
| DTO | 接收用户输入 | 接口入参 |
| VO | 返回给前端展示 | 接口出参 |

拿套餐分类来说。`setmeal` 表存的是 `category_id`，列表里想给人看的却是分类名称。`SetmealMapper.xml` 里联表查出 `c.name as categoryName`，正好交给 `SetmealVO` 接着。

我这份代码里，分页 Mapper 直接接收 `SetmealPageQueryDTO`，返回 `Page<SetmealVO>`。所以我现在看这几个名字，会顺手翻一下 SQL，看传进来的哪些字段用作查询条件、查出来的列又交给了谁。

## 二、@AutoFill 的静默失败

假如套餐状态改了，`update_time` 却没动，我会从这个调用往下找。

```java
Setmeal setmeal = Setmeal.builder().id(id).status(status).build();
setmealMapper.update(setmeal);
```

明明只填了 ID 和状态，为什么连更新时间也能写进去？在这个项目里，要对上三处。

1. `SetmealMapper.update` 上有 `@AutoFill(OperationType.UPDATE)`。
2. `AutoFillAspect` 取第一个实参，反射调用设置更新时间、修改人的方法。这里传进来的 `Setmeal` 刚好有这些方法。
3. XML 的动态 SQL 检查 `updateTime` 和 `updateUser`，有值才把对应列放进 `set`。

要是反射调用出了错呢？这版切面在 `catch` 里打印异常，没有继续往外抛。后面的更新仍有可能执行，没填上的字段则可能被动态 SQL 跳过。看接口响应就容易漏掉它。

[一道菜停售，连带下架多份套餐](/2026/11/24/68719e01/#四、Mapper-设计的通用与专用)用的是另一条 SQL。传进去的是菜品 ID 和操作人 ID，头一个参数上没法调这些 setter，所以时间和操作人写在 SQL 里。判断能不能用这版切面，得看参数怎么传。

## 三、Java 基础的两个陷阱

### 1. Integer == Integer 是引用比较

这里的 `status` 和 `StatusConstant.ENABLE` 都是 `Integer`。用 `==` 比的是两个引用。常量的值刚好是 1，装箱时可能拿到同一个缓存对象，光试这个值很容易看不出区别。

我在项目里写的是下面这句，比较数值。常量放在前面，即使 `status` 为 `null`，这里也只会得到 `false`。

```java
StatusConstant.ENABLE.equals(status)
```

### 2. && 是从左往右短路的，条件的排列顺序有性能含义

我最初写的判断是：

```java
countStopById(id) > 0 && ENABLE.equals(status)
```

这会让"停售"场景白白多跑一次 join 查询——因为 `countStopById` 在前面，不管当前是起售还是停售都会先执行。

把顺序调过来：

```java
ENABLE.equals(status) && countStopById(id) > 0
```

我把上面两段的类名和 Mapper 前缀省掉了。现在点停售，左边已经是 `false`，右边那次查停售菜品的 SQL 就不用跑了。检查套餐是否存在的查询仍然在。

## 四、关系表外键回填的必要性

编辑的是 7 号套餐，外层 DTO 带了 `id = 7`，里面的菜品项却可能只带菜品 ID 和份数。插入关联表时，靠什么把每道菜挂到 7 号套餐下面？

```java
setmealDishes.forEach(item -> item.setSetmealId(setmealDTO.getId()));
```

这里把循环写成了一行。改的是列表里原来的那些对象，接下来直接把这份列表交给 Mapper。

新增时同样要填 `setmealId`，只是那时还没有 ID，得先插入主表，从 `setmeal.getId()` 取回生成的主键。漏填后的结果要看数据库约束，不能想当然地说一定能插进去。

## 五、校验该不该加：不是道德问题，是成本问题

我最初的想法很简单，老师没写我就不写。后来写套餐起售时，有个问题让我改了主意。

如果传进来的套餐 ID 已经不存在，按主键更新就匹配不到行。这里的 `setmealMapper.update` 返回 `void`，调用方没有拿到影响行数。如果一路正常返回，前端就可能提示「起售成功」。可到底起售了哪份套餐？

所以现在起售和停售前，我都会先查套餐。

```java
if (setmealMapper.getById(id) == null) {
    throw new UpdateNotAllowedException(MessageConstant.SETMEAL_NOT_EXIST);
}
```

代价是多一次查询。它能把查询时已经不存在的套餐拦下来。要是刚查完，又有人把套餐删了，这一步就管不到了。
