import { existsSync, readFileSync, writeFileSync, unlinkSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { basename } from 'node:path';
if (
  process.arch !== 'x64' ||
  !['linux', 'win32'].includes(process.platform) ||
  (process.platform === 'linux' && !process.report.getReport().header.glibcVersionRuntime)
) {
  throw Error(
    'Run npm ci with internet on this platform. Offline support covers x64 Windows and glibc Linux.',
  );
}
if (!process.env.npm_execpath) throw Error('Run npm run install:offline.');
const temporary = 'npm-shrinkwrap.json';
const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
for (const entry of Object.values(lock.packages)) {
  if (!entry.resolved) continue;
  const local = 'vendor/' + basename(entry.resolved);
  if (existsSync(local)) entry.resolved = 'file:' + local;
  else if (!entry.optional) throw Error('Missing package ' + local);
}
// npm validates each tarball against the unchanged integrity digest in the lock.
writeFileSync(temporary, JSON.stringify(lock), { flag: 'wx' });
try {
  const result = spawnSync(
    process.execPath,
    [process.env.npm_execpath, 'ci', '--offline', '--no-fund', '--no-audit'],
    { stdio: 'inherit' },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  unlinkSync(temporary);
}
