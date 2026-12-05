// source: https://usehooks-ts.com/react-hook/use-copy-to-clipboard

//把异步的 navigator.clipboard.writeText、兼容性降级判断以及“复制成功 2 秒后自动恢复状态”的 UI 交互收拢在一起。业务组件里只需解构 [copiedText, copy] 就能直接切换复制按钮的勾选图标。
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
