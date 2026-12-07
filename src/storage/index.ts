/** Wejście do warstwy zapisu dla UI: repozytoria (postęp, nazwy własne) + prośba o trwały zapis. */
import { openDexieStorage } from './dexieRepository';
import type { BackupRepository } from './BackupRepository';
import type { NamesRepository } from './NamesRepository';
import type { ProgressRepository } from './ProgressRepository';

export type { BackupRepository } from './BackupRepository';
export type { NamesRepository } from './NamesRepository';
export type { ProgressRepository } from './ProgressRepository';

/** Baza aplikacji (IndexedDB) — otwiera się leniwie przy pierwszej operacji. */
const storage = openDexieStorage();

export const progressRepo: ProgressRepository = storage.progress;
export const namesRepo: NamesRepository = storage.names;
export const backupRepo: BackupRepository = storage.backup;

export { requestPersistentStorage } from './persist';
