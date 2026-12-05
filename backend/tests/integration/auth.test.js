import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { bearer, registerUser, TEST_PASSWORD } from '../helpers.js';

describe('authentication integration', () => {
  it('registers users, rejects duplicate emails, and validates input', async () => {
    const body = {
      name: 'Casey Customer',
      email: 'casey@example.com',
      password: TEST_PASSWORD,
      role: 'CUSTOMER'
    };

    const registered = await request(app)
      .post('/api/v1/auth/register')
      .send(body);

    expect(registered.status).toBe(201);
    expect(registered.body.data.user).toMatchObject({
      name: body.name,
      email: body.email,
      role: 'CUSTOMER'
    });
    expect(registered.body.data.accessToken).toEqual(expect.any(String));
    expect(registered.body.data.refreshToken).toEqual(expect.any(String));

    const duplicate = await request(app)
      .post('/api/v1/auth/register')
      .send(body);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.success).toBe(false);

    const invalid = await request(app)
      .post('/api/v1/auth/register')
      .send({ name: '', email: 'not-an-email', password: 'short' });
    expect(invalid.status).toBe(400);
    expect(invalid.body.message).toBe('Request validation failed');
    expect(invalid.body.errors).toEqual(expect.arrayContaining([
      expect.objectContaining({ path: 'name' }),
      expect.objectContaining({ path: 'email' }),
      expect.objectContaining({ path: 'password' })
    ]));
  });

  it('logs in and rejects an invalid password', async () => {
    await registerUser({ email: 'login@example.com' });

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: TEST_PASSWORD });
    expect(login.status).toBe(200);
    expect(login.body.data.user.email).toBe('login@example.com');

    const invalidPassword = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'login@example.com', password: 'WrongPassword!' });
    expect(invalidPassword.status).toBe(401);
    expect(invalidPassword.body.message).toBe('Invalid email or password');
  });

  it('protects customer routes and returns 401, 403, and 404 as appropriate', async () => {
    const unauthorized = await request(app).get('/api/v1/users/favorites');
    expect(unauthorized.status).toBe(401);

    const vendor = await registerUser({
      email: 'role-vendor@example.com',
      role: 'VENDOR'
    });
    const forbidden = await request(app)
      .get('/api/v1/users/favorites')
      .set(bearer(vendor.accessToken));
    expect(forbidden.status).toBe(403);

    const customer = await registerUser({ email: 'favorite-customer@example.com' });
    const missingVendor = await request(app)
      .post(`/api/v1/users/favorites/${'a'.repeat(24)}`)
      .set(bearer(customer.accessToken));
    expect(missingVendor.status).toBe(404);

    const favorites = await request(app)
      .get('/api/v1/users/favorites')
      .set(bearer(customer.accessToken));
    expect(favorites.status).toBe(200);
    expect(favorites.body.data).toEqual([]);
  });
});
