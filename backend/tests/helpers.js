import bcrypt from 'bcryptjs';
import request from 'supertest';
import app from '../src/app.js';
import { User } from '../src/modules/auth/user.model.js';

export const TEST_PASSWORD = 'Password123!';

export function bearer(token) {
  return { Authorization: `Bearer ${token}` };
}

export async function registerUser({
  name = 'Integration User',
  email,
  role = 'CUSTOMER',
  password = TEST_PASSWORD
}) {
  const response = await request(app)
    .post('/api/v1/auth/register')
    .send({ name, email, password, role });

  if (response.status !== 201) {
    throw new Error(`Test user registration failed with status ${response.status}`);
  }

  return response.body.data;
}

export async function createAdminAndLogin(
  email = 'admin.integration@eventsaarthi.test'
) {
  await User.create({
    name: 'Integration Admin',
    email,
    passwordHash: await bcrypt.hash(TEST_PASSWORD, 4),
    role: 'ADMIN',
    isVerified: true
  });

  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password: TEST_PASSWORD });

  if (response.status !== 200) {
    throw new Error(`Test admin login failed with status ${response.status}`);
  }

  return response.body.data;
}

export function vendorProfileBody(overrides = {}) {
  return {
    businessName: 'Integration Events',
    professions: ['Photographer'],
    location: {
      city: 'Delhi',
      state: 'Delhi',
      address: 'Connaught Place',
      coordinates: {
        type: 'Point',
        coordinates: [77.209, 28.6139]
      }
    },
    documents: [{
      type: 'Business License',
      url: 'https://example.com/business-license.pdf'
    }],
    ...overrides
  };
}

export async function createVendorProfile(token, overrides = {}) {
  const response = await request(app)
    .post('/api/v1/vendors')
    .set(bearer(token))
    .send(vendorProfileBody(overrides));

  if (response.status !== 201) {
    throw new Error(`Test vendor creation failed with status ${response.status}`);
  }

  return response.body.data;
}
