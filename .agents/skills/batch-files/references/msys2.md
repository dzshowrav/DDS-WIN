# MSYS2 / Git Bash Reference

MSYS2 / Git Bash provides a POSIX shell environment on Windows.

- Avoid hardcoding `/c/...` vs `C:/...` without converting paths cleanly when invoking native Windows executables (`httpd.exe`, `mysqld.exe`, `php.exe`, `node.exe`).
- In bash launchers (`dds`), resolve `SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"` and delegate to `node`.
