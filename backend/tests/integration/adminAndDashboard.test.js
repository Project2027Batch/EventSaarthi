import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { Category } from '../../src/modules/catalog/category.model.js';
import { Service } from '../../src/modules/catalog/service.model.js';
import {
  bearer,
  createAdminAndLogin,
  createVendorProfile,
  registerUser,
  TEST_PASSWORD
} from '../helpers.js';

describe('dashboard and admin governance integration', () => {
  it('supports auth profile read/update and vendor self-service package lifecycle', async () => {
    const vendorUser = await registerUser({
      name: 'Maya Studios',
      email: 'maya.studio@example.com',
      role: 'VENDOR'
    });

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set(bearer(vendorUser.accessToken));
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.email).toBe('maya.studio@example.com');

    const patchMe = await request(app)
      .patch('/api/v1/auth/me')
      .set(bearer(vendorUser.accessToken))
      .send({ city: 'Pune', phone: '+919876543210' });
    expect(patchMe.status).toBe(200);
    expect(patchMe.body.data.city).toBe('Pune');

    const emptyProfile = await request(app)
      .get('/api/v1/vendors/me')
      .set(bearer(vendorUser.accessToken));
    expect(emptyProfile.status).toBe(200);
    expect(emptyProfile.body.data).toBeNull();

    const vendor = await createVendorProfile(vendorUser.accessToken, {
      businessName: 'Maya Multi-Service Events',
      professions: ['Photographer', 'Makeup Artist', 'DJ']
    });

    const category = await Category.create({ name: 'Photography', slug: 'photography' });
    const service = await Service.create({
      name: 'Event Photography',
      slug: 'event-photography',
      categoryId: category._id,
      eventTypes: ['Wedding']
    });

    const createdPkg = await request(app)
      .post(`/api/v1/vendors/${vendor._id}/packages`)
      .set(bearer(vendorUser.accessToken))
      .send({
        serviceId: service._id.toString(),
        title: 'Standard Photo Kit',
        price: 35000,
        duration: '6 hours'
      });
    expect(createdPkg.status).toBe(201);

    const updatedPkg = await request(app)
      .patch(`/api/v1/vendors/${vendor._id}/packages/${createdPkg.body.data._id}`)
      .set(bearer(vendorUser.accessToken))
      .send({ price: 42000, title: 'Premium Photo Kit' });
    expect(updatedPkg.status).toBe(200);
    expect(updatedPkg.body.data.price).toBe(42000);

    const djWorkspace = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(vendorUser.accessToken))
      .send({
        professionType: 'DJ',
        genres: ['Bollywood', 'House'],
        soundEquipment: ['Pioneer CDJ'],
        lightingIncluded: true,
        basePackageHours: 5
      });
    expect(djWorkspace.status).toBe(201);

    const overview = await request(app)
      .get('/api/v1/vendors/me/overview')
      .set(bearer(vendorUser.accessToken));
    expect(overview.status).toBe(200);
    expect(overview.body.data).toMatchObject({
      hasProfile: true,
      packageCount: 1,
      workspaceCount: 1
    });

    const deletedPkg = await request(app)
      .delete(`/api/v1/vendors/${vendor._id}/packages/${createdPkg.body.data._id}`)
      .set(bearer(vendorUser.accessToken));
    expect(deletedPkg.status).toBe(200);
  });

  it('allows admin to inspect analytics, list all vendors/users, and suspend accounts', async () => {
    const admin = await createAdminAndLogin();
    const customer = await registerUser({
      name: 'Riya Customer',
      email: 'riya.customer@example.com',
      role: 'CUSTOMER'
    });
    const vendorUser = await registerUser({
      name: 'Kabir Vendor',
      email: 'kabir.vendor@example.com',
      role: 'VENDOR'
    });
    await createVendorProfile(vendorUser.accessToken, {
      businessName: 'Kabir Events',
      professions: ['Photographer', 'Decorator']
    });

    const analytics = await request(app)
      .get('/api/v1/admin/analytics')
      .set(bearer(admin.accessToken));
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.totalUsers).toBeGreaterThanOrEqual(3);
    expect(analytics.body.data.totalVendors).toBe(1);

    const allVendors = await request(app)
      .get('/api/v1/admin/vendors')
      .set(bearer(admin.accessToken));
    expect(allVendors.status).toBe(200);
    expect(allVendors.body.data.vendors).toHaveLength(1);

    const allUsers = await request(app)
      .get('/api/v1/admin/users')
      .set(bearer(admin.accessToken));
    expect(allUsers.status).toBe(200);
    expect(allUsers.body.data.users.length).toBeGreaterThanOrEqual(3);

    const suspendCustomer = await request(app)
      .patch(`/api/v1/admin/users/${customer.user.id}`)
      .set(bearer(admin.accessToken))
      .send({ isSuspended: true });
    expect(suspendCustomer.status).toBe(200);
    expect(suspendCustomer.body.data.isSuspended).toBe(true);

    const blockedLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'riya.customer@example.com', password: TEST_PASSWORD });
    expect(blockedLogin.status).toBe(403);

    const auditLogs = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set(bearer(admin.accessToken));
    expect(auditLogs.status).toBe(200);
    expect(auditLogs.body.data.logs.length).toBeGreaterThanOrEqual(1);
    expect(auditLogs.body.data.logs[0].action).toBe('USER_ACCESS_UPDATED');
  });

  it('maintains separate customer profile and event plans in customers collection', async () => {
    const customer = await registerUser({
      name: 'Neha Planner',
      email: 'neha.planner@example.com',
      role: 'CUSTOMER'
    });

    const profileRes = await request(app)
      .get('/api/v1/users/profile')
      .set(bearer(customer.accessToken));
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.data.userId).toBe(customer.user.id);

    const planRes = await request(app)
      .post('/api/v1/users/event-plans')
      .set(bearer(customer.accessToken))
      .send({
        title: 'Annual Gala',
        eventType: 'Corporate',
        eventDate: new Date(Date.now() + 20 * 24 * 60 * 60 * 1000).toISOString(),
        city: 'Mumbai',
        guestCount: 200,
        budget: 350000
      });
    expect(planRes.status).toBe(201);
    expect(planRes.body.data).toHaveLength(1);
  });

  it('captures public callback requests and lets admin manage their status', async () => {
    const admin = await createAdminAndLogin('admin.callback@eventsaarthi.test');
    const created = await request(app)
      .post('/api/v1/callbacks')
      .send({
        name: 'Ananya Verma',
        phone: '+919876543210',
        eventType: 'Wedding',
        city: 'Patna',
        preferredTime: 'Afternoon (1 PM - 5 PM)',
        notes: 'Need full planning consultation'
      });
    expect(created.status).toBe(201);
    expect(created.body.data.status).toBe('PENDING');

    const listed = await request(app)
      .get('/api/v1/admin/callbacks')
      .set(bearer(admin.accessToken));
    expect(listed.status).toBe(200);
    expect(listed.body.data.callbacks).toHaveLength(1);

    const updated = await request(app)
      .patch(`/api/v1/admin/callbacks/${created.body.data._id}`)
      .set(bearer(admin.accessToken))
      .send({ status: 'CONTACTED', adminNote: 'Called at 2:30 PM' });
    expect(updated.status).toBe(200);
    expect(updated.body.data.status).toBe('CONTACTED');
  });
});
