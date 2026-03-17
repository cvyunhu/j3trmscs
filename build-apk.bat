@echo off
chcp 65001 >nul
echo ========== 方案二：命令行打 APK ==========
echo.

if "%JAVA_HOME%"=="" (
    echo [提示] 未检测到 JAVA_HOME，可能无法编译 Android。
    echo 请先安装 JDK 17 并设置 JAVA_HOME，详见 BUILD_APK.md
    echo.
    pause
)

cd /d "%~dp0"

echo [1/3] 构建网页...
call npm run build:web
if errorlevel 1 (
    echo 构建网页失败。
    pause
    exit /b 1
)

echo.
echo [2/3] 同步到 Android...
call npx cap sync android
if errorlevel 1 (
    echo 同步失败。
    pause
    exit /b 1
)

echo.
echo [3/3] 编译 APK...
cd android
call gradlew.bat assembleDebug
cd ..
if errorlevel 1 (
    echo 编译 APK 失败，请检查 JAVA_HOME 与 Android SDK。
    pause
    exit /b 1
)

echo.
echo ========== 完成 ==========
echo APK 位置：%~dp0android\app\build\outputs\apk\debug\app-debug.apk
echo 将此文件拷到手机安装即可。
echo.
pause
