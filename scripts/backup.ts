import fs from 'node:fs';
import path from 'node:path';
import 'dotenv/config';
import { getDataFilePath, getStore, initDatabase } from '../server/config/db';

async function main() {
  await initDatabase();
  const backupDir = path.resolve(process.cwd(), 'backups');
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const target = path.join(backupDir, `taatghor-backup-${stamp}.json`);
  const dataPath = getDataFilePath();

  if (fs.existsSync(dataPath)) {
    fs.copyFileSync(dataPath, target);
  } else {
    fs.writeFileSync(target, JSON.stringify(getStore(), null, 2), 'utf8');
  }
  console.log(`Backup written to ${target}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
