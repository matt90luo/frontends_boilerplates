import path from "node:path"
import { defineConfig } from "@rsbuild/core"
import { pluginReact } from "@rsbuild/plugin-react"
import { pluginTailwindcss } from "@rsbuild/plugin-tailwindcss"
// 注意：导出名应当引入其正确的插件实例化函数（通常为 TanStackRouterRspack）
import { TanStackRouterRspack } from "@tanstack/router-plugin/rspack"

const backendProxyTarget =
  process.env.BACKEND_PROXY_TARGET ?? "http://localhost:8888"

export default defineConfig({
  source: {
    entry: {
      index: "./src/index.tsx",
    },
  },

   // 依然需要配置别名，这是给 shadcn 找路径用的
  resolve: {
    alias: {
      "@": path.resolve(process.cwd(), "./src"),
    },
  },

  plugins: [pluginReact(), pluginTailwindcss()],

  tools: {
    rspack: {
      plugins: [
        // 使用正确的类/函数进行实例化
        TanStackRouterRspack({
          target: "react",
          autoCodeSplitting: true,
          // 指定自动生成路由树的文件位置（推荐配置）
          routesDirectory: "./src/routes",
          generatedRouteTree: "./src/routeTree.gen.ts",
        }),
      ],
    },
  },

  //控制 Rsbuild 打包时如何生成最终的 HTML 宿主页面以及浏览器标签页图标
  // html: {
  //   template: "./index.html",
  //   favicon: "./public/assets/images/favicon.png",
  // },


  server: {
    host: "0.0.0.0",
    port: 3333,
    proxy: {
      "/api": {
        target: backendProxyTarget,
        changeOrigin: true,
      },
    },
  },
  output: {
    distPath: {
      root: "../frontend/dist",
    },
    cleanDistPath: true,
  },
})
