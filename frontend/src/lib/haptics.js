/**
 * Getaran halus ala aplikasi native (berfungsi di Android Chrome/PWA;
 * diabaikan dengan aman di browser/iOS yang tidak mendukung).
 */
export function hapticTap() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(12);
    }
  } catch {
    // Abaikan jika diblokir browser
  }
}

export function hapticSuccess() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate([18, 40, 24]);
    }
  } catch {
    // Abaikan
  }
}
