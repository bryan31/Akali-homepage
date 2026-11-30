# 配置项

Akali 不需要任何配置就能工作。下面 7 个配置项都有默认值，需要调整时再改。

## 一览

| 配置 | 默认值 | 说明 |
| --- | --- | --- |
| `akali.hot-cache-seconds` | `60` | 热点数据的默认缓存秒数，`0` 表示不过期。可以被 `@AkaliHot` 的 `cacheSeconds` 覆盖 |
| `akali.hot-cache-max-size` | `10000` | 热点数据最多保存多少条，超出后淘汰，`0` 表示不限制 |
| `akali.hot-max-keys` | `100000` | 每个热点方法最多同时跟踪多少个不同的 key，超出后新出现的 key 不做热点识别、直接放行，`0` 表示不限制 |
| `akali.hot-single-flight` | `true` | 热点 key 还没有热点数据时，是否只放一个请求去执行业务方法 |
| `akali.enable-log` | `true` | 触发降级或热点时是否打印日志 |
| `akali.log-interval-seconds` | `1` | 同一个方法的触发日志最少间隔多少秒打印一条（会带上这段时间累计触发的次数），`0` 表示每次触发都打印 |
| `akali.log-args` | `false` | 触发日志里是否带上方法参数 |

## 在 Spring Boot 里配置

::: code-group

```yaml [application.yml]
akali:
  hot-cache-seconds: 60
  hot-cache-max-size: 10000
  hot-max-keys: 100000
  hot-single-flight: true
  enable-log: true
  log-interval-seconds: 1
  log-args: false
```

```properties [application.properties]
akali.hot-cache-seconds=60
akali.hot-cache-max-size=10000
akali.hot-max-keys=100000
akali.hot-single-flight=true
akali.enable-log=true
akali.log-interval-seconds=1
akali.log-args=false
```

:::

## 在 Spring 里配置

不带 Boot 的 Spring 环境下，不配置也能用，全部取默认值。需要调整时，声明一个 `AkaliProperty` 并交给 `PropertyInit`：

```xml
<bean id="akaliProperty" class="com.yomahub.akali.config.AkaliProperty">
  <property name="hotCacheSeconds" value="30"/>
  <property name="logArgs" value="true"/>
</bean>

<bean class="com.yomahub.akali.spring.PropertyInit">
  <constructor-arg ref="akaliProperty"/>
</bean>

<bean class="com.yomahub.akali.spring.AkaliScanner"/>
```

## 热点相关

### hot-cache-seconds

成为热点后，热点数据保留多久。热点期间每个窗口放行的请求会刷新这份数据并重新计时，所以只要热点还在，数据就一直是新的；热点消失后，数据在这个时间之后过期。

单个方法可以用 `@AkaliHot(cacheSeconds = 10)` 覆盖全局值。

### hot-cache-max-size

所有热点方法的热点数据加起来最多保存多少条。超出后先清掉已过期的，再淘汰其他的。

### hot-max-keys

每个热点方法最多同时跟踪多少个不同的 key，说明见[统计口径](./limits#热点-key-的上限)。

### hot-single-flight

默认打开。某个 key 刚成为热点、还没有热点数据时，同时到达的请求里只放一个去执行业务方法，其余的等它的结果。

关掉以后，这一瞬间到达的请求会各自执行业务方法。

## 日志相关

触发热点或降级时，Akali 打印一条 INFO 日志。默认同一个方法每秒最多一条，并带上这段时间累计触发的次数：

```text
[AKALI]Trigger fallback strategy for [com.demo.HiService:sayHi(java.lang.String)], 356 time(s) since last log
```

打开 `akali.log-args` 后会带上参数：

```text
[AKALI]Trigger hotspot strategy for [com.demo.SkuService:getSkuInfo(java.lang.String)], 128 time(s) since last log, args: [[sku-1001]]
```

::: tip
流量大的时候触发会非常频繁，建议保持 `log-interval-seconds` 的默认值。需要逐次记录时，用[监听器](./metrics#监听每一次调用)比打日志更合适。
:::
