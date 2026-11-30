# 指标与监听

## Micrometer 指标

应用里如果有 Micrometer（比如引入了 `spring-boot-starter-actuator`），Akali 会自动输出一个计数器，不需要任何配置：

```text
akali.calls{resource="类名:方法名(参数类型)", strategy="fallback|hot_method", result="pass|fallback|hot_hit|hot_load|hot_skip"}
```

三个标签：

| 标签 | 取值 |
| --- | --- |
| `resource` | 被保护的方法，格式是 `类名:方法名(参数类型)` |
| `strategy` | `fallback`（`@AkaliFallback`）或 `hot_method`（`@AkaliHot`） |
| `result` | 这一次调用的结果，见下表 |

`result` 的含义：

| result | 含义 |
| --- | --- |
| <span class="ak-tag pass">pass</span> | 没有被限流，执行了业务方法 |
| <span class="ak-tag fallback">fallback</span> | 触发了降级，执行了降级方法 |
| <span class="ak-tag hot">hot_hit</span> | 命中热点数据，直接返回，没有执行业务方法 |
| <span class="ak-tag hot">hot_load</span> | 成为热点后执行业务方法，并把结果写入热点数据 |
| <span class="ak-tag pass">hot_skip</span> | 参数无法生成热点 key，这次调用放行 |

### 几个常用的算法

以 Prometheus 为例（计数器在 Prometheus 里的名字是 `akali_calls_total`）：

```text
# 某个方法每秒触发降级的次数
rate(akali_calls_total{result="fallback"}[1m])

# 热点命中的比例：被 Akali 挡下来、没有压到下游的调用占多少
sum(rate(akali_calls_total{result="hot_hit"}[1m]))
  / sum(rate(akali_calls_total{strategy="hot_method"}[1m]))
```

### 不带 Boot 的 Spring

把 `MicrometerAkaliListener` 注册成一个 bean 即可：

```xml
<bean class="com.yomahub.akali.listener.MicrometerAkaliListener">
  <constructor-arg ref="meterRegistry"/>
</bean>
```

## 监听每一次调用

想自己处理这些事件（比如触发降级时告警），实现 `AkaliListener` 接口并注册成 bean：

```java
@Component
public class MyAkaliListener implements AkaliListener {
  @Override
  public void onEvent(AkaliMethodMeta meta, AkaliEvent event) {
    if (event == AkaliEvent.FALLBACK) {
      // alert
    }
  }
}
```

`AkaliEvent` 的五个取值和上面的 `result` 一一对应：`PASS`、`FALLBACK`、`HOT_HIT`、`HOT_LOAD`、`HOT_SKIP`。

`AkaliMethodMeta` 上常用的方法：

| 方法 | 返回 |
| --- | --- |
| `getResourceKey()` | 资源名，`类名:方法名(参数类型)` |
| `getStrategy()` | `AkaliStrategyEnum.FALLBACK` 或 `AkaliStrategyEnum.HOT_METHOD` |
| `getMethod()` | 被保护的方法 |
| `getHot()` / `getFallback()` | 方法上的注解，没有时为 `null` |

::: warning 监听器要足够轻
回调发生在业务线程里，**每一次**被 Akali 保护的调用都会回调一次，包括没有触发限流的 `PASS`。不要在里面做耗时操作；要发告警，请自己做好限频或者异步。

监听器里抛出的异常会被吞掉，不影响业务调用。
:::
