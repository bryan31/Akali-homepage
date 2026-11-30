/**
 * 首页代码片段用的极简高亮。片段都是写死在组件里的静态文本，
 * 这里只负责转义并给注解、关键字、数字等包一层 span。
 */

function escapeHtml(text: string) {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

const JAVA_TOKENS = new RegExp(
  [
    '(\\/\\/[^\\n]*)', // 1 注释
    '("(?:[^"\\\\]|\\\\.)*")', // 2 字符串
    '(@[A-Za-z_]\\w*)', // 3 注解
    '\\b(public|private|protected|class|interface|return|new|void|int|long|boolean|static|final|if|else|implements|extends|throws|import|package)\\b', // 4 关键字
    '\\b(\\d+)\\b', // 5 数字
    '\\b([A-Z][A-Z0-9_]{2,})\\b', // 6 常量
    '\\b([A-Z]\\w*)\\b', // 7 类型
    '\\b([a-z_]\\w*)(?=\\()', // 8 方法名
  ].join('|'),
  'g',
)

const JAVA_CLASSES = ['', 'c', 's', 'a', 'k', 'n', 'o', 't', 'f']

export function highlightJava(code: string) {
  let html = ''
  let last = 0
  for (const match of code.matchAll(JAVA_TOKENS)) {
    const index = match.index ?? 0
    html += escapeHtml(code.slice(last, index))
    const group = match.findIndex((value, i) => i > 0 && value !== undefined)
    html += `<span class="tk-${JAVA_CLASSES[group]}">${escapeHtml(match[0])}</span>`
    last = index + match[0].length
  }
  return html + escapeHtml(code.slice(last))
}

export function highlightXml(code: string) {
  return escapeHtml(code).replace(
    /(&lt;\/?)([\w.-]+)(&gt;)/g,
    '<span class="tk-p">$1</span><span class="tk-k">$2</span><span class="tk-p">$3</span>',
  )
}

/** 按行拆开，方便逐行做入场动画 */
export function toLines(html: string) {
  return html.split('\n')
}
