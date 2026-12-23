import nextEnv from '@next/env';
const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());
const { account, credentials, rand } = await import('../lib/storage.mjs');
if (account() && !process.argv.includes('--reset')) {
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
