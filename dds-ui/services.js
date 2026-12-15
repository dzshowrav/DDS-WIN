import { execSync, execFileSync, spawn } from 'child_process';
import net from 'net';
import fs from 'fs';
import path from 'path';
import { isWindows, PATHS, PORTS, toApachePath, ensureDir } from './config.js';
import { getDefaultPort, updateApacheDefaultPort } from './vhost.js';
import { getHosts } from './hosts.js';

// Check if a TCP port is actively listening
export function isPortInUse(port, host = '127.0.0.1') {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(400);

    socket.on('connect', () => {
      socket.destroy();
      resolve(true);
    });

    socket.on('timeout', () => {
      socket.destroy();
      resolve(false);
    });

    socket.on('error', () => {
      socket.destroy();
      resolve(false);
    });

    socket.connect(port, host);
  });
}

// Get process list for image name
export function getProcessList(imageName) {
  try {
    if (isWindows) {
      const out = execSync(`tasklist /FI "IMAGENAME eq ${imageName}" /FO CSV /NH`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      const lines = out.trim().split('\n').filter(l => l.includes(imageName));
      return lines.map(line => {
        const parts = line.split(',').map(p => p.replace(/"/g, '').trim());
        return parts[1] || '';
      }).filter(Boolean);
    } else {
      const cmdName = imageName.replace(/\.exe$/, '');
      const out = execSync(`pgrep -f ${cmdName}`, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
      return out ? out.split('\n').map(s => s.trim()) : [];
    }
  } catch {
    return [];
  }
}

// Kill process by name
export function killProcessByName(imageName) {
  try {
    if (isWindows) {
      execSync(`taskkill /F /IM ${imageName}`, { stdio: 'ignore' });
    } else {
      const cmdName = imageName.replace(/\.exe$/, '');
      execSync(`pkill -9 ${cmdName} 2>/dev/null || true`, { stdio: 'ignore' });
    }
    return true;
  } catch {
    return false;
  }
}

// Check if a TCP port can be bound on Windows (catches EACCES excluded port ranges & EADDRINUSE)
export function canBindPort(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.unref();
    server.once('error', (err) => {
      resolve({ ok: false, code: err.code || 'ERR_BIND', message: err.message });
    });
    server.listen({ port, host: '::', ipv6Only: false }, () => {
      server.close(() => resolve({ ok: true }));
    });
  });
}

async function resolveBindableHttpPort(preferredPort) {
  const check = await canBindPort(preferredPort);
  if (check.ok) return { port: preferredPort, switchedFrom: null };

  // If the port is already occupied by a running httpd.exe, let caller handle it
  if (getApachePids().length > 0) return { port: preferredPort, switchedFrom: null };

  const usedPorts = new Set(getHosts().map(h => parseInt(h.port)));
  usedPorts.add(PORTS.apacheSsl);
  usedPorts.add(PORTS.mysql);
  usedPorts.add(PORTS.phpFcg);

  const candidates = [8000, 8180, 8888, 8280, 8800, 8090, 9080, 8081, 8082, 8181, 8880];
  for (const cand of candidates) {
    if (usedPorts.has(cand)) continue;
    const res = await canBindPort(cand);
    if (res.ok) {
      updateApacheDefaultPort(cand);
      return { port: cand, switchedFrom: preferredPort, reason: check.code };
    }
  }

  throw new Error(`Port ${preferredPort} is blocked (${check.code}) and no fallback HTTP port is available.`);
}

// ==========================================
// Apache HTTP Server + PHP Module Service
// ==========================================
export async function isApacheRunning() {
  const portUsed = await isPortInUse(getDefaultPort());
  if (portUsed) return true;
  const pids = getProcessList(isWindows ? 'httpd.exe' : 'httpd');
  return pids.length > 0;
}

export function getApachePids() {
  return getProcessList(isWindows ? 'httpd.exe' : 'httpd');
}

export async function isPhpRunning() {
  return await isApacheRunning();
}

export function getPhpPids() {
  return getApachePids();
}

function tailFile(filePath, maxLines = 10) {
  try {
    if (!fs.existsSync(filePath)) return '';
    const lines = fs.readFileSync(filePath, 'utf8').trim().split(/\r?\n/);
    return lines.slice(-maxLines).join('\n');
  } catch {
    return '';
  }
}

function spawnDetached(bin, args, stderrLogPath = null) {
  let spawnErr = null;
  let exitCode = null;
  let errFd = null;
  let stdio = 'ignore';

  if (stderrLogPath) {
    try {
      ensureDir(path.dirname(stderrLogPath));
      errFd = fs.openSync(stderrLogPath, 'w');
      stdio = ['ignore', 'ignore', errFd];
    } catch {
      stdio = 'ignore';
    }
  }

  const child = spawn(bin, args, {
    detached: true,
    stdio,
    windowsHide: true,
  });
  child.on('error', (err) => { spawnErr = err; });
  child.on('exit', (code) => { exitCode = code; });
  child.unref();

  if (errFd !== null) {
    try { fs.closeSync(errFd); } catch {}
  }

  return {
    getError: () => spawnErr,
    getExitCode: () => exitCode,
  };
}

function findLatestErrLog(dirPath) {
  try {
    if (!fs.existsSync(dirPath)) return '';
    const errFile = fs.readdirSync(dirPath).find((f) => f.endsWith('.err'));
    return errFile ? tailFile(path.join(dirPath, errFile), 10) : '';
  } catch {
    return '';
  }
}

function ensurePhpCaBundle() {
  try {
    const phpIni = PATHS.phpIni;
    if (!phpIni || !fs.existsSync(phpIni)) return;

    const phpDir = path.dirname(phpIni);
    const sslDir = path.join(phpDir, 'extras', 'ssl');
    const caFile = path.join(sslDir, 'cacert.pem');

    const hasValidCa = (filePath) => {
      try {
        return fs.existsSync(filePath) && fs.statSync(filePath).size > 51200;
      } catch {
        return false;
      }
    };

    if (!hasValidCa(caFile)) {
      const pmaCa = path.join(PATHS.phpmyadminDir, 'vendor', 'composer', 'ca-bundle', 'res', 'cacert.pem');
      if (hasValidCa(pmaCa)) {
        ensureDir(sslDir);
        fs.copyFileSync(pmaCa, caFile);
      }
    }

    if (!hasValidCa(caFile)) return;

    const caIniValue = toApachePath(caFile);
    let ini = fs.readFileSync(phpIni, 'utf8');
    let changed = false;

    const ensureSetting = (key) => {
      const escapedKey = key.replace('.', '\\.');
      const activeRegex = new RegExp(`^\\s*${escapedKey}\\s*=\\s*["']?[^;\\r\\n]+`, 'm');
      if (activeRegex.test(ini)) return;

      const commentedRegex = new RegExp(`^;\\s*${escapedKey}\\s*=.*$`, 'm');
      if (commentedRegex.test(ini)) {
        ini = ini.replace(commentedRegex, `${key} = "${caIniValue}"`);
      } else {
        ini = `${ini.trimEnd()}\r\n${key} = "${caIniValue}"\r\n`;
      }
      changed = true;
    };

    ensureSetting('curl.cainfo');
    ensureSetting('openssl.cafile');

    if (changed) {
      fs.writeFileSync(phpIni, ini, 'utf8');
    }
  } catch {}
}

export async function startApache(ssl = false) {
  if (await isApacheRunning()) return { ok: true, port: getDefaultPort(), switchedFrom: null };

  let tracker = null;
  let portResolution = { port: getDefaultPort(), switchedFrom: null };
  const startupLog = path.join(PATHS.logs, 'apache_startup.log');

  if (isWindows) {
    ensurePhpCaBundle();
    const apacheBin = PATHS.apacheBin;
    const apacheConf = PATHS.apacheConf;

    if (!fs.existsSync(apacheBin)) {
      throw new Error(`Apache binary not found at "${apacheBin}". Please run setup.bat to install.`);
    }

    portResolution = await resolveBindableHttpPort(getDefaultPort());

    // Test config syntax first
    try {
      execFileSync(apacheBin, ['-t', '-f', apacheConf], { stdio: 'pipe' });
    } catch (err) {
      const msg = (err.stderr || err.stdout || err.message || '').toString().trim();
      const status = err.status >>> 0;
      if (status === 0xC0E90002) {
        throw new Error(`Windows Smart App Control / Code Integrity blocked Apache or its DLL (0xC0E90002). Turn Smart App Control Off in Windows Security (and reboot if required), or use signed binaries.`);
      }
      if (err.code === 'EACCES' || err.code === 'EPERM' || /Application Control/i.test(msg)) {
        throw new Error(`Windows blocked Apache ("${apacheBin}"). Check Smart App Control / Application Control policy.`);
      }
      const vcHint = !msg ? ` Exit code 0x${status.toString(16).toUpperCase()} — check Visual C++ 2017-2026 (x64) Redistributable or blocked DLL.` : '';
      throw new Error(`Apache configuration error: ${msg}${vcHint}`);
    }

    tracker = spawnDetached(apacheBin, ['-f', apacheConf], startupLog);
  } else {
    try {
      execSync('apachectl start 2>/dev/null', { stdio: 'ignore' });
    } catch {
      throw new Error('Apache failed to start');
    }
  }

  // Poll until active
  for (let i = 0; i < 15; i++) {
    await new Promise(r => setTimeout(r, 400));
    if (tracker?.getError()) {
      const e = tracker.getError();
      throw new Error(`Failed to launch Apache (${e.code || 'spawn error'}): ${e.message}`);
    }
    if (await isApacheRunning()) return { ok: true, ...portResolution };
    if (tracker && tracker.getExitCode() !== null) break;
  }

  const startupTail = tailFile(startupLog, 8);
  const errLogTail = tailFile(path.join(PATHS.logs, 'apache_error.log'), 8);
  const combinedLog = startupTail || errLogTail;
  const detail = combinedLog ? `\n\nApache error:\n${combinedLog}` : '';
  throw new Error(`Apache failed to start on port ${portResolution.port}.${detail}`);
}

export async function stopApache() {
  if (isWindows) {
    killProcessByName('httpd.exe');
  } else {
    try { execSync('apachectl stop 2>/dev/null', { stdio: 'ignore' }); } catch {}
  }

  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 300));
    if (!(await isApacheRunning())) return true;
  }
  return true;
}

