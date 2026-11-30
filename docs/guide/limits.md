# 统计口径

`count` 到底是怎么数的，这一页说清楚。

## 四种组合

| 注解 | grade | 什么时候触发 |
| --- | --- | --- |
| `@AkaliFallback` | `FLOW_GRADE_QPS` | 最近 1 秒内放行的次数达到 `count` 后，后面的调用走降级 |
| `@AkaliFallback` | `FLOW_GRADE_THREAD` | 正在执行这个方法的线程数达到 `count` 后，后面的调用走降级 |
| `@AkaliHot` | `FLOW_GRADE_QPS` | 同一个 key 在 `duration` 秒的窗口内最多放行 `count` 次，超出的调用按热点处理 |
| `@AkaliHot` | `FLOW_GRADE_THREAD` | 同一个 key 正在执行的线程数达到 `count` 后，后面的调用按热点处理 |

几点补充：

- `@AkaliHot` + QPS 的窗口，从这个 key 的第一次调用开始计时。窗口结束后重新开始，所以热点期间每个窗口仍然有 `count` 次调用会真正执行，它们的返回值用来刷新热点数据。
- `@AkaliHot` + THREAD 时 `duration` 不起作用。
- `@AkaliFallback` 没有 key 的概念，统计的是整个方法。

## 判断和计数是原子的

2.0.0 的计数由自研限流器完成，不再依赖 Sentinel。“还没到 `count`”的判断和“计数加一”是一步完成的，并发再高，放行的次数也不会超出 `count`。

应用启动后的第一波请求同样受保护，不存在“规则还没加载好”的空窗期。

## 只在当前实例内统计

统计只在当前应用实例内进行，多个实例之间互不相干。

`count = 100` 的意思是**每个实例** 100。应用部署了 10 个实例，整体上限就是 1000。按单个实例能承受的量来设置就行。

同一个应用里，同一个类的多个 bean 实例共用一份计数。

## 特殊的取值

| 取值 | 结果 |
| --- | --- |
| `count = 0` | 合法。每一次调用都触发：`@AkaliFallback` 全部走降级，`@AkaliHot` 全部按热点处理 |
| `count` 为负数 | 非法。启动时打印 ERROR，这个方法**不受保护** |
| `@AkaliHot` + QPS 且 `duration` 不大于 0 | 非法。启动时打印 ERROR，这个方法**不受保护** |

非法配置对应的日志：

```text
[AKALI] Invalid @AkaliHot on [com.demo.SkuService:getSkuInfo(java.lang.String)] (count=50, duration=0), the method is NOT protected
```

## 热点 key 的上限

每个热点方法最多同时跟踪 `akali.hot-max-keys` 个不同的 key，默认 10 万。

- 窗口结束的 key 会被自动清理
- 清理之后仍然超出时，新出现的 key 不做热点识别、直接放行，等旧的 key 过期后再跟踪

这个上限保护的是内存：参数取值非常多的方法，不会因为热点识别把内存占满。
