# Networking Reference

## Connectivity & Port Checks
```powershell
Test-Connection -ComputerName 127.0.0.1 -Count 2
Test-NetConnection -ComputerName 127.0.0.1 -Port 8080
Get-NetTCPConnection -State Listen | Select-Object LocalAddress, LocalPort, OwningProcess
```
```batch
netstat -ano | findstr LISTENING
```

## Firewall
```powershell
New-NetFirewallRule -DisplayName 'Allow Port 8080' -Direction Inbound -Protocol TCP -LocalPort 8080 -Action Allow
```
