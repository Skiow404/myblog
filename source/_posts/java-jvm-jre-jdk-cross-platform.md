---
use_abbrlink: true
title: JVM、JRE、JDK 与 Java 跨平台机制：从 .class 到编译解释共存
categories:
  - 后端筑基
  - Java基础
tags:
  - JVM
  - Java
  - 八股
description: >-
  复习 JavaGuide 中 JVM 基础：JVM/JRE/JDK 的关系、JDK9 模块化与 jlink、.class 与跨平台、JVM
  规范与实现，以及编译与解释共存。
keywords:
  - JVM
  - JRE
  - JDK
  - 跨平台
  - JIT
toc: true
abbrlink: a1e3ffff
date: 2026-11-24 21:27:07
---

## 一、JVM、JRE、JDK 的包含关系

今天复习 JavaGuide 的 Java 基础内容，先看了 JVM、JRE、JDK 的讲解。简单来说，它们之间是包含关系，需要先知道它们分别是什么。

- **JVM**：Java 虚拟机，负责运行 Java 字节码。
- **JRE**：Java 运行环境，包含 JVM 以及运行 Java 程序所需的环境。
- **JDK** 提供编译和运行 Java 程序所需的工具，比如 `javac` 和 `java`。

![从用途看，JDK 提供开发工具和运行环境，JRE 包含 JVM 和运行库。](/img/JDK.png)

我把这张包含关系图当作理解三者用途的办法。真去翻不同版本的 JDK 安装目录，未必都能找到一个单独的 `jre` 文件夹。

## 二、JVM 是什么，解决什么问题

重点讲解的是 JVM 机制。JVM 是什么、用来解决什么问题、又是怎么实现的，是这一部分的主线。

JVM 可以理解为运行 Java 字节码的虚拟机。Java 程序并不是直接把源码交给操作系统运行，而是先经过编译得到字节码，再由 JVM 负责执行。这样做的核心价值之一，就是让同一份字节码可以在不同平台上运行。

![用 javac 把 Hello.java 编译成 Hello.class，同一份字节码可以交给 Windows、macOS 和 Linux 上兼容的 JVM。](/img/JVM.drawio.png)

也就是说，`.java` 源码先被 `javac` 编译为含有字节码的 `.class` 文件，然后由 JVM 针对不同平台的机器，用解释器解释，或者用编译器（JIT）编译成机器码来运行。

同一份 `.class` 可以交给不同平台上兼容的 JVM。还得看目标 JVM 支不支持这个字节码版本，程序有没有依赖某个平台独有的东西。

## 三、`.class` 不只属于 Java

上图里，`Hello.java` 是交给 `javac` 编译的。要是把同一个例子改用 Kotlin 写，生成 JVM 字节码用的就是 `kotlinc` 了。换了语言和编译器，JVM 读的还是同一种文件格式。

![Java、Kotlin 和 Groovy 分别用 javac、kotlinc 和 groovyc 编译，都能生成 class 文件。](/img/class.drawio.png)

图里折角纸上写的 `CA FE BA BE`，就是 class 文件开头的四个字节。

## 四、JVM 规范与不同实现

JVM 并不是只有一种。只要满足 JVM 规范，每个公司、组织甚至个人都可以有自己的 JVM 实现。例如 HotSpot 就是 JVM 规范的一种实现。

所以这里要区分两个层次：

- **JVM 规范**：规定 JVM 应该具备什么行为。
- **JVM 实现**：具体厂商或组织按照规范做出的虚拟机，例如 HotSpot。

## 五、编译与解释共存

`javac` 已经编译过一次了，为什么运行时还有个编译器？

两次编译出来的东西不一样。`javac` 生成的是字节码。以 HotSpot 为例，方法刚开始可以由解释器执行。如果一段代码经常运行，JIT（即时编译器）可能会把它编译成本机的机器码，后面就能直接执行了。

![HotSpot 可以先解释执行，根据运行信息选择热点方法进行即时编译。有些方法会一直由解释器执行。](/img/JieShiORBianYi.drawio.png)

## 小结

今天这部分八股的主线是：JVM/JRE/JDK 的关系要清楚，JDK9 之后模块系统和 `jlink` 带来了变化；Java 跨平台依赖同一份 `.class` 和 JVM；`.class` 不是 Java 专属；JVM 有规范也有不同实现；Java 的执行方式是编译与解释共存。