export async function restartApache() {
  await stopApache();
  await new Promise(r => setTimeout(r, 600));
  return await startApache();
}

export async function reloadApache() {
  return await restartApache();
}

// ==========================================
// MySQL / MariaDB Service
// ==========================================
export async function isMysqlRunning() {
  const portUsed = await isPortInUse(PORTS.mysql);
  if (portUsed) return true;
  const pids = getProcessList(isWindows ? 'mysqld.exe' : 'mariadbd');
  return pids.length > 0;
}

export function getMysqlPids() {
  const list = getProcessList(isWindows ? 'mysqld.exe' : 'mariadbd');
  if (list.length === 0 && isWindows) {
    return getProcessList('mariadbd.exe');
  }
  return list;
}

function ensureMariaDbInitialized(mysqlBin) {
  const dataDir = PATHS.mysqlDataDir;
  if (!dataDir || fs.existsSync(path.join(dataDir, 'mysql'))) return;

  ensureDir(dataDir);
  const binDir = path.dirname(mysqlBin);
  const initBin = ['mariadb-install-db.exe', 'mysql_install_db.exe']
    .map((name) => path.join(binDir, name))
    .find((p) => fs.existsSync(p));

  if (!initBin) return;

  try {
    execFileSync(initBin, [`--datadir=${dataDir}`], { stdio: 'pipe' });
  } catch (err) {
    const msg = (err.stderr || err.stdout || err.message || '').toString().trim();
    throw new Error(`MariaDB system tables initialization failed ("${initBin}"): ${msg || err.code}`);
  }
}

