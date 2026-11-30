# Spring 环境与 AOP

Akali 只针对 Spring Boot、Spring 环境，并且所有标注了 `@AkaliHot` 或者 `@AkaliFallback` 的类一定得注册到 Spring 上下文中。

## 运行环境

JDK 8 ~ JDK 25，Spring Boot 2.x / 3.x / 4.x 均可使用，同一个 jar，无需区分版本。

Akali 自身不带任何第三方依赖，只需要应用里已有的 Spring。

## Spring Boot

Akali 在 Spring Boot 中会自动扫描所有标注的类，您无需做任何配置。

## Spring

不带 Boot 的 Spring 需要配置一个 bean：

```xml
<bean class="com.yomahub.akali.spring.AkaliScanner"/>
```

用 Java 配置的话：

```java
@Configuration
public class AkaliConfig {

  @Bean
  public static AkaliScanner akaliScanner() {
    return new AkaliScanner();
  }
}
```

旧版本要求同时配置的 `FallbackStrategy` 和 `MethodHotspotStrategy` 两个 bean 可以保留，也可以去掉，效果一样。需要调整配置项时见[配置项](./config#在-spring-里配置)。

## 基于 Spring AOP

Akali 通过 Spring AOP 生效，和事务、缓存等共用同一个代理，并且排在最外层：命中热点或触发降级时，不会再进入事务等其他切面。

因此 Spring AOP 的常规限制同样适用：

- 同一个类内部的方法互相调用（`this.xxx()`）不会被拦截
- `private`、`static`、`final` 方法上的注解不生效，`final` 类无法被代理
- 注解可以标在接口方法上，`Mapper`、`Feign` 这类本身就是动态代理的 bean 也支持
- 实现了接口的 bean 默认仍然生成子类代理，可以按实现类注入；如果显式配置了 `spring.aop.proxy-target-class=false`，则使用 JDK 动态代理，只能按接口注入

### 同类内部调用的例子

```java
@Service
public class SkuService {

  public SkuInfo detail(String skuCode) {
    // 这样调用不经过代理，@AkaliHot 不生效
    return this.getSkuInfo(skuCode);
  }

  @AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5)
  public SkuInfo getSkuInfo(String skuCode) {
    // ...
  }
}
```

把 `getSkuInfo` 挪到另一个 bean 里，或者从外部直接调用它，注解就会生效。

### 排在最外层意味着什么

一个方法上同时有 `@Transactional` 和 `@AkaliHot` 时，调用先经过 Akali：

- 没有触发热点：继续往里走，开启事务，执行业务方法
- 命中热点：Akali 直接返回热点数据，**不会开启事务**，也不会进入其他切面

降级也一样：触发降级时原方法的事务不会开启。降级方法如果是 `public` 的，会经过代理调用，它自己身上的事务等切面照常生效。

## 启动日志

每个被 Akali 接管的方法在启动时打印一条 INFO：

```text
[AKALI] Register akali method:[HOT_METHOD][com.demo.SkuService:getSkuInfo(java.lang.String)]
```

下面几种情况会打印 WARN 或 ERROR，建议上线前看一眼启动日志：

| 日志 | 含义 |
| --- | --- |
| `Akali annotation on private/static method [...] has no effect` | 注解标在了 `private` 或 `static` 方法上，不生效 |
| `Both @AkaliHot and @AkaliFallback are present on [...]` | 两个注解同时出现，只有 `@AkaliHot` 生效 |
| `Can't find fallback method [...]` | 没有找到降级方法，触发降级时会抛错 |
| `Invalid @AkaliHot on [...] ... the method is NOT protected` | `count` 或 `duration` 的取值非法，这个方法不受保护 |
