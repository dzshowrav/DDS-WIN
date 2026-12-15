# DDS Windows Update Script
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Updating DDS..." -ForegroundColor Cyan

# Stop services if running
& node "$ScriptDir\dds-ui\index.js" stop 2>$null

# Pull git if repository exists
if (Test-Path "$ScriptDir\.git") {
    try {
        Push-Location $ScriptDir
        git pull
        Pop-Location
    } catch {}
}

# Ensure PHP SSL CA bundle & php.ini settings (fixes cURL error 60)
$PhpDir = "C:\DDS\Services\php"
$PhpIniPath = "$PhpDir\php.ini"
$PhpSslDir = "$PhpDir\extras\ssl"
$CaBundleFile = "$PhpSslDir\cacert.pem"
$CaBundleIniValue = ($CaBundleFile -replace '\\', '/')
if (Test-Path $PhpDir) {
    New-Item -ItemType Directory -Force -Path $PhpSslDir | Out-Null
    $needsCa = -not ((Test-Path $CaBundleFile) -and ((Get-Item $CaBundleFile -ErrorAction SilentlyContinue).Length -gt 51200))
    if ($needsCa) {
        try {
            $tmpCa = Join-Path $env:TEMP "dds_cacert.pem"
            Invoke-WebRequest -Uri "https://curl.se/ca/cacert.pem" -OutFile $tmpCa -UserAgent "Mozilla/5.0" -UseBasicParsing -TimeoutSec 20
            if ((Test-Path $tmpCa) -and ((Get-Item $tmpCa).Length -gt 51200)) {
                Move-Item -Path $tmpCa -Destination $CaBundleFile -Force
            }
            Remove-Item -Path $tmpCa -Force -ErrorAction SilentlyContinue
        } catch {}
        if (-not (Test-Path $CaBundleFile)) {
            $pmaCa = "C:\DDS\Services\web\phpmyadmin\vendor\composer\ca-bundle\res\cacert.pem"
            if (Test-Path $pmaCa) { Copy-Item -Path $pmaCa -Destination $CaBundleFile -Force }
        }
    }
    if ((Test-Path $CaBundleFile) -and (Test-Path $PhpIniPath)) {
        $iniContent = Get-Content $PhpIniPath -Raw -ErrorAction SilentlyContinue
        if ($null -ne $iniContent) {
            $changed = $false
            if ($iniContent -notmatch '(?m)^\s*curl\.cainfo\s*=\s*["'']?[^;\r\n]+') {
                if ($iniContent -match '(?m)^;\s*curl\.cainfo\s*=.*$') {
                    $iniContent = [regex]::Replace($iniContent, '(?m)^;\s*curl\.cainfo\s*=.*$', "curl.cainfo = `"$CaBundleIniValue`"")
                } else {
                    $iniContent = $iniContent.TrimEnd() + "`r`ncurl.cainfo = `"$CaBundleIniValue`"`r`n"
                }
                $changed = $true
            }
            if ($iniContent -notmatch '(?m)^\s*openssl\.cafile\s*=\s*["'']?[^;\r\n]+') {
                if ($iniContent -match '(?m)^;\s*openssl\.cafile\s*=.*$') {
                    $iniContent = [regex]::Replace($iniContent, '(?m)^;\s*openssl\.cafile\s*=.*$', "openssl.cafile = `"$CaBundleIniValue`"")
                } else {
                    $iniContent = $iniContent.TrimEnd() + "`r`nopenssl.cafile = `"$CaBundleIniValue`"`r`n"
                }
                $changed = $true
            }
            if ($changed) {
                [System.IO.File]::WriteAllText($PhpIniPath, $iniContent)
            }
        }
    }
}

# Update npm dependencies
Push-Location "$ScriptDir\dds-ui"
if (Test-Path 'C:\Program Files\nodejs\npm.cmd') {
    & 'C:\Program Files\nodejs\npm.cmd' install --no-audit --no-fund
} elseif (Get-Command npm -ErrorAction SilentlyContinue) {
    & npm install --no-audit --no-fund
}
Pop-Location

# Regenerate vhost config
& node "$ScriptDir\dds-ui\index.js" vhosts 2>$null

Write-Host "DDS is up to date!" -ForegroundColor Green
