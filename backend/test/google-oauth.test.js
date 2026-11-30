process.env.NODE_ENV = 'test';

const { describe, it, before, afterEach } = require('node:test');
const assert = require('node:assert/strict');
const { initDatabase, runMigrations } = require('../src/shared/config/database');
const authService = require('../src/modules/auth/auth-service');

describe('Google OAuth (Sign In With Google — ID Token)', () => {
  const originalClientId = process.env.GOOGLE_CLIENT_ID;

  before(async () => {
    await initDatabase();
    await runMigrations();
  });

  afterEach(() => {
    if (originalClientId === undefined) delete process.env.GOOGLE_CLIENT_ID;
    else process.env.GOOGLE_CLIENT_ID = originalClientId;
  });

  it('rechaza con GOOGLE_OAUTH_NOT_CONFIGURED si falta GOOGLE_CLIENT_ID', async () => {
    delete process.env.GOOGLE_CLIENT_ID;
    await assert.rejects(
      () => authService.loginWithGoogle({ credential: 'fake.google.jwt.token.1234567890' }),
      /GOOGLE_OAUTH_NOT_CONFIGURED/
    );
  });

  it('rechaza tokens con aud distinto o email no verificado', async () => {
    process.env.GOOGLE_CLIENT_ID = 'synodos-client.apps.googleusercontent.com';

    const wrongAudFetch = async () => ({
      ok: true,
      json: async () => ({
        aud: 'otra-app.apps.googleusercontent.com',
        iss: 'https://accounts.google.com',
        email: 'usuario@gmail.com',
        email_verified: 'true',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      }),
    });

    await assert.rejects(
      () => authService.loginWithGoogle({ credential: 'fake.google.jwt.token.1234567890', fetchImpl: wrongAudFetch }),
      /INVALID_GOOGLE_TOKEN/
    );
  });

  it('crea cuenta nueva como client y reutiliza cuenta existente respetando su rol', async () => {
    process.env.GOOGLE_CLIENT_ID = 'synodos-client.apps.googleusercontent.com';
    const email = `google_user_${Date.now()}@gmail.com`;

    const validFetch = async () => ({
      ok: true,
      json: async () => ({
        sub: 'google-sub-123',
        aud: 'synodos-client.apps.googleusercontent.com',
        iss: 'https://accounts.google.com',
        email,
        email_verified: 'true',
        name: 'María Google',
        picture: 'https://lh3.googleusercontent.com/a/demo',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      }),
    });

    const first = await authService.loginWithGoogle({
      credential: 'valid.google.jwt.token.first.1234567890',
      fetchImpl: validFetch,
    });
    assert.equal(first.is_new_user, true);
    assert.equal(first.user.role, 'client');
    assert.equal(first.user.picture, 'https://lh3.googleusercontent.com/a/demo');
    assert.ok(first.token);

    // Anti-replay: reutilizar exactamente el mismo ID Token debe ser rechazado
    await assert.rejects(
      () => authService.loginWithGoogle({
        credential: 'valid.google.jwt.token.first.1234567890',
        fetchImpl: validFetch,
      }),
      /INVALID_GOOGLE_TOKEN/
    );

    // Un nuevo ID Token del mismo usuario inicia sesión reutilizando su cuenta y conserva su avatar guardado
    const second = await authService.loginWithGoogle({
      credential: 'valid.google.jwt.token.second.1234567890',
      fetchImpl: validFetch,
    });
    assert.equal(second.is_new_user, false);
    assert.equal(second.user.id, first.user.id);
    assert.equal(second.user.picture, 'https://lh3.googleusercontent.com/a/demo');
  });

  it('verifica firma criptográfica RS256 local usando Google JWKS sin llamar a tokeninfo', async () => {
    const crypto = require('node:crypto');
    process.env.GOOGLE_CLIENT_ID = 'synodos-jwks.apps.googleusercontent.com';

    const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
    const publicJwk = { ...publicKey.export({ format: 'jwk' }), kid: 'kid_test_rs256', alg: 'RS256', use: 'sig' };

    const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'kid_test_rs256' })).toString('base64url');
    const payload = Buffer.from(JSON.stringify({
      sub: 'sub_jwks_1',
      aud: 'synodos-jwks.apps.googleusercontent.com',
      iss: 'https://accounts.google.com',
      email: `jwks_${Date.now()}@gmail.com`,
      email_verified: true,
      name: 'Ana JWKS',
      picture: 'https://lh3.googleusercontent.com/a/ana',
      exp: Math.floor(Date.now() / 1000) + 3600,
    })).toString('base64url');
    const sig = crypto.sign('RSA-SHA256', Buffer.from(`${header}.${payload}`), privateKey).toString('base64url');
    const signedJwt = `${header}.${payload}.${sig}`;

    let calledUrl = '';
    const jwksFetch = async (url) => {
      calledUrl = url;
      return { ok: true, json: async () => ({ keys: [publicJwk] }) };
    };

    authService._googleJwksCache = null;
    const res = await authService.loginWithGoogle({ credential: signedJwt, fetchImpl: jwksFetch });
    assert.equal(calledUrl, 'https://www.googleapis.com/oauth2/v3/certs');
    assert.equal(res.user.name, 'Ana JWKS');
    assert.equal(res.user.picture, 'https://lh3.googleusercontent.com/a/ana');
    assert.equal(res.user.auth_provider, 'google');
    assert.equal(res.user.has_local_password, false);
    assert.equal(res.user.google_linked, true);
  });

  it('permite eliminar cuenta Google con re-autenticación de Google (Ley 8968) sin exigir contraseña local', async () => {
    process.env.GOOGLE_CLIENT_ID = 'synodos-del.apps.googleusercontent.com';
    const email = `google_del_${Date.now()}@gmail.com`;
    const makeFetch = (sub, targetEmail) => async () => ({
      ok: true,
      json: async () => ({
        aud: 'synodos-del.apps.googleusercontent.com',
        iss: 'https://accounts.google.com',
        email: targetEmail,
        email_verified: 'true',
        name: 'Carlos Google',
        sub,
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      }),
    });

    const created = await authService.loginWithGoogle({
      credential: 'valid.google.jwt.token.create.del.123456',
      fetchImpl: makeFetch('sub_del_1', email),
    });
    assert.equal(created.user.has_local_password, false);

    // Sin google_credential ni contraseña válida -> exige re-autenticación con Google
    await assert.rejects(
      () => authService.deleteAccount(created.user.id, { password: 'clave_inventada' }),
      /GOOGLE_REAUTH_REQUIRED/
    );

    // Con google_credential de otra cuenta -> bloqueado
    await assert.rejects(
      () => authService.deleteAccount(created.user.id, {
        googleCredential: 'valid.google.jwt.token.other.user.123456',
        fetchImpl: makeFetch('sub_other_999', 'otro@gmail.com'),
      }),
      /GOOGLE_ACCOUNT_MISMATCH/
    );

    // Con google_credential fresco de la misma cuenta -> elimina/anonimiza correctamente
    const deleted = await authService.deleteAccount(created.user.id, {
      googleCredential: 'valid.google.jwt.token.confirm.del.123456',
      reason: 'Baja voluntaria Ley 8968',
      fetchImpl: makeFetch('sub_del_1', email),
    });
    assert.equal(deleted.status, 'completed');
    assert.ok(deleted.request_id);
  });

  it('set-password: cuenta Google agrega clave sin clave previa; luego exige currentPassword y rechaza claves débiles', async () => {
    process.env.GOOGLE_CLIENT_ID = 'synodos-setpw.apps.googleusercontent.com';
    const email = `google_setpw_${Date.now()}@gmail.com`;
    const fetchOk = async () => ({
      ok: true,
      json: async () => ({
        aud: 'synodos-setpw.apps.googleusercontent.com',
        iss: 'https://accounts.google.com',
        email,
        email_verified: 'true',
        name: 'Luisa Google',
        sub: 'sub_setpw_1',
        exp: String(Math.floor(Date.now() / 1000) + 3600),
      }),
    });

    const created = await authService.loginWithGoogle({
      credential: 'valid.google.jwt.token.setpw.1234567890',
      fetchImpl: fetchOk,
    });
    assert.equal(created.user.has_local_password, false);

    // Clave débil -> rechazada
    await assert.rejects(
      () => authService.setOrChangePassword(created.user.id, { newPassword: '12345678' }),
      (err) => err.code === 'WEAK_PASSWORD'
    );

    // Primera clave sin currentPassword (cuenta solo Google)
    const first = await authService.setOrChangePassword(created.user.id, { newPassword: 'Synodos#Pet2026x' });
    assert.equal(first.updated, true);
    assert.equal(first.has_local_password, true);

    // Ahora ya tiene clave local: cambiar exige la actual
    await assert.rejects(
      () => authService.setOrChangePassword(created.user.id, { newPassword: 'OtraClave#Pet2027y', currentPassword: 'incorrecta' }),
      /INVALID_CURRENT_PASSWORD/
    );
    const changed = await authService.setOrChangePassword(created.user.id, {
      newPassword: 'OtraClave#Pet2027y',
      currentPassword: 'Synodos#Pet2026x',
    });
    assert.equal(changed.updated, true);

    // Login con correo y la nueva clave funciona
    const login = await authService.login(email, 'OtraClave#Pet2027y');
    assert.equal(login.user.id, created.user.id);
  });
});
