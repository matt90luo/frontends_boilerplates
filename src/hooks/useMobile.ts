// source: https://usehooks-ts.com/react-hook/use-copy-to-clipboard

//特别契合你预渲染的一点：它的初始状态刻意设为 undefined（在首次渲染时 !!isMobile 稳定返回 false），
// 把所有 window.matchMedia 和 window.innerWidth 的读取全部放进了仅在客户端执行的 useEffect 里。这意味着即便你的营销页引入了依赖它的组件，跑 prerender.tsx 时也绝对不会触发 window is not defined 报错。
import { useCallback, useState } from "react"

type CopiedValue = string | null

type CopyFn = (text: string) => Promise<boolean>

export function useCopyToClipboard(): [CopiedValue, CopyFn] {
  const [copiedText, setCopiedText] = useState<CopiedValue>(null)

  const copy: CopyFn = useCallback(async (text) => {
    if (!navigator?.clipboard) {
      console.warn("Clipboard not supported")
      return false
    }

    try {
      await navigator.clipboard.writeText(text)
      setCopiedText(text)

      setTimeout(() => setCopiedText(null), 2000)

      return true
    } catch (error) {
      console.warn("Copy failed", error)
      setCopiedText(null)
      return false
    }
  }, [])

  return [copiedText, copy]
}
