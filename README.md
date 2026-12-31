# Skiow 的博客

[读博客](https://www.skiow.com/) · [文章归档](https://www.skiow.com/archives/)

做苍穹外卖时，我把 [paySuccess 拆成了两个入口](https://www.skiow.com/2026/12/25/e4cccf4f/)。模拟支付时能拿到当前用户的 ID，微信回调里却没有这个登录态。

要是把查单 SQL 里的 `user_id` 条件删掉，我写的三个单元测试可能照样全过。查单结果是我用 Mockito 事先设好的，测试里根本没跑那条 SQL。

有个用例模拟查不到订单。哪怕先调用更新方法再抛异常，`assertThrows` 也能过。我多写了两行 `never()`，确认这个用例里，更新订单和推送来单提醒的方法都没被调用。

## 另外两篇

- [鸡翅卖完了，哪些套餐要跟着下架？](https://www.skiow.com/2026/11/24/68719e01/)　三份套餐里都有鸡翅，其中一份昨天就下架了。顺着 SQL 看看，为什么只改另外两份。
- [少传一个 `page`，会查第一页吗？](https://www.skiow.com/2026/12/09/7b46a8e2/)　查历史订单时只传 `pageSize=10`，把四种 `@RequestParam` 写法放在一起看。

## 博客源码

这个博客用 Hexo 搭建。[文章原稿](https://github.com/Skiow404/myblog/tree/main/source/_posts)放在 `source/_posts`，主题代码在 [themes](https://github.com/Skiow404/myblog/tree/main/themes)。
