# Crozz Voice 桌面应用

Crozz Voice 是一个开源 Electron 桌面工作台，包含音视频转文字、会议纪要、语音输入、双语字幕和中英互译功能，支持 Windows、macOS 和 Linux。

## 运行

在 `apps/desktop` 目录执行：

```bash
npm install
npm start
```

## 打包

Linux AppImage：

```bash
npm run build:linux
```

Windows NSIS 安装包：

```bash
npm run build:win
```

macOS DMG：

```bash
npm run build
```

`npm run build` 会按照当前平台的默认配置生成安装包。也可以直接运行 `npx electron-builder --mac dmg` 生成 macOS DMG。

## 功能说明

- 音视频文件拖放和选择，展示演示时间轴并导出 SRT、TXT。
- 会议录音、录音回放和可编辑的议题、结论、待办模板。
- 使用浏览器 SpeechRecognition 或 webkitSpeechRecognition 进行语音输入。
- 输入逐行原文和译文，生成双语 SRT 字幕。
- 常用中英词汇使用本地词典，长句通过用户配置的兼容 Chat Completions API 翻译。
- API Key、API Base 和模型配置保存在本机 localStorage。
- 票据支持本地长度和字符集格式校验，每日领码入口为 https://crozz.me。

音视频转文字目前是界面和时间轴演示，需要接入本地 Whisper 或兼容 API 后才能执行真实识别。浏览器语音识别是否可用取决于运行环境。

## Key 安全说明

项目不会硬编码 API Key。用户填写的 Key 仅保存在当前应用的本机 localStorage，并由渲染进程按用户配置发送给 API。请使用可信 API 地址，并根据服务商要求管理和撤销 Key。

## 开源说明

本目录代码不依赖业务闭源组件，使用 Electron 和 electron-builder 构建。请根据项目根目录的开源许可证使用和发布代码。

## 验证状态

当前未进行 Windows、macOS、Linux 的真机打包和运行验证。
