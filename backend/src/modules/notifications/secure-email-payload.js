const crypto = require('node:crypto');

function encryptionKey() {
  const secret = process.env.PASSWORD_PEPPER || process.env.JWT_SECRET || '';
  if (!secret) {
    throw new Error('EMAIL_OUTBOX_ENCRYPTION_KEY_UNAVAILABLE');
  }
  return crypto.createHash('sha256').update(`${secret}:notification-outbox:v1`).digest();
}

function encryptEmailPayload(payload) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(payload), 'utf8'),
    cipher.final(),
  ]);

  return {
    encrypted: true,
    version: 1,
    iv: iv.toString('base64url'),
    tag: cipher.getAuthTag().toString('base64url'),
    data: ciphertext.toString('base64url'),
  };
}

function decryptEmailPayload(payload) {
  if (!payload || payload.encrypted !== true || payload.version !== 1) {
    throw new Error('INVALID_ENCRYPTED_EMAIL_PAYLOAD');
  }
  const decipher = crypto.createDecipheriv(
    'aes-256-gcm',
    encryptionKey(),
    Buffer.from(payload.iv, 'base64url')
  );
  decipher.setAuthTag(Buffer.from(payload.tag, 'base64url'));
  const plaintext = Buffer.concat([
    decipher.update(Buffer.from(payload.data, 'base64url')),
    decipher.final(),
  ]).toString('utf8');
  return JSON.parse(plaintext);
}

module.exports = { encryptEmailPayload, decryptEmailPayload };
