/** The only provider endpoint to which this credential can be applied. */
export const CREDENTIAL_ENDPOINT = "https://openrouter.ai/api/v1";
export const GEMINI_CREDENTIAL_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta";

const VAULT_VERSION = 1;
const PBKDF2_ITERATIONS = 310_000;
const MIN_PASSPHRASE_LENGTH = 8;
const MAX_SECRET_LENGTH = 16_384;
export type CredentialProvider = "openrouter" | "gemini";

const credentialScopes: Record<
  CredentialProvider,
  Readonly<{ endpoint: string; sessionKey: string; vaultKey: string }>
> = {
  openrouter: {
    endpoint: CREDENTIAL_ENDPOINT,
    sessionKey: "moko.openrouter.session.v1",
    vaultKey: "moko.openrouter.vault.v1",
  },
  gemini: {
    endpoint: GEMINI_CREDENTIAL_ENDPOINT,
    sessionKey: "moko.gemini.session.v1",
    vaultKey: "moko.gemini.vault.v1",
  },
};

export interface CredentialStorage {
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  remove(key: string): Promise<void>;
}

export type CredentialVaultDependencies = Readonly<{
  provider?: CredentialProvider;
  session: CredentialStorage;
  persistent: CredentialStorage;
  crypto?: Crypto;
}>;

type VaultRecord = Readonly<{
  version: 1;
  provider: CredentialProvider;
  endpoint: string;
  iterations: number;
  salt: string;
  iv: string;
  ciphertext: string;
}>;

export class VaultUnlockError extends Error {
  constructor() {
    super("Unable to unlock credential vault");
    this.name = "VaultUnlockError";
  }
}

/**
 * Stores a session credential in session storage, or a passphrase-encrypted
 * credential in local storage. Plaintext exists only in session storage or
 * this instance's volatile memory while a persistent vault is unlocked.
 */
export class CredentialVault {
  private readonly session: CredentialStorage;
  private readonly persistent: CredentialStorage;
  private readonly cryptoImpl: Crypto;
  private readonly provider: CredentialProvider;
  private readonly scope: (typeof credentialScopes)[CredentialProvider];
  private unlockedCredential: string | null = null;

  constructor(dependencies: CredentialVaultDependencies) {
    this.session = dependencies.session;
    this.persistent = dependencies.persistent;
    this.provider = dependencies.provider ?? "openrouter";
    this.scope = credentialScopes[this.provider];
    this.cryptoImpl = dependencies.crypto ?? globalThis.crypto;
    if (!this.cryptoImpl?.subtle) {
      throw new Error("WebCrypto is required for credential storage");
    }
  }

  async saveSession(apiKey: string): Promise<void> {
    const credential = validateCredential(apiKey);
    await this.persistent.remove(this.scope.vaultKey);
    await this.session.set(this.scope.sessionKey, credential);
    this.unlockedCredential = null;
  }

