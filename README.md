# 拾词 · 六级学习手帐

> 把真题里遇见的词，慢慢变成自己的词汇。

[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![Cloudflare Workers](https://img.shields.io/badge/Cloudflare-Workers-F38020?logo=cloudflare&logoColor=white)](https://workers.cloudflare.com/)

**在线体验：** [拾词手帐](https://wordlog-cet6-notebook.lucky-team-7731.chatgpt.site)（当前为私人站点，需要使用获准的 ChatGPT 账号登录）

拾词手帐用来整理英语六级真题和练习中的生词、多词性、短语、例句与阅读同义替换。可以手动录入，也可以上传笔记照片交给视觉模型识别；核对保存后，通过拼写、释义和词性练习逐步巩固。

## 功能

- **图片识别与整理**：一次上传最多 4 张笔记或练习图片，识别后按单词、短语、句子和同义替换分类；保存前可逐条编辑和勾选。
- **个人词库**：记录多个词性及释义、音标、例句、来源、备注和同义替换，支持搜索、编辑、删除和 JSON 导入导出。
- **三种练习**：中译英拼写、英译汉自评、按语境选择词性。
- **间隔复习**：根据回忆结果安排复习时间；忘记的内容会较快重现，熟悉的内容逐步拉长间隔。调度算法参考 SM-2。
- **跨设备保存**：词条、复习进度和复习记录保存在 Cloudflare D1。
- **暖色手帐界面**：以柔和的奶油底色、陶土橙和鼠尾草绿搭配，支持手机和桌面使用。

## 数据与图片

在线站点目前设置为私人访问。词库和复习进度保存在该站点绑定的 Cloudflare D1 数据库，不写入本仓库。图片会发送到配置的视觉模型接口用于识别，应用不会把原图保存进词库；模型服务商的请求日志和数据保留规则以服务商说明为准。

仓库不包含个人词条、上传图片、API 密钥或本地数据库。图片识别会消耗所配置模型服务商的额度，具体费用按服务商账号和套餐计算。

## 技术栈

- React 19、TypeScript、Vinext、Vite
- Cloudflare Workers 与 D1
- 兼容 OpenAI 图片输入接口的视觉模型；当前线上配置使用阿里云百炼 `qwen3-vl-plus`

## 本地开发

需要 Node.js 22.13 或更新版本。

```bash
npm run install:ci
npm run dev
```

构建和本地预览：

```bash
npm run build
npm start
```

本地图片识别需要在 `.dev.vars` 中配置模型服务参数；不要把密钥提交到 Git：

```dotenv
VISION_API_KEY=你的模型服务密钥
VISION_BASE_URL=服务商兼容接口的基础地址
VISION_MODEL=qwen3-vl-plus
```

运行环境还需要将 Cloudflare D1 数据库绑定为 `DB`。独立部署时，请使用自己的 Site/Worker、D1 数据库和模型密钥；当前站点的私有词库不会随代码仓库复制。

## 许可协议

本项目采用 [MIT License](LICENSE)。
