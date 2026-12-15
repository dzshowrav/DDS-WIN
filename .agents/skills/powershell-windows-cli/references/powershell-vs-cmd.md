# PowerShell vs CMD Reference

## Mental model

| Dimension | PowerShell | CMD / Batch |
|-----------|-----------|-------------|
| Unit of data | .NET objects | Text strings |
| Pipeline | Passes objects | Passes text lines |
| Commands | Cmdlets + functions + aliases | Internal commands + external executables |
| Extensibility | Modules, .NET, COM, REST | Limited; call external tools |
| Script extension | `.ps1` | `.bat` or `.cmd` |
| Default shell | `powershell.exe` (5.1) / `pwsh.exe` (7+) | `cmd.exe` |

## Common command translations

| Task | PowerShell | CMD |
|------|-----------|-----|
| List directory | `Get-ChildItem` | `DIR` or `dir` |
| Change directory | `Set-Location C:\temp` | `cd C:\temp` |
| Print working directory | `(Get-Location).Path` | `cd` |
| Copy file | `Copy-Item src.txt dst.txt` | `copy src.txt dst.txt` |
| Delete file | `Remove-Item file.txt` | `del file.txt` |
| List running processes | `Get-Process` | `tasklist` |
| Kill process | `Stop-Process -Name notepad` | `taskkill /IM notepad.exe /F` |
| Service status | `Get-Service -Name Spooler` | `sc query Spooler` |
| Environment variable | `$env:PATH` | `echo %PATH%` |
| Test network | `Test-Connection 8.8.8.8` | `ping 8.8.8.8` |
