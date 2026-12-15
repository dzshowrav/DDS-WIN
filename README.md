<div align="center">

<img src="assets/logo.png" alt="DDS Logo" width="160" />

# DDS — Dev Server Stack

**A lightweight, visual CLI-driven local web development stack for Windows & Termux.**  
Apache 2.4 · MariaDB 10.11 · PHP 8.5 · phpMyAdmin 5.2.3 · Composer · Interactive Node.js TUI

[![License: GPL v3](https://img.shields.io/badge/License-GPLv3-blue.svg)](LICENSE)
[![Platform](https://img.shields.io/badge/Platform-Windows%2010%2F11%20%7C%20Termux-0078D6.svg)](https://github.com/dzshowrav/DDS-WIN)
[![Apache](https://img.shields.io/badge/Apache-2.4%20(Win64)-D22128.svg)](https://www.apachelounge.com/)
[![MariaDB](https://img.shields.io/badge/MariaDB-10.11%20LTS-003545.svg)](https://mariadb.org/)
[![PHP](https://img.shields.io/badge/PHP-8.5%20NTS-777BB4.svg)](https://windows.php.net/)
[![phpMyAdmin](https://img.shields.io/badge/phpMyAdmin-5.2.3-F89C0E.svg)](https://www.phpmyadmin.net/)

[Quick Install](#-installation) · [CLI Reference](#-cli-commands) · [Virtual Hosts](#-virtual-hosts) · [Database & phpMyAdmin](#%EF%B8%8F-database--phpmyadmin) · [Troubleshooting](#%EF%B8%8F-troubleshooting)

</div>

---

## Overview

**DDS** gives you a zero-bloat local WAMP/LAMP environment controlled through an animated interactive terminal menu or direct CLI subcommands. Run `setup.bat` (or the one-line PowerShell installer) once, and DDS provisions Apache, MariaDB, PHP, phpMyAdmin, Composer, and User `PATH` entries automatically under `C:\DDS`.

---

## ✨ Key Features

- **Interactive Visual CLI (`dds-ui`)** — Arrow-key terminal dashboard with live service health indicators (`Apache`, `MariaDB`, `PHP`).
- **Dynamic Stack Provisioning** — Automatically resolves and verifies the latest **Apache 2.4 (Win64)**, **PHP 8.5 NTS**, **MariaDB 10.11**, **phpMyAdmin 5.2.3**, **Composer**, and **MinGit** builds.
- **Smart Framework Docroot Detection** — Virtual hosts automatically resolve `public/`, `public_html/`, `web/`, `htdocs/`, or `www/` when an `index.php` / `index.html` entrypoint exists (Laravel, Symfony, etc.).
- **Pre-Configured PHP 8.5 Extensions** — Ready out of the box with `mysqli`, `pdo_mysql`, `pdo_sqlite`, `sqlite3`, `mbstring`, `curl`, `gd`, `zip`, `openssl`, `fileinfo`, and `Zend OPcache`.
- **Zero-Config phpMyAdmin** — Mounted at `/phpmyadmin/` with local passwordless `root` access for rapid development.
- **Built-in HTTPS / SSL** — Start on port `8443` alongside HTTP `:8080` via `dds start-ssl`.
- **Global CLI & Cross-Shell Support** — Works natively across **CMD**, **PowerShell**, **Windows Terminal**, and **Git Bash / Termux**.

---

## ⚡ Installation

### Option 1 — One-Line PowerShell Web Installer (Recommended)

Open **PowerShell** and run:

```powershell
irm https://raw.githubusercontent.com/dzshowrav/DDS-WIN/main/install.ps1 | iex
```

Downloads the repository to `C:\DDS\App`, runs full stack setup, registers `PATH`, and creates a **DDS Server Control** Desktop shortcut.

### Option 2 — Clone & Run 1-Click Batch Installer

```cmd
git clone https://github.com/dzshowrav/DDS-WIN.git dds
cd dds
setup.bat
```

*(You can also double-click `setup.bat` or `install.bat` directly from Windows Explorer.)*

### Windows Shortcuts Reference

| File | Usage | Purpose |
|---|---|---|
| `setup.bat` | Double-click / CLI | Full automated stack download, config sync, and `PATH` setup |
| `install.bat` / `install.cmd` | Double-click / CLI | Standalone web installer into `C:\DDS\App` |
| `dds.bat` / `dds.cmd` | Double-click / CLI | Launch the interactive DDS terminal dashboard |
| `update.bat` | Double-click / CLI | Pull latest updates, refresh `dds-ui` deps, and regenerate vhosts |
| `uninstall.bat` | Double-click / CLI | Stop services, clean User `PATH`, and remove `C:\DDS\Services` |

---

## 🖥️ Visual Terminal Dashboard

Run `dds` with no arguments to launch the interactive menu:

```text
██████╗ ██████╗ ███████╗
██╔══██╗██╔══██╗██╔════╝
██║  ██║██║  ██║███████╗
██║  ██║██║  ██║╚════██║
██████╔╝██████╔╝███████║
╚═════╝ ╚═════╝ ╚══════╝
═══════════════════════════════════════
   Windows · Apache · MariaDB · PHP 8.5
       ●  ACTIVE · Apache + MariaDB · ◜

  ❯ Start DDS
    Start SSL
    Stop DDS
    Restart DDS
    Status
    Host Manager
    Change Root
    phpMyAdmin
    Open in Explorer
    Update DDS
    Uninstall
    Exit
```

<details>
<summary>Preview Screenshots (Desktop & Mobile/Termux)</summary>

<p align="center">
  <img src="assets/screenshot.jpg" alt="DDS CLI Screenshot" width="600" />
</p>

</details>

---

## 📖 CLI Commands

Run direct subcommands from any terminal directory:

| Command | Alias | Description |
|---|---|---|
| `dds` | — | Open interactive visual menu |
| `dds start` | — | Start Apache (`:8080`), MariaDB (`:3306`), and PHP FastCGI |
| `dds start-ssl` | `dds ssl` | Start stack with HTTPS SSL enabled (`:8443`) |
| `dds stop` | — | Gracefully stop all running services |
| `dds restart` | — | Restart all running services |
| `dds status` | — | Display live service status, PIDs, and local URLs |
| `dds hosts` | `dds vhosts` | Open interactive Virtual Host Manager |
| `dds gen-vhosts` | `dds vhosts-gen` | Regenerate `httpd-vhosts.conf` from `hosts.json` |
| `dds root [path]` | — | Change the default document root directory |
| `dds pma` | `dds db` | Open phpMyAdmin in your default browser |
| `dds open` | `dds explore` / `folder` | Open the active document root in File Explorer |
| `dds update` | — | Pull updates and refresh configurations |
| `dds uninstall` | — | Cleanly remove DDS services, logs, and `PATH` entries |
| `dds help` | `dds -h` | Print CLI usage summary |

---

## 🌐 Virtual Hosts

DDS stores site definitions in `hosts.json` and automatically generates Apache virtual hosts (`*.localhost` + custom ports).

```cmd
dds hosts
```

- **Create Host** — Define site name (mapped to `<name>.localhost`), port (e.g., `8082`), and project path (e.g., `C:/DDS/Projects/myapp`).
- **Auto Public Root** — If your project contains `public/`, `public_html/`, `web/`, `htdocs/`, or `www/` with an `index.php` or `index.html`, DDS points Apache `DocumentRoot` there automatically.
- **Edit / Delete** — Update ports or paths anytime; Apache vhosts regenerate cleanly.

---

## 🗄️ Database & phpMyAdmin

| Setting | Value |
|---|---|
| **phpMyAdmin URL** | `http://localhost:8080/phpmyadmin/` |
| **Diagnostics (PHP Info)** | `http://localhost:8080/phpinfo/` |
| **Host & Port** | `127.0.0.1:3306` |
| **Username** | `root` |
| **Password** | *(empty — passwordless local access)* |

### Quick PHP `mysqli` Connection Check

```php
<?php
$conn = new mysqli('127.0.0.1', 'root', '', 'test_db');
if ($conn->connect_error) {
    die('Connection failed: ' . $conn->connect_error);
}
echo 'Connected to MariaDB successfully!';
```

---

## 📁 Project Structure

```text
DDS-WIN/
├── assets/             # Brand logo, desktop icon (.ico), and screenshots
├── dds-ui/             # Interactive Node.js CLI engine (ESM)
│   ├── index.js        # CLI entry point & command router
│   ├── menu.js         # Inquirer interactive menu
│   ├── logo.js         # ASCII banner & animated status badge
│   ├── commands.js     # Service, root, browser, and host actions
│   ├── services.js     # Apache/MariaDB process control & TCP probes
│   ├── hosts.js        # hosts.json CRUD helpers
│   ├── vhost.js        # Apache virtual host generator & public-dir resolver
│   └── config.js       # Cross-platform path & binary resolver
├── setup.bat / .ps1    # Full environment & runtime installer
├── install.bat / .ps1  # Standalone GitHub web installer
├── update.bat / .ps1   # Updater & vhost sync script
├── uninstall.bat / .ps1# Deep uninstaller
├── dds.bat / .cmd / .ps1 / dds  # Cross-shell launchers
├── httpd.conf          # Master Apache 2.4 template
├── config.inc.php      # Master phpMyAdmin 5.2.3 config
└── hosts.json          # Persistent virtual hosts config
```

---

## 🗑️ Uninstallation

Run `dds uninstall` in your terminal or double-click `uninstall.bat`:

- Stops all running Apache (`httpd.exe`), MariaDB (`mysqld.exe`), and PHP processes.
- Cleans DDS entries from your Windows User `PATH`.
- Removes `C:\DDS\Services`, `C:\DDS\Logs`, `C:\DDS\Certificates`, and `C:\DDS\tmp`.
- Prompts before touching your project files in `C:\DDS\Projects`.

---

## 🛠️ Troubleshooting

| Issue | Resolution |
|---|---|
| `dds` not recognized in terminal | Open a new terminal window so updated User `PATH` loads, or re-run `setup.bat`. |
| Port `8080` or `3306` already in use | Stop conflicting local services (IIS, XAMPP, WAMP) or assign a custom port via `dds hosts`. |
| PowerShell Execution Policy error | Run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` or launch via `dds.cmd` / `setup.bat`. |
| Windows Application Control blocks `.exe` | Smart App Control / WDAC may block unsigned binaries under `C:\DDS\Services`. Allowlist `C:\DDS\Services` in your Application Control policy or use signed binaries. |
| phpMyAdmin session error | Run `dds restart` to verify `C:\DDS\tmp` exists and is writable. |

---

## 📄 License

Licensed under the [GNU General Public License v3.0](LICENSE).
