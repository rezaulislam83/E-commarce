import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import bcrypt from 'bcryptjs';
import 'dotenv/config';
import { getStore, initDatabase, persistStore, recordActivity } from '../server/config/db';

async function main() {
  await initDatabase();
  const rl = readline.createInterface({ input, output });
  try {
    const username = (process.argv[2] || (await rl.question('Admin username: '))).trim().toLowerCase();
    const password = process.argv[3] || (await rl.question('Admin password (min 6 chars): '));

    if (!/^[a-z0-9._-]{3,32}$/.test(username) || password.length < 6) {
      console.error('Invalid username or password (min 6 chars).');
      process.exit(1);
    }

    const store = getStore();
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = store.admins.find((a) => a.username === username);
    const nowIso = new Date().toISOString();

    if (existing) {
      existing.passwordHash = passwordHash;
      existing.updatedAt = nowIso;
    } else {
      store.admins.push({
        id: `adm-${Date.now()}`,
        username,
        passwordHash,
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    persistStore();
    recordActivity('cli', 'CREATE_ADMIN', 'Admin', username, 'Created/updated admin via CLI');
    console.log(`Admin "${username}" saved successfully.`);
  } finally {
    rl.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
