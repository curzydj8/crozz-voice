# Crozz Voice Android

Crozz Voice 是一个开源的 Android 端四合一语音工具，包含：

- 音视频转文字
- 会议纪要
- 语音输入
- 双语字幕
- 中英互译

## 目录结构

```text
apps/android/
├── settings.gradle
├── build.gradle
├── app/
│   ├── build.gradle
│   └── src/main/
│       ├── AndroidManifest.xml
│       ├── assets/index.html
│       └── java/me/crozz/voice/MainActivity.kt
└── README.md
```

应用使用单个 Kotlin Activity 创建 WebView，全部功能界面位于 `app/src/main/assets/index.html`。项目只使用 Android SDK 和 Kotlin 标准库，不包含第三方 Android 库。

## 构建步骤

环境要求：

- JDK 17
- Android Studio，或已安装 Android SDK 和 Gradle
- Android SDK Platform 34
- Android Gradle Plugin 8.5.2
- Kotlin Gradle Plugin 2.0.20

使用 Android Studio 打开 `apps/android` 目录，等待 Gradle 同步后，在 Android Studio 中运行或构建应用。

仓库未包含 Gradle Wrapper 时，可以在 `apps/android` 目录执行以下命令生成 Wrapper：

```bash
gradle wrapper --gradle-version 8.7
```

生成 Wrapper 后，构建 Debug APK：

```bash
./gradlew assembleDebug
```

Windows 环境可以执行：

```bat
gradlew.bat assembleDebug
```

APK 通常位于：

```text
app/build/outputs/apk/debug/app-debug.apk
```

## 权限说明

应用声明并按需使用以下权限：

- `INTERNET`：调用用户配置的转写、纪要和翻译接口。
- `RECORD_AUDIO`：录制语音以及使用 WebView 的音频捕获功能。该权限会在用户开始录音时请求。
- `MODIFY_AUDIO_SETTINGS`：配合录音和音频播放使用。

文件选择器支持选择音频和视频文件。应用通过系统文件选择器读取用户主动选择的文件。

## API Key 与每日领码

用户需要在应用的 API 设置区域自行填写 API Key、API Base URL 和模型名。API Key 只保存在本机的私有 SharedPreferences 中，不会硬编码在项目代码内。清除 API Key 后，应用会同时移除本地保存的 API Key。

单词和短语优先使用内置的中英本地词典。长句翻译、音频转写和使用 API 生成会议纪要需要用户配置的接口可用。

每日领码入口为：

```text
https://crozz.me
```

用户可以点击应用中的“每日领码 crozz.me”按钮打开该页面，并将获得的票据填入应用。票据只保存在本机。

## 当前状态与限制

**未真机验证**

已知限制：

- WebView 对语音实时识别的支持取决于 Android 系统 WebView 版本和设备环境，部分设备可能不支持 `webkitSpeechRecognition`。
- 音频转写、长句翻译和会议纪要依赖用户填写的 API Base URL、API Key 以及对应服务接口的可用性。
- WebView 的录音格式通常为设备支持的 `audio/webm` 或相近格式，具体格式由设备 WebView 实现决定。
- 应用默认禁止明文网络请求，API Base URL 应使用 HTTPS。
- 文件选择和麦克风权限受 Android 系统授权策略及设备厂商设置影响。
