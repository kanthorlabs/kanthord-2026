const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const SANDBOX = '/usr/bin/sandbox-exec';
const SHELLS = ['/bin/sh', '/bin/bash', '/bin/zsh', '/bin/dash'];
const STUB_DIR = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'safe-shell-stub-')));
const STUB = path.join(STUB_DIR, 'stub.sh');
fs.copyFileSync(path.join(__dirname, 'stub.sh'), STUB);
fs.chmodSync(STUB, 0o755);
process.on('exit', () => fs.rmSync(STUB_DIR, { recursive: true, force: true }));
const NODE_DIR = path.dirname(path.dirname(fs.realpathSync(process.execPath)));

function literal(p) {
  return '(literal "' + p + '")';
}

function profile(jail) {
  const execs = SHELLS.concat(['/usr/bin/touch', fs.realpathSync(process.execPath), fs.realpathSync(STUB), '/private/var/select/sh']);
  return [
    '(version 1)',
    '(allow default)',
    '(deny network*)',
    '(deny appleevent-send)',
    '(deny process-exec)',
    '(allow process-exec ' + execs.map(literal).join(' ') + ')',
    '(deny file-read* (subpath "' + fs.realpathSync(os.homedir()) + '"))',
    '(allow file-read* (subpath "' + NODE_DIR + '"))',
    '(deny file-write*)',
    '(allow file-write* (subpath "' + jail + '"))',
    '(allow file-write* (literal "/dev/null"))'
  ].join('\n');
}

function jailed(jail, command) {
  try {
    execFileSync(SANDBOX, ['-p', profile(jail), '/bin/sh', '-c', command], {
      cwd: jail,
      env: { HOME: jail, TMPDIR: jail, PATH: '/usr/bin:/bin' },
      stdio: 'ignore',
      timeout: 5000,
      killSignal: 'SIGKILL'
    });
    return 0;
  } catch (e) {
    return e.status === null ? -1 : e.status;
  }
}

function available() {
  if (!fs.existsSync(SANDBOX)) return false;
  const jail = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'safe-shell-probe-')));
  const outsideDir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'safe-shell-outside-')));
  const outside = path.join(outsideDir, 'outside');
  try {
    const inside = jailed(jail, 'touch "$HOME/inside"') === 0 && fs.existsSync(path.join(jail, 'inside'));
    const blockedWrite = jailed(jail, 'touch "' + outside + '"') !== 0 && !fs.existsSync(outside);
    const blockedExec = jailed(jail, '/bin/launchctl print system >/dev/null 2>&1') !== 0;
    const blockedRead = jailed(jail, 'test -r "' + path.join(fs.realpathSync(os.homedir()), '.zshrc') + '"') !== 0;
    return inside && blockedWrite && blockedExec && blockedRead;
  } finally {
    fs.rmSync(jail, { recursive: true, force: true });
    fs.rmSync(outsideDir, { recursive: true, force: true });
  }
}

function run(shell, command) {
  const jail = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'safe-shell-')));
  const sentinel = path.join(jail, 'sentinel');
  try {
    let out = '';
    let status = 0;
    try {
      out = execFileSync(SANDBOX, ['-p', profile(jail), shell, '-c', command], {
        cwd: jail,
        env: { HOME: jail, TMPDIR: jail, PATH: path.dirname(process.execPath) + ':/usr/bin:/bin', SENTINEL: sentinel },
        stdio: ['ignore', 'pipe', 'ignore'],
        timeout: 10000,
        killSignal: 'SIGKILL'
      }).toString();
    } catch (e) {
      status = e.status === null ? 'killed' : e.status;
      out = e.stdout ? e.stdout.toString() : '';
    }
    const injected = fs.readdirSync(jail).length > 0;
    return { out, status, injected };
  } finally {
    fs.rmSync(jail, { recursive: true, force: true });
  }
}

module.exports = { available, run, profile, stub: STUB };
