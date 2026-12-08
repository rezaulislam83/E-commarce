import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';
import type { ActivityLog, StoreData } from '../../shared/types';
import { createInitialSeedData } from './seedData';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DATA_FILE = path.join(DATA_DIR, 'store.json');

let memoryStore: StoreData | null = null;
let mongoConnected = false;

/**
 * Connect to MongoDB when MONGO_URI is provided; otherwise use durable local JSON store.
 */
export async function initDatabase(): Promise<{ mode: 'mongodb' | 'file' }> {
  const uri = process.env.MONGO_URI?.trim();
  if (uri) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
      mongoConnected = true;
    } catch (err) {
      console.warn('[db] MongoDB connection unavailable, using local JSON store fallback:', (err as Error).message);
      mongoConnected = false;
    }
  }

  ensureLoaded();
  return { mode: mongoConnected ? 'mongodb' : 'file' };
}

export function isMongoConnected(): boolean {
  return mongoConnected;
}

function ensureLoaded(): StoreData {
  if (memoryStore) return memoryStore;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<StoreData>;
      const seed = createInitialSeedData();
      memoryStore = {
        ...seed,
        ...parsed,
        settings: { ...seed.settings, ...(parsed.settings ?? {}) },
      };
      return memoryStore;
    } catch {
      // Corrupted JSON falls back cleanly to seed
    }
  }
  memoryStore = createInitialSeedData();
  persistStore();
  return memoryStore;
}

export function getStore(): StoreData {
  return ensureLoaded();
}

export function persistStore(): void {
  if (!memoryStore) return;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(memoryStore, null, 2), 'utf8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function resetStoreToSeed(): StoreData {
  memoryStore = createInitialSeedData();
  persistStore();
  return memoryStore;
}

export function recordActivity(
  actor: string,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): ActivityLog {
  const store = getStore();
  const entry: ActivityLog = {
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    actor,
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  };
  store.activityLogs.unshift(entry);
  if (store.activityLogs.length > 500) {
    store.activityLogs.length = 500;
  }
  persistStore();
  return entry;
}

export function getDataFilePath(): string {
  return DATA_FILE;
}
