# Crozz Voice 浏览器扩展

Crozz Voice 是一个原生 JavaScript 编写的 Chrome Manifest V3 扩展，提供音视频转文字、会议纪要、语音输入、双语字幕与中英互译四种模式入口。扩展无需构建步骤，也不依赖外部 JavaScript 库。

## 在 Chrome 中加载

1. 将本目录下载或克隆到本地。
2. 在 Chrome 地址栏打开 `chrome://extensions`。
3. 打开右上角的“开发者模式”。
4. 点击“加载已解压的扩展程序”。
5. 选择包含本扩展 `manifest.json` 的 `apps/extension` 文件夹。

## 功能说明

- 弹出面板提供四种模式入口和简要使用说明。
- 选择网页中的文本后会显示翻译气泡。词典收录的常用中英词语在本地即时查询，其他文本会交由配置的翻译 API 处理。
- 页面检测到视频元素时会显示双语字幕浮层。浮层可以拖动或开关；字幕内容可由扩展消息更新。浮层提供原文与译文的占位内容，本扩展本身不执行音视频识别。
- 弹出面板的本地查词支持约 50 个常用中英词条。
- 票据状态从 `chrome.storage.local` 的 `ticket` 和 `expires` 字段读取。“每日领码”按钮打开 [crozz.me](https://crozz.me)。

四种模式入口用于说明和呈现对应模式。音视频转写、会议纪要和语音输入的完整处理流程需要接入相应服务；本扩展当前实现网页划词翻译与字幕浮层基础能力。

## API 设置

打开弹出面板中的“API 设置”，填写兼容 OpenAI Chat Completions 的 Base URL、模型名和 API Key，然后保存。Base URL 可以是服务的 API 根地址（例如 `https://api.example.com/v1`），也可以直接填写到 `/chat/completions`。API Key 使用密码输入框，只在输入时显示；已保存的密钥不会回显完整内容，并保存在当前浏览器的扩展本地存储中。清除设置会移除 API Key、Base URL 和模型名。

未设置 API Key 时，翻译会给出设置提示，并提供前往 `crozz.me` 领取每日票据的指引。扩展不会内置或硬编码 API Key。领取票据与 API Key 的兑换或绑定需要由相应服务支持。

## 开源与验证说明

本扩展以可阅读、可修改的原生 HTML、CSS 和 JavaScript 提供。可以在遵守仓库许可证及第三方服务条款的前提下使用和修改。

**未真机验；未在真实 Chrome 验证。**
