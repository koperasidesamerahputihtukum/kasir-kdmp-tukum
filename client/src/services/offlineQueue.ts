// Pondasi IndexedDB untuk antrean transaksi offline sementara (digunakan penuh pada Tahap 5).
// Transaksi hanya dianggap selesai setelah tersimpan di SQLite server lokal.

const DB_NAME = 'kdmp_tukum_mart_offline';
const DB_VERSION = 1;
const STORE_NAME = 'pending_transactions';

export interface OfflineTransactionRecord {
  clientTxId: string;
  createdAt: string;
  payload: unknown;
  status: 'PENDING' | 'SYNC_FAILED';
  lastError?: string;
}

function openOfflineDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB tidak tersedia pada browser ini.'));
      return;
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'clientTxId' });
        store.createIndex('createdAt', 'createdAt', { unique: false });
        store.createIndex('status', 'status', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Gagal membuka IndexedDB.'));
  });
}

export async function getPendingTransactionsCount(): Promise<number> {
  try {
    const db = await openOfflineDb();
    return await new Promise<number>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const countReq = store.count();
      countReq.onsuccess = () => resolve(countReq.result);
      countReq.onerror = () => reject(countReq.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return 0;
  }
}

export async function listPendingTransactions(): Promise<OfflineTransactionRecord[]> {
  try {
    const db = await openOfflineDb();
    return await new Promise<OfflineTransactionRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as OfflineTransactionRecord[]) || []);
      req.onerror = () => reject(req.error);
      tx.oncomplete = () => db.close();
    });
  } catch {
    return [];
  }
}

export async function enqueueOfflineTransaction(
  clientTxId: string,
  payload: unknown
): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const record: OfflineTransactionRecord = {
      clientTxId,
      createdAt: new Date().toISOString(),
      payload,
      status: 'PENDING',
    };
    const req = store.put(record);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export async function removeOfflineTransaction(clientTxId: string): Promise<void> {
  const db = await openOfflineDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    const store = tx.objectStore(STORE_NAME);
    const req = store.delete(clientTxId);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}
