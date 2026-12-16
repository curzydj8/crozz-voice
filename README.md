# Crozz Voice — 四合一免费应用

> 最厉害的永远是中间商。我们不生产 AI，我们只是 AI 的连接工。

现在收费的四类工具做成一个免费开源应用:音视频转文字 / 会议转写纪要 / 跨应用语音输入 / 双语字幕 + 中英互译(单词本地词典,长句用你自己的 API Key)。

## 结构
- `packages/core/` 统一接口核心包(词典/翻译/票据/导出,零依赖,Astra 编写,till 测试)
- `apps/extension/` 浏览器插件(MV3)
- `apps/desktop/` 桌面应用(Electron,Windows/macOS/Linux 同一代码)
- `apps/android/` 安卓应用(Kotlin+WebView)
- `docs/DESIGN-16D.md` 16维设计定版;`docs/CONSULT-3AI.md` ChatGPT/Gemini/Astra 三家咨询原文

## 每日领码
免费使用,每天回 https://crozz.me/voice/ 领取设备绑定签名票据(防共享,领完当天离线可用);GitHub Pages 镜像领码页 https://curzydj8.github.io/crozz-voice/claim-page/ (跨域调 crozz.me 签票,私钥只在服务器)。票据不是 DRM,开源客户端可改,引流靠价值不靠锁。

## 状态
v0.1 骨架:核心包测试通过;四端界面与翻译可用;真 Whisper 转写、签票服务端、各端打包发布为后续阶段。未真机验证的端在各自 README 标注。

## 许可
MIT
