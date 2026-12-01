import { describe, expect, it } from "vitest";
import {
  CredentialVault,
  CREDENTIAL_ENDPOINT,
  type CredentialStorage,
} from "../../lib/security/credentials";

class MemoryStorage implements CredentialStorage {
  readonly values = new Map<string, unknown>();

  get(key: string): Promise<unknown> {
    return Promise.resolve(this.values.get(key));
  }

  set(key: string, value: unknown): Promise<void> {
    this.values.set(key, structuredClone(value));
    return Promise.resolve();
  }

  remove(key: string): Promise<void> {
    this.values.delete(key);
    return Promise.resolve();
  }
}

const accessToken = "credential-fixture-value";
const passphrase = "a sufficiently long test passphrase";

function createVault() {
  const session = new MemoryStorage();
  const persistent = new MemoryStorage();
  return {
    session,
    persistent,
    vault: new CredentialVault({ session, persistent }),
  };
}

describe("credential vault", () => {
  it("keeps session credentials in session storage only", async () => {
    const { vault, session, persistent } = createVault();
    await vault.saveSession(accessToken);

    expect(await vault.getCredential()).toBe(accessToken);
    expect([...session.values.values()].join()).toContain(accessToken);
    expect(persistent.values.size).toBe(0);
  });

  it("isolates session credentials and vault records by provider", async () => {
    const session = new MemoryStorage();
    const persistent = new MemoryStorage();
    const openrouterVault = new CredentialVault({
      provider: "openrouter",
      session,
      persistent,
    });
    const geminiVault = new CredentialVault({
      provider: "gemini",
      session,
      persistent,
    });

    await openrouterVault.saveSession("openrouter-fixture-key");
    await geminiVault.saveSession("gemini-fixture-key");

    await expect(openrouterVault.getCredential()).resolves.toBe(
      "openrouter-fixture-key",
    );
    await expect(geminiVault.getCredential()).resolves.toBe(
      "gemini-fixture-key",
    );
    await openrouterVault.savePersistent("openrouter-vault-key", passphrase);
    await geminiVault.savePersistent("gemini-vault-key", passphrase);
    await expect(openrouterVault.hasPersistentVault()).resolves.toBe(true);
    await expect(geminiVault.hasPersistentVault()).resolves.toBe(true);
    await openrouterVault.delete();
    await expect(geminiVault.getCredential()).resolves.toBe("gemini-vault-key");
    await expect(geminiVault.hasPersistentVault()).resolves.toBe(true);
  });

  it("ignores invalid session values instead of treating arbitrary storage as a key", async () => {
    const { vault, session } = createVault();
    await session.set("moko.openrouter.session.v1", { key: accessToken });

    expect(await vault.getCredential()).toBeNull();
  });

  it("rejects malformed vault encodings before attempting decryption", async () => {
    const { vault, persistent } = createVault();
    await vault.savePersistent(accessToken, passphrase);
    await vault.lock();
    const [key, raw] = [...persistent.values.entries()][0] as [
      string,
      Record<string, unknown>,
    ];
    await persistent.set(key, { ...raw, salt: "***" });

    expect(await vault.hasPersistentVault()).toBe(false);
    await expect(vault.unlock(passphrase)).rejects.toMatchObject({
      name: "VaultUnlockError",
    });
  });

  it("persists only authenticated ciphertext and unlocks it", async () => {
    const { vault, persistent, session } = createVault();
    await vault.savePersistent(accessToken, passphrase);

    const record = [...persistent.values.values()][0] as Record<
      string,
      unknown
    >;
    expect(JSON.stringify(record)).not.toContain(accessToken);
    expect(record.endpoint).toBe(CREDENTIAL_ENDPOINT);
    expect(session.values.size).toBe(0);
    expect(await vault.getCredential()).toBe(accessToken);

    await vault.lock();
    expect(await vault.getCredential()).toBeNull();
    await vault.unlock(passphrase);
    expect(await vault.getCredential()).toBe(accessToken);
  });

  it("rejects wrong passphrases without exposing crypto details", async () => {
    const { vault } = createVault();
    await vault.savePersistent(accessToken, passphrase);
    await vault.lock();

    await expect(vault.unlock("incorrect passphrase")).rejects.toMatchObject({
      name: "VaultUnlockError",
      message: "Unable to unlock credential vault",
    });
  });

  it("rejects modified encrypted records", async () => {
    const { vault, persistent } = createVault();
    await vault.savePersistent(accessToken, passphrase);
    await vault.lock();
    const [key, raw] = [...persistent.values.entries()][0] as [
      string,
      Record<string, unknown>,
    ];
    const ciphertext = raw.ciphertext as string;
    await persistent.set(key, {
      ...raw,
      ciphertext: `${ciphertext.slice(0, -2)}AA`,
    });

    await expect(vault.unlock(passphrase)).rejects.toMatchObject({
      name: "VaultUnlockError",
    });
  });

  it("replaces credentials and deletes every stored form", async () => {
    const { vault, persistent, session } = createVault();
    await vault.savePersistent(accessToken, passphrase);
    await vault.saveSession("replacement-key");
    expect(persistent.values.size).toBe(0);
    expect(await vault.getCredential()).toBe("replacement-key");

    await vault.delete();
    expect(session.values.size).toBe(0);
    expect(persistent.values.size).toBe(0);
    expect(await vault.getCredential()).toBeNull();
  });

  it("does not accept empty credentials or passphrases", async () => {
    const { vault } = createVault();
    await expect(vault.saveSession(" ")).rejects.toThrow("API key is required");
    await expect(vault.savePersistent(accessToken, " ")).rejects.toThrow(
      "Passphrase is required",
    );
  });
});
