---
use_abbrlink: true
title: 苍穹外卖：停售一道菜，哪些套餐要跟着下架？
categories:
  - 项目实战
  - 外卖管理系统
tags:
  - 外卖管理
  - MyBatis
  - Spring Boot
description: 一道菜出现在三份套餐里，其中一份已经下架。停售这道菜，该改哪几行？顺着 DishServiceImpl 读到批量更新的 SQL，再看更新时间和修改人怎么填。
keywords:
  - 外卖管理
  - Spring MVC
  - Mapper设计
  - AutoFill
  - 业务校验
toc: true
abbrlink: '68719e01'
date: 2026-11-24 22:24:42
---

假设店里最后一份鸡翅卖完了。单点的鸡翅可以直接停售，可双人餐和儿童餐里也都有鸡翅。还有一份带鸡翅的套餐，店家昨天就下架了。

现在点一下「停售」，**哪几份套餐要跟着改？已经下架的那份，修改人和修改时间也要跟着变吗？**

## 一、Result 泛型的使用

从管理端的 `DishController` 往里看，先遇到返回值 `Result<Void>`。这个接口只回操作结果，不用再带一份菜品详情回来，泛型里的 `Void` 就够了。

```java
@PostMapping("/status/{status}")
public Result<Void> updateStatus(
        @PathVariable Integer status,
        @RequestParam Long id) {
    dishService.startOrStop(status, id);
    cleanCache("dish_*");
    return Result.success();
}
```

这里省略了日志。真正改菜品和套餐的是 `startOrStop`，它返回后，Controller 才清理菜品缓存。

## 二、Spring MVC 参数绑定

假设鸡翅的菜品 ID 是 42，这次请求可以写成 `POST /admin/dish/status/0?id=42`。

- 路径里的 `0` 表示停售，交给 `@PathVariable Integer status`。
- 问号后的 `42` 是菜品 ID，交给 `@RequestParam Long id`。

到这里，手上只有**菜品 ID**。哪几份套餐里有鸡翅，前端没传，还得从关联表里找。参数绑定的其他例子我放在了{% post_link Spring-MVC-parameter-binding '这篇笔记' %}里。

## 三、菜品起售停售与套餐联动

我一开始想，能不能直接用套餐原有的 `update`？

翻到 `SetmealMapper.xml`，它的条件是 `where id = #{id}`。这里的 `id` 指套餐 ID。把鸡翅的 42 填进去，找的就成了编号为 42 的套餐。

`DishServiceImpl.startOrStop` 在检查过状态和菜品是否存在之后，先更新菜品。下面是接着往下走的几行。

```java
dishMapper.update(dish);
if (StatusConstant.DISABLE.equals(status)) {
    Long uid = BaseContext.getCurrentId();
    setmealDishMapper.stopByDishId(id, uid);
}
```

只有停售才走这条分支。后来鸡翅有货了，重新起售鸡翅也不会顺手把套餐全打开。店家昨天主动下架的那一份，光看鸡翅有没有货，哪知道它该不该卖呢？

## 四、Mapper 设计的通用与专用

要复用原来的 `update`，得先找出套餐 ID，再挨个更新。我这份代码里，`stopByDishId` 直接把「含有这道菜」写进了更新条件。下面是 `SetmealDishMapper.xml` 里的 SQL，只调整了换行。

```sql
update setmeal
set status = 0, update_time = now(), update_user = #{uid}
where status = 1
  and id in (
      select setmeal_id from setmeal_dish where dish_id = #{id}
  )
```

子查询能找出含鸡翅的三份套餐。外面还有个 `status = 1`，所以只有正在卖的双人餐和儿童餐会被改。**已经下架的那份，修改时间和修改人都不会变。**

**为什么这里把时间和操作人写在 SQL 里？**

平时 `setmealMapper.update(setmeal)` 会用到 `@AutoFill`。项目里的 `AutoFillAspect` 取第一个实参，再通过反射找设置更新时间和修改人的方法。可 `stopByDishId(id, uid)` 传进来的是两个 ID，切面拿到的第一个参数是 `Long`，上面哪有 `setUpdateTime`？

这就解释了这条 SQL 为什么自己填两个字段。限制来自我们这个切面取参数的方式，和一次改了几行没有必然关系。这里的反射用来给对象赋值，方法怎样被拦截可以另外看 [Spring AOP 的代理机制](https://docs.spring.io/spring-framework/docs/5.3.22/reference/html/core.html#aop-understanding-aop-proxies)。

## 五、业务校验的取舍

我当时有点不解。都是后台传过来的 ID，怎么有的地方会先查一下存不存在，有的地方拿来就改？

假设两个管理页面都开着，其中一个已经删了菜品，另一个还留着旧列表。操作人能正常登录，页面上的 ID 也确实来自数据库，可它现在还在吗？

这里的 Service 会先检查状态值，再调 `dishMapper.getById(id)`。如果已经查不到菜品，就抛业务异常，后面的套餐更新也不用做了。光靠登录校验，回答不了菜品还在不在。

`startOrStop` 上还有 `@Transactional`。两次更新放在同一个事务里，如果更新套餐时抛出触发回滚的异常，前面的菜品更新也能一起回滚。至于更新影响了 0 行，得另外看它在业务里意味着什么。

## 小结

同样是「一行都没改」，我会分开看。点了停售，菜品却已经不存在，应该告诉操作人。菜品还在，只是没有任何在售套餐包含它，套餐表改了 0 行就很正常。

反过来，店家单独点「起售套餐」时，还得[检查里面的菜能不能卖](/2026/11/25/50c4bc3/#三、套餐起售-停售)。
