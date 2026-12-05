import { defineConfig } from '@hey-api/openapi-ts';

export default defineConfig({
  // 支持本地文件路径（如 './openapi.json'）或后端服务的在线 URL（如 FastAPI 的 '/openapi.json'）
  input: './openapi.json',
  output: {
    path: './src/lib/api/openapi',
    // 如果你使用 Biome 格式化代码，可以直接开启内置格式化
    format: 'biome',
  },
  plugins: [
    '@hey-api/typescript', // 必须保留，用于生成请求/响应的 TS 类型
    '@hey-api/client-fetch', // 生成基于原生 fetch 的 client 实例
    {
      name: '@hey-api/sdk',
      operations: {
        strategy: 'byTags', // 按 OpenAPI 的 tags 分组生成类
        containerName: '{{name}}Service', // 例如 tag 为 users -> UsersService
        methods: 'static', // 生成静态方法，直接通过 UsersService.xxx() 调用
      },
    },
  ],
});