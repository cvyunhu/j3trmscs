@echo off
chcp 65001 >nul
echo ========== 安装 Android SDK 必要组件 ==========
echo.

if "%ANDROID_HOME%"=="" (
    echo [错误] 未设置 ANDROID_HOME。
    echo 请先按 BUILD_APK.md 第二节完成：
    echo 1. 下载 Command line tools only 的 zip
    echo 2. 解压到 D:\android-sdk\cmdline-tools\latest\ 下（保证 bin\sdkmanager.bat 存在）
    echo 3. 系统环境变量里新建 ANDROID_HOME = D:\android-sdk
    echo 4. Path 里添加 %%ANDROID_HOME%%\cmdline-tools\latest\bin
    echo 5. 重新打开命令行后再运行本脚本
    echo.
    pause
    exit /b 1
)

set "SDK_ROOT=%ANDROID_HOME%"
set "SDKMAN=%SDK_ROOT%\cmdline-tools\latest\bin\sdkmanager.bat"

if not exist "%SDKMAN%" (
    echo [错误] 找不到 sdkmanager：%SDKMAN%
    echo 请确认 ANDROID_HOME 指向的目录下存在 cmdline-tools\latest\bin\sdkmanager.bat
    echo 详见 BUILD_APK.md 第二节 2.2 的目录结构说明。
    echo.
    pause
    exit /b 1
)

echo 使用 ANDROID_HOME = %ANDROID_HOME%
echo 将安装：platform-tools, build-tools;34.0.0, platforms;android-34
echo 若提示接受协议，输入 y 回车即可。
echo.

call "%SDKMAN%" --sdk_root="%SDK_ROOT%" --install "platform-tools" "build-tools;34.0.0" "platforms;android-34"
if errorlevel 1 (
    echo.
    echo 安装失败，请检查网络或按 BUILD_APK.md 手动执行 sdkmanager 命令。
    pause
    exit /b 1
)

echo.
echo ========== 安装完成 ==========
echo 接下来可在项目根目录运行 build-apk.bat 打 APK。
echo.
pause
