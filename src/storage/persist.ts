/**
 * Prosi przeglądarkę o trwały zapis (Safari bez instalacji PWA może usuwać dane po 7 dniach bez wizyty).
 * Osobny plik bez Dexie — wywoływany przy starcie aplikacji, nie powiększa bundla startowego.
 * Wynik informacyjny — brak zgody nie blokuje aplikacji; kopia zapasowa (eksport) dojdzie w M9.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
