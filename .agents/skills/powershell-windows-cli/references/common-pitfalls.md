# Common Pitfalls and Fixes

## PowerShell

### 1. Execution policy blocks scripts
```powershell
Get-ExecutionPolicy -List
powershell -ExecutionPolicy Bypass -File C:\scripts\myscript.ps1
Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser
```

### 2. `$null` on the left side of comparisons
```powershell
if ($null -eq $myArray) { ... }
```

### 3. Avoid aliases in scripts
Prefer `Get-ChildItem`, `Where-Object`, `ForEach-Object` over `ls`, `?`, `%`.

### 4. `Write-Host` vs `Write-Output`
- `Write-Output` sends to the pipeline.
- `Write-Host` writes to the console only.

## CMD / Batch

### 1. Variables inside blocks
Enable delayed expansion:
```batch
setlocal enabledelayedexpansion
for /L %%i in (1,1,5) do (
    set "x=%%i"
    echo !x!
)
```

### 2. Trailing spaces in `set` assignments
Use `set "var=value"` syntax.

### 3. `if exist` with directories
```batch
if exist "C:\MyDir\" (
    echo directory exists
) else (
    echo directory does not exist
)
```

### 4. Exit codes
- PowerShell: `$LASTEXITCODE` for external programs; `$?` for cmdlet success.
- CMD: `%ERRORLEVEL%`.
