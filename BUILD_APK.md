# 打包 APK 说明

本工程使用 **Capacitor** 将 Web 端打包成 Android APK。

## 环境要求

- **Node.js**：已安装（用于 `npm run build:web`）
- **JDK 17**（或 Android Studio 自带的 JBR）  
  - 当前若把 `JAVA_HOME` 设成了 `D:\APK` 会报错，需改为本机 JDK 根目录。

## 方式一：用脚本打包（推荐）

在项目根目录执行（PowerShell）：

```powershell
.\scripts\build-apk.ps1
```

脚本会尝试自动查找 JDK（含 Android Studio 的 JBR、PATH 里的 java），再依次执行：构建 Web → 同步到 android → 执行 `gradlew assembleDebug`。

成功后 APK 路径为：

```
android\app\build\outputs\apk\debug\app-debug.apk
```

## 方式二：手动打包

1. **设置 JAVA_HOME**  
   指向 JDK 17 根目录，例如：
   - 使用 Android Studio 自带：`C:\Program Files\Android\Android Studio\jbr`
   - 或本机安装的 JDK：`C:\Program Files\Java\jdk-17.x.x`

2. **构建并同步**
   ```bash
   npm run build:web
   npx cap sync android
   ```

3. **打 Debug APK**
   ```bash
   cd android
   .\gradlew.bat assembleDebug
   ```

4. **输出**  
   `android\app\build\outputs\apk\debug\app-debug.apk`

## 安装到手机

- 将 `app-debug.apk` 拷到手机后直接安装（需允许“未知来源”）。
- 或连接手机后执行：`npx cap run android` 自动安装并运行。

## 发布用签名（可选）

当前为 **Debug 包**，仅用于测试。若要上架或正式分发，需在 `android/app/build.gradle` 中配置 signingConfig，并使用 `assembleRelease` 打 Release 包。
