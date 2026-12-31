---
use_abbrlink: true
title: 外卖管理：套餐管理的三个接口与多表关联设计
categories:
  - 项目实战
  - 外卖管理系统
tags:
  - 外卖管理
  - MyBatis
  - Spring Boot
keywords:
  - 套餐管理
  - 多表关联
  - setmeal_dish
  - 起售停售
description: 同一份套餐，编辑时要查出菜品，保存时要重写关联，起售前还得确认有没有菜停售。记下我写这三个接口时用到的几条 SQL 和判断。
toc: true
abbrlink: 50c4bc3
date: 2026-11-25 20:16:31
---


## 背景

新增套餐时，我得把套餐和菜品的关系存下来。写到编辑页，这个过程又倒了过来。点开一份套餐，原来选了哪些菜、每道菜选了几份，都得给人家填回去。

这篇记的是我自己动手写的三个接口。它们都用到了 `setmeal_dish` 这张关联表。

## 一、按 id 查询套餐（含菜品）

我的 `getByIdWithDish` 查了两次。

```java
Setmeal setmeal = setmealMapper.getById(id);
List<SetmealDish> setmealDishes = setmealDishMapper.getBySetmealId(id);
```

第一次去 `setmeal` 拿名字、价格这些基本信息。第二次拿同一个套餐 ID 去 `setmeal_dish`，把属于它的几行记录都查出来。然后拼成一个 `SetmealVO` 返回。

```java
SetmealVO setmealVO = new SetmealVO();
BeanUtils.copyProperties(setmeal, setmealVO);
setmealVO.setSetmealDishes(setmealDishes);
return setmealVO;
```

对照课程里的写法，它用一次联表查询就拿到了两部分数据。我这里多跑了一次查询，换来的是一边一个套餐、一边一份列表，组装时直接放在一起就行。换成联表查，一份套餐里有三道菜，查询结果里就可能有三行相同的套餐信息，还得把菜品归到同一个对象里。

两种写法我没测过耗时。这里能直接数出来的差别是查了几次。

## 二、修改套餐（含菜品关系）

我在原来的笔记里把打开编辑页的那次查询也算进了修改。重新看 `SetmealServiceImpl.update`，保存时第一步就是更新套餐主表。

```java
Setmeal setmeal = new Setmeal();
BeanUtils.copyProperties(setmealDTO, setmeal);
setmealMapper.update(setmeal);
setmealDishMapper.deleteBySetmealId(setmealDTO.getId());
```

假设原来是「汉堡、薯条」，现在把薯条换成可乐。上面最后一行会把这份套餐原来的两条关系都删掉，连没换的汉堡也一起删了。所以接下来要写回的是「汉堡、可乐」这份**完整列表**。

```java
List<SetmealDish> setmealDishes = setmealDTO.getSetmealDishes();
if (setmealDishes != null && setmealDishes.size() > 0) {
    setmealDishes.forEach(item -> {
        item.setSetmealId(setmealDTO.getId());
    });
    setmealDishMapper.insertSetmealDish(setmealDishes);
}
```

这个方法上有 `@Transactional`。还有个细节容易漏掉。外层 DTO 有套餐 ID，里面每个菜品项却不一定带 `setmealId`，所以插入前我统一填了一次。[新增套餐](/2026/11/24/1c10a398/#四、新增套餐业务与多对多关系)时也要填，区别是新增得等数据库生成 ID。

**如果只改套餐名，能不能省掉菜品列表？**

单看这段代码，删旧关系在判空之前。只要请求按原样走到这里，传 `null` 或空列表都会删掉旧关系，后面又没有新关系可以插入。至于编辑页会不会发这样的请求，还得连着前端的提交逻辑一起看。

## 三、套餐起售 / 停售

假如套餐里有道菜已经停售，这份套餐还能重新上架吗？

在 `startOrStop` 里，我先检查状态值，再按 ID 确认套餐还在。前两关过了，才看这句。

```java
if (StatusConstant.ENABLE.equals(status)
        && setmealDishMapper.countStopById(id) > 0) {
    throw new UpdateNotAllowedException(MessageConstant.SETMEAL_ENABLE_FAILED);
}
```

要起售，才需要关联 `setmeal_dish` 和 `dish`，看看有没有已经停售的菜。只要有一道，就不让上架。如果点的是停售，`&&` 左边已经是 `false`，这次关联查询就省了。前面检查套餐是否存在的查询仍然会执行。

最后把 ID 和状态装进 `Setmeal`，调用 `setmealMapper.update`。这里能复用项目里的 `@AutoFill` 填上更新时间和修改人。

## 小结

这两个方向容易绕晕，我把它们记在一起。

- [停售一道菜](/2026/11/24/68719e01/#三、菜品起售停售与套餐联动)，要找出哪些在售套餐里有它。
- 起售一份套餐，要反过来查它里面还有没有停售的菜。

至于修改时为什么菜品没换也要传回来，看一眼删旧关系的那行代码就明白了。
