import { EncryptedData } from '../types';

const ALGORITHM = 'AES-GCM';
const ITERATIONS = 100000;
const SALT_LENGTH = 16;
const IV_LENGTH = 12;
const KEY_LENGTH = 256;

export async function generateKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password);
  
  return await crypto.subtle.importKey(
    'raw',
    data,
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );
}

export async function encryptData(data: string, key: CryptoKey): Promise<string> {
  // TODO: Implement actual encryption
  return btoa(data);
}

export async function decryptData(encryptedData: string, key: CryptoKey): Promise<string> {
  // TODO: Implement actual decryption
  return atob(encryptedData);
} 