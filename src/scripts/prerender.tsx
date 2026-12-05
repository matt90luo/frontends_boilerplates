import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import type { ReactNode } from "react"
import { renderToStaticMarkup } from "react-dom/server"
//预渲染脚本的作用是把 rsbuild build 生成的静态 dist/ 目录加工成对爬虫友好的静态 HTML。在日常写代码调试时，你完全不需要也不应该跑它
// ==================== 1. 基础配置区 ====================
const distRoot = path.resolve(process.cwd(), "dist")
const siteOrigin = (
  process.env.PUBLIC_SITE_URL ?? "https://example.com"
).replace(/\/$/, "")

type LocaleConfig = {
  htmlLang: "zh-CN" | "en"
  pathPrefix: "zh" | "en"
}

const LOCALES: LocaleConfig[] = [
  { htmlLang: "zh-CN", pathPrefix: "zh" },
  { htmlLang: "en", pathPrefix: "en" },
]

type PrerenderPage = {
  path: string
  title: string
  description: string
  htmlLang: "zh-CN" | "en"
  body: ReactNode
  jsonLd?: Record<string, unknown>
}

// ==================== 2. HTML 与 SEO 元数据注入工具 ====================
function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function getAlternateUrls(pagePath: string) {
  const match = pagePath.match(/^\/(zh|en)(?=\/|$)/)
  if (!match) return { zh: pagePath, en: pagePath }
  return {
    zh: pagePath.replace(/^\/(zh|en)(?=\/|$)/, "/zh"),
    en: pagePath.replace(/^\/(zh|en)(?=\/|$)/, "/en"),
  }
}

function buildMetaTags(page: PrerenderPage) {
  const { zh, en } = getAlternateUrls(page.path)
  const canonical = `${siteOrigin}${page.path}`
  const title = escapeHtml(page.title)
  const description = escapeHtml(page.description)

  const jsonLdScript = page.jsonLd
    ? `<script type="application/ld+json">${JSON.stringify({
        ...page.jsonLd,
        url: canonical,
      })}</script>`
    : ""

  return `
    <meta name="description" content="${description}" />
    <link rel="canonical" href="${canonical}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${title}" />
    <meta property="og:description" content="${description}" />
    <meta property="og:url" content="${canonical}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${title}" />
    <meta name="twitter:description" content="${description}" />
    <link rel="alternate" hreflang="zh-CN" href="${siteOrigin}${zh}" />
    <link rel="alternate" hreflang="en" href="${siteOrigin}${en}" />
    ${jsonLdScript}
  `
}

function injectPageHtml(baseHtml: string, page: PrerenderPage) {
  if (!baseHtml.includes('<div id="root"></div>')) {
    throw new Error('Template index.html missing <div id="root"></div>')
  }

  const staticMarkup = renderToStaticMarkup(page.body)

  return baseHtml
    .replace(/<html lang="[^"]*"/, `<html lang="${page.htmlLang}"`)
    .replace(/<title>.*?<\/title>/s, `<title>${escapeHtml(page.title)}</title>`)
    .replace("</head>", `${buildMetaTags(page)}\n  </head>`)
    .replace('<div id="root"></div>', `<div id="root">${staticMarkup}</div>`)
}

// ==================== 3. 路由清单定义区（按业务扩展） ====================
async function collectPages(): Promise<PrerenderPage[]> {
  const pages: PrerenderPage[] = []

  // TODO: 若有动态详情页，可在此读取本地 JSON 或请求后端公开 API
  // const catalog = JSON.parse(await readFile("public-catalog.json", "utf8"))

  for (const { htmlLang, pathPrefix } of LOCALES) {
    // 示例 1：多语言首页
    pages.push({
      path: `/${pathPrefix}`,
      title: htmlLang === "zh-CN" ? "首页 - 产品名" : "Home - Product",
      description:
        htmlLang === "zh-CN" ? "中文站点描述" : "English site description",
      htmlLang,
      body: (
        <main>
          <h1>{htmlLang === "zh-CN" ? "欢迎使用" : "Welcome"}</h1>
        </main>
      ),
    })

    // 示例 2：带结构化数据的工具/文章详情页
    pages.push({
      path: `/${pathPrefix}/pricing`,
      title: htmlLang === "zh-CN" ? "定价方案" : "Pricing",
      description: htmlLang === "zh-CN" ? "透明按量计费" : "Pay as you go",
      htmlLang,
      body: (
        <main>
          <h1>Pricing</h1>
        </main>
      ),
      jsonLd: {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: "Product Name",
      },
    })
  }

  return pages
}

// ==================== 4. 产物写入（HTML / 根跳转 / Sitemap / Robots） ====================
async function main() {
  const baseHtml = await readFile(path.join(distRoot, "index.html"), "utf8")
  const pages = await collectPages()

  // 1) 生成各静态路由 HTML
  for (const page of pages) {
    const outFile = path.join(
      distRoot,
      page.path === "/" ? "index.html" : `${page.path.slice(1)}/index.html`,
    )
    await mkdir(path.dirname(outFile), { recursive: true })
    await writeFile(outFile, injectPageHtml(baseHtml, page), "utf8")
  }

  // 2) 根路径 index.html 注入默认语言客户端跳转（未带 /zh 或 /en 前缀时自动归位）
  const redirectScript = `
    <script>
      (function () {
        var p = window.location.pathname;
        if (!/^\\/(zh|en)(?=\\/|$)/.test(p)) {
          window.location.replace(p === "/" ? "/zh/" : "/zh" + p);
        }
      })();
    </script>
  `
  await writeFile(
    path.join(distRoot, "index.html"),
    baseHtml.replace("</head>", `${redirectScript}\n  </head>`),
    "utf8",
  )

  // 3) 自动生成 sitemap.xml 与 robots.txt
  const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map((p) => `  <url><loc>${siteOrigin}${p.path}</loc></url>`).join("\n")}
</urlset>
`
  await writeFile(path.join(distRoot, "sitemap.xml"), sitemapXml, "utf8")
  await writeFile(
    path.join(distRoot, "robots.txt"),
    `User-agent: *\nAllow: /\n\nSitemap: ${siteOrigin}/sitemap.xml\n`,
    "utf8",
  )

  console.log(`[SSG] Prerendered ${pages.length} pages, sitemap.xml & robots.txt`)
}

main()