export async function startMysql() {
  if (await isMysqlRunning()) return true;

  let tracker = null;
  if (isWindows) {
    const mysqlBin = PATHS.mysqlBin;
    const mysqlIni = PATHS.mysqlIni;
    if (!fs.existsSync(mysqlBin)) {
      throw new Error(`MariaDB binary not found at "${mysqlBin}". Please run setup.bat to install.`);
    }
    ensureMariaDbInitialized(mysqlBin);
    const args = fs.existsSync(mysqlIni) ? [`--defaults-file=${mysqlIni}`] : [];
    tracker = spawnDetached(mysqlBin, args);
  } else {
    try {
      execSync(`mariadbd-safe --pid-file="${PATHS.mysqlPidFile}" &`, { stdio: 'ignore' });
    } catch {}
  }

  // Poll until active
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 500));
    if (tracker?.getError()) {
      const e = tracker.getError();
      throw new Error(`Failed to launch MariaDB (${e.code || 'spawn error'}): ${e.message}`);
    }
    if (await isMysqlRunning()) return true;
    if (tracker && tracker.getExitCode() !== null) break;
  }

  const errTail = findLatestErrLog(PATHS.mysqlDataDir);
  if (errTail) {
    throw new Error(`MariaDB failed to start:\n${errTail}`);
  }
  return false;
}

export async function stopMysql() {
  try {
    if (isWindows && fs.existsSync(PATHS.mysqlAdminBin)) {
      execSync(`"${PATHS.mysqlAdminBin}" -u root shutdown`, { stdio: 'ignore', timeout: 3000 });
    }
  } catch {}

  killProcessByName('mysqld.exe');
  killProcessByName('mariadbd.exe');
  killProcessByName('mariadb.exe');

  for (let i = 0; i < 8; i++) {
    await new Promise(r => setTimeout(r, 300));
    if (!(await isMysqlRunning())) return true;
  }
  return true;
}

// ==========================================
// Browser & System Helpers
// ==========================================
export function openUrl(url) {
  try {
    if (isWindows) {
      spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore' }).unref();
    } else {
      try {
        execSync(`termux-open-url "${url}"`, { stdio: 'ignore' });
      } catch {
        try {
          execSync(`xdg-open "${url}"`, { stdio: 'ignore' });
        } catch {
          execSync(`open "${url}"`, { stdio: 'ignore' });
        }
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function openFolder(dirPath) {
  try {
    if (isWindows) {
      spawn('explorer.exe', [dirPath], { detached: true, stdio: 'ignore' }).unref();
    } else {
      try {
        execSync(`xdg-open "${dirPath}"`, { stdio: 'ignore' });
      } catch {
        execSync(`open "${dirPath}"`, { stdio: 'ignore' });
      }
    }
    return true;
  } catch {
    return false;
  }
}
