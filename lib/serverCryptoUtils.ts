import crypto from 'crypto';

const ALGORITHM = 'aes-256-gcm';
const KEY_LENGTH = 32; // 32 bytes = 256 bits
const IV_LENGTH = 12; // 12 bytes = 96 bits is recommended for GCM
const AUTH_TAG_LENGTH = 16; // 16 bytes = 128 bits

/**
 * Generates a new AES-256-GCM key.
 * @returns A Promise that resolves to the AES key as a base64 string.
 */
export async function generateAesKey(): Promise<string> {
  return new Promise((resolve, reject) => {
    crypto.randomBytes(KEY_LENGTH, (err, buffer) => {
      if (err) {
        console.error("Error generating AES key:", err);
        return reject(new Error('Could not generate AES key.'));
      }
      resolve(buffer.toString('base64'));
    });
  });
}

/**
 * Encrypts data using AES-256-GCM.
 * @param dataBuffer The data to encrypt (as a Buffer).
 * @param base64Key The AES key as a base64 string.
 * @returns A Promise that resolves to an object containing iv, authTag, and ciphertext, all as base64 strings.
 */
export async function encryptWithAesGcm(
  dataBuffer: Buffer,
  base64Key: string
): Promise<{ iv: string; authTag: string; ciphertext: string }> {
  return new Promise((resolve, reject) => {
    try {
      const key = Buffer.from(base64Key, 'base64');
      if (key.length !== KEY_LENGTH) {
        throw new Error(`Invalid key length. Expected ${KEY_LENGTH} bytes.`);
      }

      const iv = crypto.randomBytes(IV_LENGTH);
      const cipher = crypto.createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

      let ciphertext = cipher.update(dataBuffer);
      ciphertext = Buffer.concat([ciphertext, cipher.final()]);
      const authTag = cipher.getAuthTag();

      resolve({
        iv: iv.toString('base64'),
        authTag: authTag.toString('base64'),
        ciphertext: ciphertext.toString('base64'),
      });
    } catch (error) {
      console.error("Error during AES-GCM encryption:", error);
      reject(new Error('Encryption failed.'));
    }
  });
}

/**
 * Decrypts data using AES-256-GCM.
 * @param ciphertextBase64 The ciphertext as a base64 string.
 * @param base64Key The AES key as a base64 string.
 * @param ivBase64 The IV as a base64 string.
 * @param authTagBase64 The authTag as a base64 string.
 * @returns A Promise that resolves to the decrypted data as a Buffer.
 */
export async function decryptWithAesGcm(
  ciphertextBase64: string,
  base64Key: string,
  ivBase64: string,
  authTagBase64: string
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    try {
      const key = Buffer.from(base64Key, 'base64');
      const iv = Buffer.from(ivBase64, 'base64');
      const authTag = Buffer.from(authTagBase64, 'base64');
      const ciphertext = Buffer.from(ciphertextBase64, 'base64');

      if (key.length !== KEY_LENGTH) throw new Error('Invalid key length.');
      if (iv.length !== IV_LENGTH) throw new Error('Invalid IV length.');
      if (authTag.length !== AUTH_TAG_LENGTH) throw new Error('Invalid authTag length.');

      const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
      decipher.setAuthTag(authTag);

      let decrypted = decipher.update(ciphertext);
      decrypted = Buffer.concat([decrypted, decipher.final()]);

      resolve(decrypted);
    } catch (error) {
      console.error("Error during AES-GCM decryption:", error);
      reject(new Error('Decryption failed. Data may be tampered or key is incorrect.'));
    }
  });
}

/**
 * Combines encrypted parts into a single string for storage.
 * Format: iv_base64.authTag_base64.ciphertext_base64
 */
export function packEncryptedData(iv: string, authTag: string, ciphertext: string): string {
  return `${iv}.${authTag}.${ciphertext}`;
}

/**
 * Unpacks a combined encrypted data string into its parts.
 */
export function unpackEncryptedData(packedData: string): { iv: string; authTag: string; ciphertext: string } {
  const parts = packedData.split('.');
  if (parts.length !== 3) {
    throw new Error('Invalid packed encrypted data format.');
  }
  return { iv: parts[0], authTag: parts[1], ciphertext: parts[2] };
} 