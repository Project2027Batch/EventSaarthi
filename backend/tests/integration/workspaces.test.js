import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import {
  bearer,
  createVendorProfile,
  registerUser
} from '../helpers.js';

describe('profession workspace integration', () => {
  it('creates and updates multiple profession workspaces for one vendor', async () => {
    const vendorUser = await registerUser({
      email: 'multi-profession@example.com',
      role: 'VENDOR'
    });
    await createVendorProfile(vendorUser.accessToken, {
      professions: ['Photographer', 'Caterer']
    });

    const photographer = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(vendorUser.accessToken))
      .send({
        professionType: 'Photographer',
        equipment: ['Full-frame camera'],
        deliverablesList: ['Edited photographs']
      });
    expect(photographer.status).toBe(201);
    expect(photographer.body.data.professionType).toBe('Photographer');

    const caterer = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(vendorUser.accessToken))
      .send({
        professionType: 'Caterer',
        perPlatePricing: { min: 500, max: 1200 },
        menuItems: [{ name: 'Paneer tikka', category: 'Starter', isVeg: true }],
        staffCount: 12
      });
    expect(caterer.status).toBe(201);

    const workspaces = await request(app)
      .get('/api/v1/workspaces/my-workspaces')
      .set(bearer(vendorUser.accessToken));
    expect(workspaces.status).toBe(200);
    expect(workspaces.body.data.map((workspace) => workspace.professionType).sort())
      .toEqual(['Caterer', 'Photographer']);

    const updated = await request(app)
      .patch(`/api/v1/workspaces/${photographer.body.data._id}`)
      .set(bearer(vendorUser.accessToken))
      .send({ equipment: ['Full-frame camera', 'Prime lens'] });
    expect(updated.status).toBe(200);
    expect(updated.body.data.equipment).toEqual(['Full-frame camera', 'Prime lens']);

    const invalidUpdate = await request(app)
      .patch(`/api/v1/workspaces/${photographer.body.data._id}`)
      .set(bearer(vendorUser.accessToken))
      .send({ unsupportedField: true });
    expect(invalidUpdate.status).toBe(400);
  });

  it('rejects unauthorized, unsupported, invalid, and missing workspaces', async () => {
    const unauthorized = await request(app)
      .get('/api/v1/workspaces/my-workspaces');
    expect(unauthorized.status).toBe(401);

    const customer = await registerUser({ email: 'workspace-customer@example.com' });
    const forbidden = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(customer.accessToken))
      .send({ professionType: 'Photographer' });
    expect(forbidden.status).toBe(403);

    const vendorUser = await registerUser({
      email: 'single-profession@example.com',
      role: 'VENDOR'
    });
    await createVendorProfile(vendorUser.accessToken, {
      professions: ['Photographer']
    });

    const unsupported = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(vendorUser.accessToken))
      .send({ professionType: 'Venue' });
    expect(unsupported.status).toBe(400);

    const invalidCreate = await request(app)
      .post('/api/v1/workspaces')
      .set(bearer(vendorUser.accessToken))
      .send({ professionType: 'Photographer', unexpected: true });
    expect(invalidCreate.status).toBe(400);

    const missing = await request(app)
      .patch(`/api/v1/workspaces/${'d'.repeat(24)}`)
      .set(bearer(vendorUser.accessToken))
      .send({ equipment: ['Camera'] });
    expect(missing.status).toBe(404);
  });
});
