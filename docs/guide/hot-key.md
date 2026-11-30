# 热点 key

Akali 靠热点 key 判断“这两次调用是不是同一个热点”。key 相同的调用一起计数，成为热点后也共用同一份热点数据。

## 默认：方法的全部参数

没有指定 `key` 时，热点按方法的全部参数来识别：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5)
public SkuInfo getSkuInfo(String shopId, String skuCode) {
  // shopId 和 skuCode 都相同，才算同一个热点
}
```

## 用 SpEL 指定 key

参数里有每次都不一样的内容（比如 traceId），或者只想按其中一部分参数识别时，用 `key` 指定：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5, key = "#skuCode")
public SkuInfo getSkuInfo(String skuCode, String traceId) {
  // do your biz and return sku info
}
```

`key` 是一个 SpEL 表达式，可以这样写：

| 写法 | 例子 | 含义 |
| --- | --- | --- |
| 参数名 | `#skuCode` | 名为 `skuCode` 的参数 |
| 参数下标 | `#p0`、`#a0` | 第 1 个参数，两种写法等价 |
| 参数的属性 | `#query.id` | 参数 `query` 的 `id` 属性 |
| 多个参数 | `{#shopId, #skuCode}` | 两个参数一起作为 key |
| 容器里的 bean | `@skuKeys.of(#query)` | 调用名为 `skuKeys` 的 bean 的 `of` 方法 |
| 根对象 | `#root.args[0]`、`#root.methodName` | 根对象上有 `args`、`method`、`methodName`、`target`、`targetClass` |

::: tip 用参数名需要 -parameters
按参数名引用（`#skuCode`）需要编译时带上 `-parameters`。Spring Boot 的工程默认已经带了；否则请用 `#p0` 这种下标写法。
:::

### 写错了会怎样

- **表达式语法错误，或者引用了不存在的变量**：应用启动时直接报错。SpEL 遇到不存在的变量只会得到 `null`，如果不在启动时检查，写错一个变量名会让所有调用得到同一个 key，进而返回别人的数据。
- **运行时求值失败**（比如 `#query.id` 里的 `query` 是 `null`）：这次调用直接放行，不做热点识别。

## key 是怎么比较的

不管是全部参数还是表达式的结果，Akali 都是按“值”比较的：

- `String`、数字、枚举、日期、`BigDecimal` 这类 JDK 自带的类型，直接使用其自身的相等性
- 数组、集合、`Map`、`Optional` 逐个元素比较
- 你自己定义的对象（普通 DTO、`record`、Lombok 的 `@Data` 等），不管有没有实现 `equals`，都按“类型 + 全部字段的值”比较

所以下面两次调用是同一个 key，即使 `query` 是两个不同的对象：

```java
skuService.search(new SkuQuery(1001L, "shoes"));
skuService.search(new SkuQuery(1001L, "shoes"));
```

个别取不了字段值的对象（字段里有流、存在循环引用等），如果实现了 `equals` / `hashCode`，则使用它自身的相等性。

::: tip equals 只比较部分字段的类
比如 `equals` 只比较 `id` 的实体，Akali 仍然按全部字段区分。想只按 `id` 识别热点，用 `key = "#query.id"`。
:::

## key 在调用进入时就确定了

key 记录的是调用进入那一刻参数值的快照。业务方法执行过程中再修改入参，不影响热点识别：

```java
@AkaliHot(grade = FlowGradeEnum.FLOW_GRADE_QPS, count = 50, duration = 5)
public List<SkuInfo> search(SkuQuery query) {
  if (query.getPageSize() == null) {
    query.setPageSize(20); // 修改了入参，这次调用的 key 不变
  }
  // do your biz and return sku list
}
```

进来时没带 `pageSize` 的调用是同一个 key；进来时就带着 `pageSize = 20` 的调用是另一个 key。

## 无法生成 key 的参数

流、`HttpServletRequest`、lambda 这类没有值语义的参数，或者参数对象过大，Akali 无法生成可靠的 key。这时候：

- 这次调用直接放行，不做热点识别
- 这个方法启动后首次出现这种情况时，打印一条 WARN 日志：

```text
[AKALI] Hotspot detection is skipped for [com.demo.SkuService:export(java.io.OutputStream)]: ...
```

- 监听器会收到一次 `HOT_SKIP` 事件，指标里对应 `result="hot_skip"`

Akali 的取舍是：宁可不识别热点，也不能让两个不同的参数得到同一个 key。

::: tip 遇到这种情况
用 `key` 把真正决定结果的那几个参数挑出来，比如 `key = "#query.id"`，就可以正常识别了。
:::

## 最多跟踪多少个 key

每个热点方法最多同时跟踪 `akali.hot-max-keys` 个不同的 key，默认 10 万。窗口结束的 key 会被自动清理；仍然超出时，新出现的 key 不做热点识别、直接放行。

热点数据本身的条数由 `akali.hot-cache-max-size` 控制，默认 1 万条，超出后淘汰。两个配置见[配置项](./config)。
