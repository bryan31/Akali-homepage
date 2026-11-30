# 快速开始

## 运行环境

- JDK 8 ~ JDK 25
- Spring Boot 2.x / 3.x / 4.x，或者不带 Boot 的 Spring

同一个 jar，不用区分版本。Akali 自身不带任何第三方依赖，只需要应用里已有的 Spring。

## 引入依赖

```xml
<dependency>
  <groupId>com.yomahub</groupId>
  <artifactId>akali</artifactId>
  <version>2.0.0</version>
</dependency>
```

在 Spring Boot 里到这一步就够了，Akali 会自动扫描所有带注解的方法，不需要任何配置。不带 Boot 的 Spring 需要多配一个 bean，见 [Spring 环境与 AOP](./env)。

## 给方法加上热点处理

有一个商品查询的方法，传入 `skuCode`，返回商品信息。某个商品做促销时，同一个 `skuCode` 的查询量会猛增，而短时间内它的返回值是一样的。

加上 `@AkaliHot`：

```java
@Service
public class SkuService {

  @AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5)
  public SkuInfo getSkuInfo(String skuCode) {
    // do your biz and return sku info
  }
}
```

这代表：同一个 `skuCode` 在 5 秒内超过 50 次调用，就被提为热点，后面的调用直接返回最近一次的结果。调用量降下来以后，Akali 自动摘除这个热点，照常执行你的代码。

更多用法见[热点处理](./hotspot)。

## 给方法加上降级

有一个方法要调用外部接口，对方性能不佳。并发一高，线程池吃满、队列堆积，严重时会拖垮整个系统。

加上 `@AkaliFallback`，并在同一个类里写一个降级方法：

```java
@Service
public class HiService {

  @AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_THREAD, count = 100)
  public String sayHi(String name) {
    return "hi," + name;
  }

  public String sayHiFallback(String name) {
    return "fallback str";
  }
}
```

这代表：同时执行 `sayHi` 的线程达到 100 个，后面的调用改走 `sayHiFallback`，直接返回 `fallback str`。线程数降下来以后自动恢复。

更多用法见[降级处理](./fallback)。

## 确认它生效了

应用启动时，每个被 Akali 接管的方法会打印一条日志：

```text
[AKALI] Register akali method:[HOT_METHOD][com.demo.SkuService:getSkuInfo(java.lang.String)]
[AKALI] Register akali method:[FALLBACK][com.demo.HiService:sayHi(java.lang.String)]
```

触发热点或降级时也会打印日志，同一个方法默认每秒最多一条，并带上这段时间累计触发的次数：

```text
[AKALI]Trigger hotspot strategy for [com.demo.SkuService:getSkuInfo(java.lang.String)], 128 time(s) since last log
```

::: warning 注解没生效？先检查这几点
- 这个类是不是 Spring 容器里的 bean
- 是不是在同一个类里用 `this.xxx()` 调用的，这种调用不经过代理
- 方法是不是 `private`、`static` 或 `final`

原因见 [Spring 环境与 AOP](./env#基于-spring-aop)。
:::

## 接下来

- [热点处理](./hotspot)：`@AkaliHot` 的全部用法
- [热点 key](./hot-key)：用 SpEL 指定按哪些参数识别热点
- [降级处理](./fallback)：自定义降级方法、拿到触发降级的上下文
- [配置项](./config)：7 个配置项和它们的默认值
