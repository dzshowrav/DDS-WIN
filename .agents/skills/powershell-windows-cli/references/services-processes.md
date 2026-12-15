# Services, Processes, and Scheduled Tasks Reference

## Services (PowerShell / CMD)
- `Get-Service` / `sc query`
- `Start-Service` / `Stop-Service` / `Restart-Service`

## Processes (PowerShell / CMD)
```powershell
Get-Process -Name httpd -ErrorAction SilentlyContinue
Start-Process -FilePath 'httpd.exe' -ArgumentList '-k', 'start' -WindowStyle Hidden
Stop-Process -Name httpd -Force
```
```batch
tasklist /FI "IMAGENAME eq httpd.exe"
taskkill /IM httpd.exe /F
```

## Elevation notes
- Starting, stopping, or configuring Windows services usually requires elevation.
- `Set-Service` and `Register-ScheduledTask` usually need administrator rights.
