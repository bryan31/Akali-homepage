# 降级处理

只需要加上 `@AkaliFallback` 注解，任意方法均可获得降级功能。

## 一个例子

某一个方法需要调用外部的接口，但是外部的接口性能不佳，耗时高。当并发一高时，线程池就会吃满，线程池队列也会逐渐堆积从而导致超时，或者丢弃，严重时会拖垮整个系统。

这时，我们只要对这个方法加上 `@AkaliFallback` 标注，即可解决。

```java
@AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_THREAD, count = 100)
public String sayHi(String name) {
  return "hi," + name;
}

public String sayHiFallback(String name) {
  return "fallback str";
}
```

以上注解表示了：当这个方法同时运行的线程达到 100 个时，触发降级，降级会自动调用 `原方法名 + Fallback` 这个方法（参数要一致），直接返回 `fallback str`。当线程数小于 100 时，框架也会自动摘除降级，还是输出 `hi,xxxx`。

## 注解的属性

| 属性 | 必填 | 说明 |
| --- | --- | --- |
| `grade` | 是 | 按什么维度统计：`FLOW_GRADE_QPS` 按最近 1 秒放行的次数，`FLOW_GRADE_THREAD` 按正在执行的线程数 |
| `count` | 是 | 阈值 |
| `fallbackMethod` | 否 | 降级方法名，默认是 `原方法名 + Fallback` |

按 QPS 降级的写法：

```java
@AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 200)
public String sayHi(String name) {
  return "hi," + name;
}
```

这代表：最近 1 秒内已经放行了 200 次，后面的调用走降级。两种维度的精确口径见[统计口径](./limits)。

## 自定义降级方法名

降级方法的名字可以自己指定，这样多个方法可以共用一个降级方法：

```java
@AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_THREAD, count = 100, fallbackMethod = "busy")
public String sayHi(String name) {
  return "hi," + name;
}

@AkaliFallback(grade = FlowGradeEnum.FLOW_GRADE_THREAD, count = 100, fallbackMethod = "busy")
public String sayBye(String name) {
  return "bye," + name;
}

public String busy(String name) {
  return "fallback str";
}
```

## 拿到触发降级的上下文

如果想在降级方法里知道是哪个方法、因为哪条限制触发的降级，可以在原有参数后面多声明一个 `AkaliFallbackContext` 参数：

```java
public String busy(String name, AkaliFallbackContext context) {
  log.warn("{} 触发降级，限制为 {} {}", context.getResourceKey(), context.getGrade(), context.getCount());
  return "fallback str";
}
```

`AkaliFallbackContext` 上可以拿到：

| 方法 | 返回 |
| --- | --- |
| `getResourceKey()` | 触发降级的资源名，格式是 `类名:方法名(参数类型)` |
| `getMethod()` | 触发降级的原方法 |
| `getArguments()` | 这次调用的参数 |
| `getGrade()` | 注解上的 `grade` |
| `getCount()` | 注解上的 `count` |
| `getAnnotation()` | `@AkaliFallback` 注解本身 |

## 降级方法的查找规则

- 降级方法在**同一个类**中查找
- 方法名默认为 `原方法名 + Fallback`，可以用 `fallbackMethod` 指定
- 参数类型与原方法一致，后面可以多一个 `AkaliFallbackContext`
- 原方法有重载时，各自对应各自的降级方法
- 降级方法里抛出的异常会原样抛给调用方

## 没有降级方法会怎样

如果你的类中没有定义降级方法，启动时会打印一条 WARN，触发降级时抛出 `IllegalStateException`。

如果用 `fallbackMethod` 显式指定了方法名却找不到，那一定是写错了，启动时直接报错。

当然，你也可以在降级方法里主动抛错，让上游系统知道这个方法已经达到了瓶颈：

```java
public String sayHiFallback(String name) {
  throw new ServiceBusyException("sayHi 已达到并发上限");
}
```

## 注意

::: warning 同一个方法上不要同时标两个注解
`@AkaliHot` 和 `@AkaliFallback` 同时出现在一个方法上时，只有 `@AkaliHot` 生效，启动时会打印一条 WARN。
:::

降级方法和原方法一样受 Spring AOP 的限制，原方法必须能被代理拦截到，见 [Spring 环境与 AOP](./env#基于-spring-aop)。
