export interface StorageBackup {
  version: string;
  exportedAt: string;
  data: Record<string, string>;
}

const STORAGE_PREFIX = 'omni_';

export function getStorageKeys(): string[] {
  if (typeof window === 'undefined') return [];
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(STORAGE_PREFIX)) {
      keys.push(key);
    }
  }
  return keys;
}

export function getAllStorageData(): Record<string, string> {
  const data: Record<string, string> = {};
  const keys = getStorageKeys();
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value) data[key] = value;
  }
  return data;
}

export function exportBackup(): StorageBackup {
  return {
    version: '1.0',
    exportedAt: new Date().toISOString(),
    data: getAllStorageData(),
  };
}

export function importBackup(backup: StorageBackup): { success: boolean; message: string } {
  if (!backup || !backup.data || typeof backup.data !== 'object') {
    return { success: false, message: 'Invalid backup format' };
  }
  try {
    const entries = Object.entries(backup.data);
    for (const [key, value] of entries) {
      if (key.startsWith(STORAGE_PREFIX)) {
        localStorage.setItem(key, value);
      }
    }
    return { success: true, message: `Restored ${entries.length} items` };
  } catch (e) {
    return { success: false, message: `Restore failed: ${e}` };
  }
}

export function clearAllStorage(): { success: boolean; message: string } {
  try {
    const keys = getStorageKeys();
    for (const key of keys) {
      localStorage.removeItem(key);
    }
    return { success: true, message: `Cleared ${keys.length} items` };
  } catch (e) {
    return { success: false, message: `Clear failed: ${e}` };
  }
}

export function getStorageSize(): { total: number; items: number } {
  const data = getAllStorageData();
  const total = Object.entries(data).reduce((sum, [, v]) => sum + v.length, 0);
  return { total, items: Object.keys(data).length };
}
