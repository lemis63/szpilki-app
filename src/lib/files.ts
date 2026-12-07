/**
 * Zapis i odczyt plików JSON użytkownika (kopia zapasowa, paczka nazw) — bez serwera.
 * Na telefonie (iOS Safari, później WKWebView w Capacitorze) najpewniejszy jest arkusz udostępniania
 * („Zachowaj w Plikach”, AirDrop, Messenger); na komputerze — zwykłe pobranie pliku.
 */

export type SaveMethod = 'share' | 'download';

function isTouchDevice(): boolean {
  return typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
}

/**
 * Zapisuje obiekt jako plik JSON. Zwraca użytą metodę albo null, gdy użytkownik zamknął arkusz udostępniania.
 * `preferShare` — udostępnianie jest celem samym w sobie (paczka nazw), więc próbujemy go także na komputerze.
 */
export async function saveJsonFile(
  filename: string,
  data: unknown,
  opts: { preferShare?: boolean } = {},
): Promise<SaveMethod | null> {
  const json = JSON.stringify(data, null, 2);
  const file = new File([json], filename, { type: 'application/json' });

  if ((opts.preferShare || isTouchDevice()) && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: filename });
      return 'share';
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return null;
      // inny błąd udostępniania — spadamy na pobranie
    }
  }

  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return 'download';
}

/** Odczyt pliku wybranego w <input type="file">. Rzuca, gdy to nie jest JSON. */
export async function readJsonFile(file: File): Promise<unknown> {
  return JSON.parse(await file.text()) as unknown;
}

/** Data do nazwy pliku: 2026-12-07. */
export function fileDate(now: number): string {
  return new Date(now).toISOString().slice(0, 10);
}
