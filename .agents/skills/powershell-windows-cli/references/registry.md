# Windows Registry Reference

## Registry drives
- `HKEY_CURRENT_USER` -> `HKCU:\`
- `HKEY_LOCAL_MACHINE` -> `HKLM:\`

## Reading and Writing Values
```powershell
Get-ItemProperty -Path 'HKCU:\Environment' -Name Path
Set-ItemProperty -Path 'HKCU:\Environment' -Name 'Path' -Value $newPath
```

## Environment Variable Persistence
```powershell
[Environment]::SetEnvironmentVariable('PATH', $newPath, 'User')
```
