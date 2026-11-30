# 热点处理

只需要加上 `@AkaliHot` 这个标注，任意方法均可以获得热点检测，并在热点期间用热点数据进行返回，在热点过后，又会自动调用原本业务逻辑。

## 一个例子

比如有一个商品查询的业务，传入 SkuCode，返回商品信息。当某个商品进行促销时，访问的量就会增加，但是对于相同的 SkuCode 而言，其短时间窗口内返回的 SkuInfo 是一致的。我们的目标是当某个商品 sku 被大量查询时，框架能够在短时间内把这个商品 sku 提为热点数据，并通过对其进行缓存返回来降低对下游业务的压力。而当热点值过后，框架又能够自动摘除这个热点值，使其按照原有方式进行查询。

其本质相当于实时地监测了热点，并对热点数据做了一个短时间内的缓存。

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5)
public SkuInfo getSkuInfo(String skuCode) {
  // do your biz and return sku info
}
```

以上示例代表了：当相同的 skuCode 在 5 秒内超过 50 次调用时，会自动把这个 skuCode 的值提为热点，并用最近一次的返回值直接返回。当调用低于 5 秒 50 次时，框架会自动摘除掉这个热点，使其正常地调用你原有的代码进行逻辑计算并返回。这一切都是自动的。

## 注解的属性

| 属性 | 必填 | 说明 |
| --- | --- | --- |
| `grade` | 是 | 按什么维度统计：`FLOW_GRADE_QPS` 按调用次数，`FLOW_GRADE_THREAD` 按正在执行的线程数 |
| `count` | 是 | 阈值 |
| `duration` | 是 | 统计窗口的长度，单位秒。只对 `FLOW_GRADE_QPS` 起作用 |
| `key` | 否 | 自定义热点 key 的 SpEL 表达式，默认按方法的全部参数识别 |
| `cacheSeconds` | 否 | 热点数据缓存多少秒。默认 `-1`，表示使用全局配置 `akali.hot-cache-seconds`；`0` 表示不过期 |

## 按 QPS 还是按线程数

`grade` 除了以 QPS 作为维度统计，还可以以线程个数作为维度统计：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_THREAD, count = 50, duration = 5)
public SkuInfo getSkuInfo(String skuCode) {
  // do your biz and return sku info
}
```

这代表：如果某个 skuCode 同时有 50 个线程正在执行这个方法，后面的调用就按热点处理，用热点数据直接返回。

::: tip
按线程数统计时 `duration` 不起作用，但它是必填属性，仍然要写上。两种维度的精确口径见[统计口径](./limits)。
:::

## 指定热点 key

默认情况下，热点是按方法的全部参数来识别的。如果参数里有每次都不一样的内容（比如 traceId），可以用 `key` 指定只按哪些参数识别，写法是 SpEL 表达式：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5, key = "#skuCode")
public SkuInfo getSkuInfo(String skuCode, String traceId) {
  // do your biz and return sku info
}
```

表达式的全部写法，以及没有指定 `key` 时参数是怎么比较的，见[热点 key](./hot-key)。

## 热点数据缓存多久

热点数据默认缓存 60 秒（全局配置 `akali.hot-cache-seconds`），也可以对单个方法单独指定：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5, cacheSeconds = 10)
```

## 热点期间发生了什么

有两点值得了解。

**被拦下来的请求拿到的是新数据。** 每个统计窗口内仍然会有 `count` 次请求被放行去执行你的业务方法，它们的返回值会刷新热点数据。所以被拦下来的请求拿到的始终是最近一次真实执行的结果，而不是刚成为热点那一刻的旧数据。

**刚成为热点的那一瞬间不会击穿。** 某个 key 刚成为热点、还没有热点数据的那一瞬间，同时到达的请求里只会有一个去执行业务方法，其余的等它的结果，不会一起打到下游。如果业务方法抛了异常，这些等待的请求会收到同一个异常，异常不会被缓存。这个行为可以用 `akali.hot-single-flight=false` 关掉。

## 对 RPC 框架的支持

支持任何 RPC 框架，诸如 Dubbo、OpenFeign 的 provider 端的热点处理。你完全可以把 `@AkaliHot` 标注在以上框架的 provider 端，标注在接口方法上或者实现类方法上均可。

`Mapper`、`Feign` 客户端这类本身就是动态代理的 bean 也支持，把注解标在接口方法上即可。

## 对于热点处理的一些忠告

尽量标注在一定时间范围内幂等的方法上，比如查询用户、查询订单等接口，这些接口方法在小范围时间窗口内是相对幂等的。

::: danger 不要标在有副作用的方法上
如果你标注在事务性操作的方法上，比如库存扣减，那么热点触发后，后面的调用不会再执行你的方法，可能会造成业务的错乱。因为这些业务方法本来就不是幂等的。

使用之前要对业务进行考量：**请确保你的接口在短时间窗口内是幂等的。如果接口返回的数据每时每刻都在变化，Akali 并不适合。**
:::
