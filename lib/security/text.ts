const unsafeControlCharacters =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/gu;

export function normalizeUntrustedText(
  value: string,
  maxLength = 8_000,
): string {
  return value
    .normalize("NFC")
    .replace(unsafeControlCharacters, "")
    .slice(0, maxLength);
}

export function safeCopyText(value: string): string {
  return normalizeUntrustedText(value, 24_000);
}
