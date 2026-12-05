//它把全站的成功/错误提示标题统一收口
//一个值得注意的细节：目前这个函数内部并没有调用任何 React 内置 Hook（严格来说是个普通函数），之所以依然保留 use 前缀放在 hooks/ 里，
// 最大的工程价值在于扩展性——你项目里集成了 i18n，后续只需在 useCustomToast 内部加上 const { t } = useTranslation() 来翻译提示标题，全站所有调用它的业务页面一行代码都不用改。
import { toast } from "sonner"

export const useCustomToast = () => {
  const showSuccessToast = (description: string) => {
    toast.success("Success!", {
      description,
    })
  }

  const showErrorToast = (description: string) => {
    toast.error("Something went wrong!", {
      description,
    })
  }

  return { showSuccessToast, showErrorToast }
}
