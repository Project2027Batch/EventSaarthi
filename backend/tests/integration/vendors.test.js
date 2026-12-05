import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { Category } from '../../src/modules/catalog/category.model.js';
import { Service } from '../../src/modules/catalog/service.model.js';
import { Vendor } from '../../src/modules/vendors/vendor.model.js';
import {
  bearer,
  createAdminAndLogin,
  createVendorProfile,
  registerUser,
  vendorProfileBody
} from '../helpers.js';

describe('vendor integration', () => {
  it('creates a vendor profile, runs admin verification, and filters public search', async () => {
    const admin = await createAdminAndLogin();
    const vendorUser = await registerUser({
      email: 'photographer@example.com',
      role: 'VENDOR'
    });
    const profile = await createVendorProfile(vendorUser.accessToken, {
      businessName: 'Delhi Photo Studio',
      professions: ['Photographer']
    });
    expect(profile.verificationStatus).toBe('Draft');
    await Vendor.updateOne({ _id: profile._id }, { $set: { ratingAvg: 4.7 } });

    const submission = await request(app)
      .patch(`/api/v1/vendors/${profile._id}`)
      .set(bearer(vendorUser.accessToken))
      .send({ submitForVerification: true });
    expect(submission.status).toBe(200);
    expect(submission.body.data.verificationStatus).toBe('Pending');

    const pending = await request(app)
      .get('/api/v1/admin/vendors/pending')
      .set(bearer(admin.accessToken));
    expect(pending.status).toBe(200);
    expect(pending.body.data.map((vendor) => vendor._id)).toContain(profile._id);

    const verified = await request(app)
      .patch(`/api/v1/admin/vendors/${profile._id}/verify`)
      .set(bearer(admin.accessToken))
      .send({ verificationStatus: 'Verified', reason: 'Test documents approved' });
    expect(verified.status).toBe(200);
    expect(verified.body.data.verificationStatus).toBe('Verified');

    const category = await Category.create({ name: 'Photography', slug: 'photography' });
    const service = await Service.create({
      name: 'Wedding Photography',
      slug: 'wedding-photography',
      categoryId: category._id,
      eventTypes: ['Wedding']
    });
    const packageResponse = await request(app)
      .post(`/api/v1/vendors/${profile._id}/packages`)
      .set(bearer(vendorUser.accessToken))
      .send({
        serviceId: service._id.toString(),
        title: 'Wedding Coverage',
        price: 25000,
        duration: '6 hours'
      });
    expect(packageResponse.status).toBe(201);

    const search = await request(app)
      .get('/api/v1/vendors')
      .query({
        city: 'Delhi',
        profession: 'Photographer',
        minPrice: 20000,
        maxPrice: 30000,
        minRating: 4,
        sortBy: 'price_asc',
        page: 1,
        limit: 10
      });
    expect(search.status).toBe(200);
    expect(search.body.data.vendors).toHaveLength(1);
    expect(search.body.data.vendors[0]).toMatchObject({
      businessName: 'Delhi Photo Studio',
      packageCount: 1,
      minPackagePrice: 25000,
      maxPackagePrice: 25000
    });

    const invalidQuery = await request(app).get('/api/v1/vendors?page=0');
    expect(invalidQuery.status).toBe(400);
  });

  it('enforces vendor creation access and reports missing profiles', async () => {
    const unauthorized = await request(app)
      .post('/api/v1/vendors')
      .send(vendorProfileBody());
    expect(unauthorized.status).toBe(401);

    const customer = await registerUser({ email: 'not-vendor@example.com' });
    const forbidden = await request(app)
      .post('/api/v1/vendors')
      .set(bearer(customer.accessToken))
      .send(vendorProfileBody());
    expect(forbidden.status).toBe(403);

    const vendor = await registerUser({
      email: 'invalid-vendor@example.com',
      role: 'VENDOR'
    });
    const invalidBody = await request(app)
      .post('/api/v1/vendors')
      .set(bearer(vendor.accessToken))
      .send({ businessName: 'Missing required data' });
    expect(invalidBody.status).toBe(400);

    const admin = await createAdminAndLogin('admin.missing@example.com');
    const missing = await request(app)
      .patch(`/api/v1/admin/vendors/${'b'.repeat(24)}/verify`)
      .set(bearer(admin.accessToken))
      .send({ verificationStatus: 'Verified' });
    expect(missing.status).toBe(404);
  });
});
