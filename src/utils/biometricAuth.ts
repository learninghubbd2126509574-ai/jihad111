export interface BiometricBinding {
  role: 'user' | 'admin';
  credentialId: string;
  whatsapp?: string;
  userName: string;
  token: string;
  enabled: boolean;
  updatedAt: number;
}

const USER_BIO_STORAGE_KEY = 'unity_biometric_user_v1';
const ADMIN_BIO_STORAGE_KEY = 'unity_biometric_admin_v1';

function getStorageKey(role: 'user' | 'admin'): string {
  return role === 'admin' ? ADMIN_BIO_STORAGE_KEY : USER_BIO_STORAGE_KEY;
}

function bufferToBase64Url(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBuffer(base64Url: string): ArrayBuffer {
  const padded = base64Url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((base64Url.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function generateToken(): string {
  const arr = new Uint8Array(24);
  crypto.getRandomValues(arr);
  return bufferToBase64Url(arr.buffer);
}

export function getBiometricBinding(role: 'user' | 'admin'): BiometricBinding | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(getStorageKey(role));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as BiometricBinding;
    if (!parsed || !parsed.credentialId) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveBiometricBinding(role: 'user' | 'admin', binding: BiometricBinding): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(getStorageKey(role), JSON.stringify(binding));
  } catch {
    // Ignore storage quota errors
  }
}

export function setBiometricBindingEnabled(
  role: 'user' | 'admin',
  enabled: boolean
): BiometricBinding | null {
  const existing = getBiometricBinding(role);
  if (!existing) return null;
  const updated: BiometricBinding = {
    ...existing,
    enabled,
    updatedAt: Date.now(),
  };
  saveBiometricBinding(role, updated);
  return updated;
}

export function removeBiometricBinding(role: 'user' | 'admin'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(getStorageKey(role));
  } catch {}
}

export function isWebAuthnSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.PublicKeyCredential !== 'undefined' &&
    Boolean(window.navigator?.credentials)
  );
}

export async function checkPlatformAuthenticatorAvailable(): Promise<boolean> {
  if (!isWebAuthnSupported()) return false;
  try {
    if (typeof window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable === 'function') {
      return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
    }
    return true;
  } catch {
    return false;
  }
}

export type BiometricResult =
  | { ok: true; credentialId?: string; token?: string }
  | {
      ok: false;
      reason: 'unsupported' | 'cancelled' | 'iframe_restricted' | 'not_found' | 'error';
      message: string;
    };

export async function registerDeviceFingerprint(params: {
  role: 'user' | 'admin';
  identifier: string;
  displayName: string;
}): Promise<BiometricResult> {
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'এই ব্রাউজার বা ডিভাইসে ফিঙ্গারপ্রিন্ট বায়োমেট্রিক সাপোর্ট করে না।',
    };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);

    const userIdBytes = new TextEncoder().encode(`${params.role}:${params.identifier}`).slice(0, 64);

    const credential = (await navigator.credentials.create({
      publicKey: {
        challenge,
        rp: {
          name: 'Unity Earning',
        },
        user: {
          id: userIdBytes,
          name: params.identifier,
          displayName: params.displayName || params.identifier,
        },
        pubKeyCredParams: [
          { type: 'public-key', alg: -7 },
          { type: 'public-key', alg: -257 },
        ],
        authenticatorSelection: {
          authenticatorAttachment: 'platform',
          userVerification: 'required',
          residentKey: 'preferred',
        },
        timeout: 60000,
        attestation: 'none',
      },
    })) as PublicKeyCredential | null;

    if (!credential || !credential.rawId) {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ফিঙ্গারপ্রিন্ট সেটআপ সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।',
      };
    }

    return {
      ok: true,
      credentialId: bufferToBase64Url(credential.rawId),
      token: generateToken(),
    };
  } catch (err: any) {
    const name = err?.name || '';
    const msg = String(err?.message || '').toLowerCase();

    if (
      name === 'SecurityError' ||
      msg.includes('permissions policy') ||
      msg.includes('not enabled in this document') ||
      msg.includes('publickey-credentials-create')
    ) {
      return {
        ok: false,
        reason: 'iframe_restricted',
        message:
          'ব্রাউজারের প্রিভিউ ফ্রেমে ফিঙ্গারপ্রিন্ট পারমিশন ব্লক রয়েছে। সরাসরি ব্রাউজারে ওপেন করে অথবা ইনস্টল করা অ্যাপ থেকে ফিঙ্গারপ্রিন্ট সেটআপ করুন।',
      };
    }

    if (name === 'NotAllowedError' || name === 'AbortError') {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ফিঙ্গারপ্রিন্ট পারমিশন বাতিল করা হয়েছে বা ডিভাইসে বায়োমেট্রিক লক সেট করা নেই।',
      };
    }

    if (name === 'NotSupportedError') {
      return {
        ok: false,
        reason: 'unsupported',
        message: 'আপনার এই ডিভাইসে ফিঙ্গারপ্রিন্ট সেন্সর বা স্ক্রিন লক পাওয়া যায়নি।',
      };
    }

    return {
      ok: false,
      reason: 'error',
      message: 'ফিঙ্গারপ্রিন্ট সেটআপ করতে সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।',
    };
  }
}

export async function verifyDeviceFingerprint(binding: BiometricBinding): Promise<BiometricResult> {
  if (!isWebAuthnSupported()) {
    return {
      ok: false,
      reason: 'unsupported',
      message: 'এই ব্রাউজারে ফিঙ্গারপ্রিন্ট যাচাই সাপোর্ট করে না।',
    };
  }

  try {
    const challenge = new Uint8Array(32);
    crypto.getRandomValues(challenge);

    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        allowCredentials: [
          {
            id: base64UrlToBuffer(binding.credentialId),
            type: 'public-key',
            transports: ['internal'],
          },
        ],
        userVerification: 'required',
        timeout: 60000,
      },
    });

    if (!assertion) {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ফিঙ্গারপ্রিন্ট যাচাই সম্পন্ন হয়নি।',
      };
    }

    return { ok: true };
  } catch (err: any) {
    const name = err?.name || '';
    const msg = String(err?.message || '').toLowerCase();

    if (
      name === 'SecurityError' ||
      msg.includes('permissions policy') ||
      msg.includes('publickey-credentials-get')
    ) {
      return {
        ok: false,
        reason: 'iframe_restricted',
        message:
          'প্রিভিউ ফ্রেমে ফিঙ্গারপ্রিন্ট পারমিশন সীমাবদ্ধ। সরাসরি ব্রাউজার বা ইনস্টল করা অ্যাপ থেকে ফিঙ্গারপ্রিন্ট ব্যবহার করুন।',
      };
    }

    if (name === 'NotAllowedError' || name === 'AbortError') {
      return {
        ok: false,
        reason: 'cancelled',
        message: 'ফিঙ্গারপ্রিন্ট যাচাই বাতিল করা হয়েছে বা মেলেনি।',
      };
    }

    return {
      ok: false,
      reason: 'error',
      message: 'ফিঙ্গারপ্রিন্ট যাচাই করা যায়নি। পাসওয়ার্ড দিয়ে লগইন করুন।',
    };
  }
}
