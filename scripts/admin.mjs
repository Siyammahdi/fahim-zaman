import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const { account, credentials, rand, databaseHost } = await import('../lib/storage.mjs');
// Writes to whichever database the env vars point to: Turso when
// TURSO_DATABASE_URL/TURSO_AUTH_TOKEN are set (e.g. in .env.local), the
// local file otherwise. The host is printed so a reset cannot silently
// land on the wrong database; the token is never printed.
console.log('Database: ' + databaseHost());
if ((await account()) && !process.argv.includes('--reset')) {
  console.log('Login already exists. To replace it and revoke sessions, run npm run admin -- --reset');
} else {
  const pass = rand().slice(0, 24);
  await credentials('fahim', pass, 1);
  console.log(
    'Open /admin. Login ID is fahim. Temporary password is ' +
      pass +
      '\nChange it at first sign-in. Keep this terminal private.',
  );
}
