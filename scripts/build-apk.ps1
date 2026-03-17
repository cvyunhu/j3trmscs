# 打包 APK：先构建 Web，再同步到 Android 并执行 Gradle
# 需要本机已安装 JDK 17 或 Android Studio（会使用其自带的 JBR）

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
if (-not (Test-Path $projectRoot)) { $projectRoot = (Get-Location).Path }
Set-Location $projectRoot

# 若当前 JAVA_HOME 无效，尝试自动检测 JDK
$jbrPaths = @(
  "C:\Program Files\Android\Android Studio\jbr",
  "${env:LOCALAPPDATA}\Programs\Android Studio\jbr",
  "C:\Program Files\Eclipse Adoptium\jdk-17*",
  "C:\Program Files\Microsoft\jdk-17*",
  "C:\Program Files\Java\jdk-17*",
  "C:\Program Files\Java\jdk-21*"
)
$needJava = $false
if (-not $env:JAVA_HOME -or -not (Test-Path (Join-Path $env:JAVA_HOME "bin\java.exe"))) {
  $needJava = $true
  foreach ($p in $jbrPaths) {
    $resolved = Resolve-Path $p -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($resolved -and (Test-Path (Join-Path $resolved "bin\java.exe"))) {
      $env:JAVA_HOME = $resolved.Path
      Write-Host "使用 JAVA_HOME: $env:JAVA_HOME"
      $needJava = $false
      break
    }
  }
  if ($needJava) {
    $javaCmd = Get-Command java -ErrorAction SilentlyContinue
    if ($javaCmd) {
      $javaDir = Split-Path (Split-Path $javaCmd.Source -Parent) -Parent
      if (Test-Path (Join-Path $javaDir "bin\java.exe")) {
        $env:JAVA_HOME = $javaDir
        Write-Host "使用 PATH 中的 Java: $env:JAVA_HOME"
        $needJava = $false
      }
    }
  }
}
if ($needJava) {
  Write-Host ""
  Write-Host "未检测到有效的 JDK。请任选其一：" -ForegroundColor Yellow
  Write-Host "  1. 安装 Android Studio（推荐，自带 JDK），或"
  Write-Host "  2. 安装 JDK 17，并设置环境变量 JAVA_HOME 指向 JDK 根目录"
  Write-Host "  注意：若曾把 JAVA_HOME 设为 D:\APK，请改为 JDK 安装路径后再打包。"
  Write-Host ""
  exit 1
}

Write-Host "1/3 构建 Web..."
npm run build:web
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2/3 同步到 Android..."
npx cap sync android
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "3/3 编译 Debug APK..."
Set-Location android
& .\gradlew.bat assembleDebug
$code = $LASTEXITCODE
Set-Location $projectRoot
if ($code -ne 0) { exit $code }

$apkPath = Join-Path $projectRoot "android\app\build\outputs\apk\debug\app-debug.apk"
if (Test-Path $apkPath) {
  Write-Host ""
  Write-Host "APK 已生成: $apkPath" -ForegroundColor Green
}
