# 从 1.x 升级

## 怎么升

2.0.0 的 groupId 和包名都从 `org.dromara` 改成了 `com.yomahub`，升级要改两处。

**1. 改依赖**，groupId 和版本号都要改：

```xml
<dependency>
  <groupId>com.yomahub</groupId>
  <artifactId>akali</artifactId>
  <version>2.0.0</version>
</dependency>
```

**2. 改包名**，把代码和 Spring XML 里的 `org.dromara.akali` 全部替换成 `com.yomahub.akali`，比如：

```java
// 1.x
import org.dromara.akali.annotation.AkaliHot;
// 2.0.0
import com.yomahub.akali.annotation.AkaliHot;
```

在 IDE 里对整个工程做一次文本替换即可。注解、枚举、配置项的名字都没有变，`@AkaliHot`、`@AkaliFallback` 的写法不用改，2.0.0 新增的注解属性都有默认值。

旧的 `org.dromara:akali` 依赖要删掉，不要和新的同时留在工程里。

升级前请看一遍下面的[不兼容的地方](#不兼容的地方)。

## 不兼容的地方

### groupId 和包名改为 com.yomahub

见上面的[怎么升](#怎么升)。不改包名会编译不过；Spring XML 里写了 `org.dromara.akali.*` 类名的，启动时会报找不到类。

### 不再带第三方依赖

1.1.5 会把这些库传递进你的工程，2.0.0 不再带了：

- `sentinel-parameter-flow-control`（以及 `sentinel-core`）
- `hutool-core`、`hutool-crypto`、`hutool-cache`
- `fastjson`
- `byte-buddy`

如果你的代码直接用了其中某个库，却没有自己声明依赖，升级后会编译不过。在自己的 `pom.xml` 里把用到的库声明上即可。

`slf4j-api` 也不再传递，由应用自己的 Spring Boot 提供。

### 内核不再依赖 Sentinel

这是 2.0.0 最大的变化。限流计数从 Sentinel 换成了自研限流器，它只为降级和热点这两件事而写，性能比原来基于 Sentinel 的实现好得多，数据见[性能](./performance)。

对使用方的影响：

- 不再能通过 Sentinel 查看或者配置 Akali 的资源
- 不再往 `~/logs/csp` 写日志
- 计数属于各自的 Spring 容器，不再是 JVM 全局状态
- 判断和计数是原子的，并发再高也不会超出 `count`

### 代理方式变了

1.1.5 给每个 bean 生成一个 ByteBuddy 子类代理，2.0.0 改用 Spring AOP，和事务、缓存等共用同一个代理。Spring AOP 的常规限制因此适用：同类内部的 `this.xxx()` 调用不会被拦截，`private`、`static`、`final` 方法上的注解不生效。详见 [Spring 环境与 AOP](./env#基于-spring-aop)。

### 行为上的变化

| | 1.1.5 | 2.0.0 |
| --- | --- | --- |
| 触发日志 | 每次触发打印一条，带参数 | 同一个方法每秒最多一条，带累计次数，默认不带参数 |
| 热点数据 | 成为热点时缓存一次，过期后重新查询 | 热点期间每个窗口放行的请求都会刷新它 |
| 刚成为热点时 | 同时到达的请求各自执行业务方法 | 只放一个去执行，其余的等它的结果 |
| 热点 key | 参数序列化成 JSON 后取 MD5 | 按参数的值比较；流、lambda 这类参数无法生成 key 时直接放行 |
| 没有降级方法 | 触发时空指针 | 启动时 WARN，触发时抛出 `IllegalStateException` |
| 两个注解标在同一个方法上 | — | 只有 `@AkaliHot` 生效，启动时 WARN |
| `count` 为负数等非法配置 | — | 启动时 ERROR，方法不受保护 |

想恢复 1.1.5 的日志行为，可以这样配置：

```yaml
akali:
  log-interval-seconds: 0
  log-args: true
```

## Spring XML 配置可以简化

1.1.5 在不带 Boot 的 Spring 里需要配置 5 个 bean，2.0.0 只需要一个：

```xml
<bean class="com.yomahub.akali.spring.AkaliScanner"/>
```

原来配置的 `FallbackStrategy` 和 `MethodHotspotStrategy` 两个 bean 可以保留，也可以去掉，效果一样。

## 新增的功能

**热点**

- `@AkaliHot` 新增 `key`，用 SpEL 指定按哪些参数识别热点 → [热点 key](./hot-key)
- `@AkaliHot` 新增 `cacheSeconds`，可以对单个方法指定热点数据的缓存时间
- 热点数据在热点期间持续刷新，并且防击穿 → [热点处理](./hotspot#热点期间发生了什么)
- 新增配置 `akali.hot-cache-max-size`、`akali.hot-max-keys`、`akali.hot-single-flight`

**降级**

- `@AkaliFallback` 新增 `fallbackMethod`，可以自定义降级方法名，多个方法可以共用
- 降级方法可以多声明一个 `AkaliFallbackContext` 参数，拿到触发降级的方法和限制 → [降级处理](./fallback#拿到触发降级的上下文)

**日志与指标**

- 触发日志按方法限频，新增配置 `akali.log-interval-seconds`、`akali.log-args`
- 新增 `AkaliListener`，可以监听每一次调用的结果
- 应用里有 Micrometer 时自动输出计数器 `akali.calls` → [指标与监听](./metrics)

**内核**

- 自研限流器取代 Sentinel，Linux 上 16 个线程压测的 12 个场景全部更快 → [性能](./performance)

**运行环境**

- 支持 JDK 8 ~ JDK 25（1.1.5 在 JDK 21 及以上无法启动）
- 支持 Spring Boot 2.x / 3.x / 4.x，同一个 jar

## 修复的问题

代理层改成 Spring AOP 之后，下面这些问题不再出现：

- 构造器注入的 bean 无法被代理
- `Mapper` 等本身是 JDK 动态代理的 bean 启动失败
- 存在循环依赖时报错
- 方法有重载时调错方法
- 业务方法抛出的异常被包装了一层
- 一个应用里有多个 Akali 方法时，Sentinel 规则互相覆盖
- 不同类里同名的降级方法取错
- `record`、没有 getter 的对象作为参数时，可能拿到别人的热点数据

## 自定义过策略的话

如果你实现过 `AkaliStrategy`，原来的三参数写法 `process(Object bean, Method method, Object[] args)` 仍然可以工作，但已经标记为过时。新的写法是实现 `process(AkaliInvocation invocation)`，它能拿到代理对象和热点 key。
