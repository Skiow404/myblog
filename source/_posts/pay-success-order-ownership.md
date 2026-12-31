---
use_abbrlink: true
title: 苍穹外卖：为什么我把 paySuccess 拆成了两个入口？
categories:
  - 项目实战
  - 外卖管理系统
tags:
  - 外卖管理
  - Spring Boot
  - MyBatis
  - Mockito
keywords:
  - 苍穹外卖
  - 订单归属校验
  - 模拟支付
  - 微信支付回调
description: 模拟支付和微信回调都会调用 paySuccess，但只有一条路径能拿到当前登录用户。记录两种查单方式，以及三个 Mockito 用例分别验证了什么。
toc: true
abbrlink: e4cccf4f
date: 2026-12-25 23:00:00
---

如果给 `paySuccess` 里的查单 SQL 加一个 `and user_id = #{userId}`，能不能解决订单归属的问题？

在小程序里点「支付」时，这个条件正好用得上。可要是微信通知后端支付成功，**这个 `userId` 从哪儿拿？**

## 一、先看看是谁在调 paySuccess

做苍穹外卖时，我没有微信支付商户号，本地用的是模拟支付。看 `payment` 的时候，有几行代码很关键：

```java
if (jsonObject.getBooleanValue("mock")) {
    paySuccess(ordersPaymentDTO.getOrderNumber(), userId);
}
```

这是改完后的代码。模拟支付不走微信接口，拿到 `mock` 标记后，后端就直接调用 `paySuccess` 更新订单。这里两个参数的来源不同：

- 订单号从前端传来的 `ordersPaymentDTO` 里取。
- `userId` 从 `BaseContext` 里取，代表当前登录的小程序用户。

[之前写微信登录和 JWT 时](/2026/11/27/9b61c233/)，关注的是后端怎么知道「我是谁」。到了支付这里，还得多问一句，**这笔订单是我的吗？**

比如我登录的是自己的账号，传来的却是别人的订单号。原来的逻辑只按订单号查，能查到这笔订单，就会继续往下改状态。登录校验通过了，订单归属却没人检查。

## 二、为什么不能在方法里统一取当前用户

项目里还有一处调用，在 `PayNotifyController` 里：

```java
orderService.paySuccess(outTradeNo);
```

这次发请求的是微信服务器。回调处理代码从通知报文中取出订单号，这个请求没有小程序用户的登录态。假如把 `BaseContext.getCurrentId()` 写死在公共方法里，回调走到这里就拿不到用户 ID 了。

把两条路径摆在一起，区别就很清楚了。

| 调用位置 | 订单号从哪里来 | 查单条件 |
| --- | --- | --- |
| `payment` 的模拟支付分支 | 用户请求参数 | 订单号 + 当前登录用户 ID |
| `PayNotifyController` | 微信通知报文 | 订单号 |

我把查单逻辑分别放进两个重载里。用户这边多传一个 `userId`，对应的 Mapper 查询也多带一个条件。

```java
@Select("select * from orders where number = #{orderNumber} and user_id = #{userId}")
Orders getByNumberAndUserId(@Param("orderNumber") String orderNumber,
                            @Param("userId") Long userId);
```

在这条查询里，订单号不存在、订单属于别人，结果都是查不到。Service 统一抛出「订单不存在」，执行到这里就结束了。

```java
public void paySuccess(String outTradeNo, Long userId) {
    Orders ordersDB = orderMapper.getByNumberAndUserId(outTradeNo, userId);
    if (ordersDB == null) {
        throw new OrderBusinessException("订单不存在");
    }
    completePayment(ordersDB, outTradeNo);
}
```

回调保留单参数版本，用 `getByNumber(outTradeNo)` 查单。两边查到订单之后要做的事一样，我把这部分提到了私有方法 `completePayment` 里，更新为待接单、已支付，写入结账时间，再通过 WebSocket 推送来单提醒。

这样改有个地方得留意。以后再加一个用户侧的调用点，Java 编译器并不会阻止我调用单参数版本。看调用代码时，还得检查它走的是哪个入口。

## 三、抛了异常，订单就一定没被改过吗？

要是我拿别人的订单号去支付，后面的更新和来单提醒还会执行吗？

这个用例里，我没往数据库里插两个人的订单。我给 Mockito 设了个条件，用下面这个订单号和用户 ID `1L` 去查，Mapper 就返回 `null`。接下来测的是 `paySuccess` 拿到这个结果后会做什么。

```java
when(orderMapper.getByNumberAndUserId(eq("20261221000001"), eq(1L)))
        .thenReturn(null);

assertThrows(OrderBusinessException.class,
        () -> orderService.paySuccess("20261221000001", 1L));

verify(orderMapper, never()).update(any(Orders.class));
verify(webSocketServer, never()).sendToAllClient(any(String.class));
```

我最想保留的是最后两行。

`assertThrows` 只检查这段代码有没有抛出预期类型的异常。假如有人把 `update` 写在了抛异常之前，光看这个断言，测试照样能过。

第一个 `never()` 检查有没有调用 Mapper 的 `update`，第二个检查有没有调用 WebSocket 的 `sendToAllClient`。查不到订单，这两个方法都不该被调用。

另外，回调测试里特意先执行了 `BaseContext.removeCurrentId()`，把测试初始化时设置的用户 ID 清掉。否则带着登录态跑一遍，很容易漏掉一开始担心的问题。

| 我给 Mapper 设的返回值 | 这个用例检查了什么 |
| --- | --- |
| 按订单号和用户 ID 查，返回空值 | 抛出业务异常，更新和推送方法都没被调用 |
| 按订单号和用户 ID 查，返回本人的订单 | 更新方法调用一次，传入的订单 ID 正确，状态为待接单、已支付，结账时间有值。推送方法调用一次 |
| 清空登录态，只按订单号查，返回订单 | 更新方法调用一次，传入的状态为待接单、已支付。推送方法调用一次 |

当时在本地跑下来，`PaySuccessTest` 的 3 个用例都通过了，一起回归的 `OrderTaskTest` 也通过了 6 个用例。

## 四、还有哪些地方没测到

**如果我把 SQL 里的 `and user_id = #{userId}` 删掉，这三个测试能发现吗？**

只改 SQL 的话，它们照样可能全过。测试里 Mapper 返回什么是我事先设好的，根本没执行那条 SQL。后两个用例里，我拿到的也只是传给 `update` 的对象。

要验证 SQL，我还得在测试库里准备两个用户，给其中一个人下一笔订单。用同一个订单号去查，换成另一个人的 ID 应该查不到，换回本人的 ID 才能查到。要确认这笔订单真的没被别人改动，还得在尝试支付前后各查一次数据库。这一步我还没测。

同样，清空登录态后直接调用 Service，和真正收到一条微信通知也有距离。**真实微信支付还没联调，回调验签也还没实现。** 单参数方法能在没有登录态的情况下处理订单，并不能证明收到的通知可信。

回过头看，最开始想加的那句 `and user_id = #{userId}` 还是加了。真正花心思的地方，是弄清楚这句条件应该放在哪条调用路径上。