  async savePersistent(apiKey: string, passphrase: string): Promise<void> {
    const credential = validateCredential(apiKey);
    validatePassphrase(passphrase);
    const salt = this.cryptoImpl.getRandomValues(new Uint8Array(16));
    const iv = this.cryptoImpl.getRandomValues(new Uint8Array(12));
    const key = await deriveKey(this.cryptoImpl, passphrase, salt);
    const ciphertext = await this.cryptoImpl.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: asArrayBuffer(iv),
        additionalData: asArrayBuffer(this.additionalData()),
      },
      key,
      asArrayBuffer(new TextEncoder().encode(credential)),
    );

    const record: VaultRecord = {
      version: VAULT_VERSION,
      provider: this.provider,
      endpoint: this.scope.endpoint,
      iterations: PBKDF2_ITERATIONS,
      salt: encode(salt),
      iv: encode(iv),
      ciphertext: encode(new Uint8Array(ciphertext)),
    };
    await this.session.remove(this.scope.sessionKey);
    await this.persistent.set(this.scope.vaultKey, record);
    this.unlockedCredential = credential;
  }

  async unlock(passphrase: string): Promise<void> {
    try {
      validatePassphrase(passphrase);
      const record = parseRecord(
        await this.persistent.get(this.scope.vaultKey),
        this.provider,
        this.scope.endpoint,
      );
      const key = await deriveKey(
        this.cryptoImpl,
        passphrase,
        decode(record.salt),
        record.iterations,
      );
      const plaintext = await this.cryptoImpl.subtle.decrypt(
        {
          name: "AES-GCM",
          iv: asArrayBuffer(decode(record.iv)),
          additionalData: asArrayBuffer(this.additionalData()),
        },
        key,
        asArrayBuffer(decode(record.ciphertext)),
      );
      this.unlockedCredential = validateCredential(
        new TextDecoder("utf-8", { fatal: true }).decode(plaintext),
      );
    } catch {
      this.unlockedCredential = null;
      throw new VaultUnlockError();
    }
  }

  async getCredential(): Promise<string | null> {
    if (this.unlockedCredential !== null) return this.unlockedCredential;
    const value = await this.session.get(this.scope.sessionKey);
    try {
      return typeof value === "string" ? validateCredential(value) : null;
    } catch {
      return null;
    }
  }

  async hasPersistentVault(): Promise<boolean> {
    return isVaultRecord(
      await this.persistent.get(this.scope.vaultKey),
      this.provider,
      this.scope.endpoint,
    );
  }

  async lock(): Promise<void> {
    this.unlockedCredential = null;
    await this.session.remove(this.scope.sessionKey);
  }

  async delete(): Promise<void> {
    this.unlockedCredential = null;
    await Promise.all([
      this.session.remove(this.scope.sessionKey),
      this.persistent.remove(this.scope.vaultKey),
    ]);
  }

  private additionalData(): Uint8Array {
    return new TextEncoder().encode(
      `moko?|${this.provider}|${this.scope.endpoint}|v${VAULT_VERSION}`,
    );
  }
}

function validateCredential(value: string): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("API key is required");
  }
  if (value.length > MAX_SECRET_LENGTH) {
    throw new Error("API key is too long");
  }
  return value;
}

function validatePassphrase(value: string): void {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new Error("Passphrase is required");
  }
  if (value.length < MIN_PASSPHRASE_LENGTH) {
    throw new Error(
      `Passphrase must be at least ${MIN_PASSPHRASE_LENGTH} characters`,
    );
  }
  if (value.length > MAX_SECRET_LENGTH) {
    throw new Error("Passphrase is too long");
  }
}

async function deriveKey(
  cryptoImpl: Crypto,
  passphrase: string,
  salt: Uint8Array,
  iterations = PBKDF2_ITERATIONS,
): Promise<CryptoKey> {
  const material = await cryptoImpl.subtle.importKey(
    "raw",
    asArrayBuffer(new TextEncoder().encode(passphrase)),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return cryptoImpl.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt: asArrayBuffer(salt), iterations },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function parseRecord(
  value: unknown,
  provider: CredentialProvider,
  endpoint: string,
): VaultRecord {
  if (!isVaultRecord(value, provider, endpoint))
    throw new Error("Invalid vault record");
  return value;
}

function isVaultRecord(
  value: unknown,
  provider: CredentialProvider,
  endpoint: string,
): value is VaultRecord {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Partial<VaultRecord>;
  return (
    record.version === VAULT_VERSION &&
    record.provider === provider &&
    record.endpoint === endpoint &&
    record.iterations === PBKDF2_ITERATIONS &&
    isCanonicalBase64(record.salt, 16, 16) &&
    isCanonicalBase64(record.iv, 12, 12) &&
    isCanonicalBase64(record.ciphertext, 17, MAX_SECRET_LENGTH)
  );
}

function isCanonicalBase64(
  value: unknown,
  minimumBytes: number,
  maximumBytes: number,
): value is string {
  if (
    typeof value !== "string" ||
    !/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(
      value,
    )
  ) {
    return false;
  }
  try {
    const bytes = decode(value);
    return (
      bytes.byteLength >= minimumBytes &&
      bytes.byteLength <= maximumBytes &&
      encode(bytes) === value
    );
  } catch {
    return false;
  }
}

function asArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function encode(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function decode(value: string): Uint8Array {
  const binary = atob(value);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}
