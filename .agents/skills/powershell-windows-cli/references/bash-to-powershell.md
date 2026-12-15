# Bash to PowerShell / CMD Rosetta Stone

| Bash | PowerShell | CMD |
|------|-----------|-----|
| `ls -la` | `Get-ChildItem` | `DIR /Q` |
| `mkdir -p dir/sub` | `New-Item -ItemType Directory -Path dir\sub -Force` | `mkdir dir\sub` |
| `rm -rf dir` | `Remove-Item -Recurse -Force dir -WhatIf` | `rmdir /S /Q dir` |
| `cat file.txt` | `Get-Content file.txt` | `type file.txt` |
| `grep 'err' file.log` | `Select-String -Path file.log -Pattern 'err'` | `findstr "err" file.log` |
| `ps aux` | `Get-Process` | `tasklist` |
| `echo $PATH` | `$env:PATH` | `echo %PATH%` |
