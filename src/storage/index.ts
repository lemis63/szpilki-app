/** Wejście do warstwy zapisu dla UI: repozytorium + prośba o trwały zapis. */
import { createDexieRepository } from './dexieRepository';
import type { ProgressRepository } from './ProgressRepository';

export type { ProgressRepository } from './ProgressRepository';

/** Repozytorium aplikacji (IndexedDB). Baza otwiera się leniwie przy pierwszej operacji. */
export const progressRepo: ProgressRepository = createDexieRepository();

export { requestPersistentStorage } from './persist';
