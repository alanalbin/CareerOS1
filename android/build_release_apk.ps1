$ErrorActionPreference = "Stop"

$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$AppDir = Join-Path $ProjectDir "app\src\main"
$BuildDir = Join-Path $ProjectDir "build-release"
$ReleaseDir = Join-Path $ProjectDir "release"
$SdkDir = "$env:LOCALAPPDATA\Android\Sdk"
$BuildTools = Join-Path $SdkDir "build-tools\36.0.0"
$AndroidJar = Join-Path $SdkDir "platforms\android-37.0\android.jar"
$JbrBin = "C:\Program Files\Android\Android Studio\jbr\bin"

$Aapt2 = Join-Path $BuildTools "aapt2.exe"
$D8 = Join-Path $BuildTools "d8.bat"
$ZipAlign = Join-Path $BuildTools "zipalign.exe"
$ApkSigner = Join-Path $BuildTools "apksigner.bat"
$Javac = Join-Path $JbrBin "javac.exe"
$Keytool = Join-Path $JbrBin "keytool.exe"

$GenDir = Join-Path $BuildDir "gen"
$ObjDir = Join-Path $BuildDir "obj"
$DexDir = Join-Path $BuildDir "dex"
$CompiledResZip = Join-Path $BuildDir "compiled_res.zip"
$UnsignedApk = Join-Path $BuildDir "app-unsigned.apk"
$AlignedApk = Join-Path $BuildDir "app-aligned.apk"
$FinalApk = Join-Path $ReleaseDir "CareerOS-v1.1.0.apk"

Remove-Item -Recurse -Force $BuildDir -ErrorAction SilentlyContinue
New-Item -ItemType Directory -Force $GenDir, $ObjDir, $DexDir, $ReleaseDir | Out-Null

Write-Host "[1/7] Compiling resources..."
& $Aapt2 compile --dir (Join-Path $AppDir "res") -o $CompiledResZip
if ($LASTEXITCODE -ne 0) { throw "aapt2 compile failed" }

Write-Host "[2/7] Linking resources and generating R.java..."
& $Aapt2 link `
    -I $AndroidJar `
    --manifest (Join-Path $AppDir "AndroidManifest.xml") `
    --java $GenDir `
    -o $UnsignedApk `
    $CompiledResZip `
    --auto-add-overlay
if ($LASTEXITCODE -ne 0) { throw "aapt2 link failed" }

Write-Host "[3/7] Compiling Java sources..."
$JavaFiles = @(
    Get-ChildItem -Path (Join-Path $AppDir "java") -Filter "*.java" -Recurse | ForEach-Object { $_.FullName }
    Get-ChildItem -Path $GenDir -Filter "*.java" -Recurse | ForEach-Object { $_.FullName }
)
& $Javac --release 11 -classpath $AndroidJar -d $ObjDir @JavaFiles
if ($LASTEXITCODE -ne 0) { throw "javac failed" }

Write-Host "[4/7] Dexing optimized release bytecode..."
$ClassFiles = Get-ChildItem -Path $ObjDir -Filter "*.class" -Recurse | ForEach-Object { $_.FullName }
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
$env:PATH = "$JbrBin;$env:PATH"
& $D8 --release --lib $AndroidJar --min-api 24 --output $DexDir @ClassFiles
if ($LASTEXITCODE -ne 0) { throw "d8 failed" }

Write-Host "[5/7] Packaging classes.dex and aligning APK (4-byte)..."
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$Zip = [System.IO.Compression.ZipFile]::Open($UnsignedApk, [System.IO.Compression.ZipArchiveMode]::Update)
[System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($Zip, (Join-Path $DexDir "classes.dex"), "classes.dex") | Out-Null
$Zip.Dispose()

& $ZipAlign -f -p 4 $UnsignedApk $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

Write-Host "[6/7] Signing release APK (v1 + v2 + v3)..."
$KeystorePath = Join-Path $ProjectDir "careeros-release.jks"
$KeyAlias = "careeros"
$StorePass = if ($env:CAREEROS_KEYSTORE_PASS) { $env:CAREEROS_KEYSTORE_PASS } else { "CareerOSRelease2026" }
if (-not (Test-Path $KeystorePath)) {
    & $Keytool -genkeypair -v `
        -keystore $KeystorePath `
        -storepass $StorePass `
        -alias $KeyAlias `
        -keypass $StorePass `
        -keyalg RSA `
        -keysize 2048 `
        -validity 10000 `
        -dname "CN=Career OS,O=Career OS,C=IN"
    if ($LASTEXITCODE -ne 0) { throw "keytool failed" }
}

& $ApkSigner sign `
    --ks $KeystorePath `
    --ks-key-alias $KeyAlias `
    --ks-pass "pass:$StorePass" `
    --key-pass "pass:$StorePass" `
    --v1-signing-enabled true `
    --v2-signing-enabled true `
    --v3-signing-enabled true `
    --out $FinalApk `
    $AlignedApk
if ($LASTEXITCODE -ne 0) { throw "apksigner failed" }

Write-Host "[7/7] Verifying APK signature..."
& $ApkSigner verify --verbose $FinalApk
if ($LASTEXITCODE -ne 0) { throw "apksigner verify failed" }

Remove-Item -Recurse -Force $BuildDir -ErrorAction SilentlyContinue
$Info = Get-Item $FinalApk
$Hash = (Get-FileHash -Path $FinalApk -Algorithm SHA256).Hash
Write-Host ""
Write-Host "Release APK ready: $($Info.FullName)"
Write-Host "Size: $([Math]::Round($Info.Length / 1KB, 1)) KB"
Write-Host "SHA-256: $Hash"
