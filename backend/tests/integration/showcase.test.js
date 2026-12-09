import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { bearer, createAdminAndLogin, registerUser } from '../helpers.js';

describe('public showcase gallery integration', () => {
  it('allows admins to add, reorder, update, cap at 12, and remove public showcase images', async () => {
    const admin = await createAdminAndLogin();
    const customer = await registerUser({ email: 'showcase-customer@example.com' });

    const forbiddenCreate = await request(app)
      .post('/api/v1/showcase')
      .set(bearer(customer.accessToken))
      .send({ imageUrl: 'https://example.com/photo-0.jpg' });
    expect(forbiddenCreate.status).toBe(403);

    const createdIds = [];
    for (let i = 0; i < 12; i += 1) {
      const res = await request(app)
        .post('/api/v1/showcase')
        .set(bearer(admin.accessToken))
        .send({
          imageUrl: `https://example.com/photo-${i}.jpg`,
          caption: `Moment ${i + 1}`
        });
      expect(res.status).toBe(201);
      expect(res.body.data.position).toBe(i);
      createdIds.push(res.body.data._id);
    }

    const overLimit = await request(app)
      .post('/api/v1/showcase')
      .set(bearer(admin.accessToken))
      .send({ imageUrl: 'https://example.com/photo-13.jpg' });
    expect(overLimit.status).toBe(400);

    const reversedIds = [...createdIds].reverse();
    const reorderRes = await request(app)
      .patch('/api/v1/showcase/reorder')
      .set(bearer(admin.accessToken))
      .send({ orderedIds: reversedIds });
    expect(reorderRes.status).toBe(200);
    expect(reorderRes.body.data[0]._id).toBe(reversedIds[0]);
    expect(reorderRes.body.data[0].position).toBe(0);

    const updateRes = await request(app)
      .patch(`/api/v1/showcase/${reversedIds[0]}`)
      .set(bearer(admin.accessToken))
      .send({ caption: 'Updated Highlight' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.caption).toBe('Updated Highlight');

    const publicList = await request(app).get('/api/v1/showcase');
    expect(publicList.status).toBe(200);
    expect(publicList.body.data).toHaveLength(12);
    expect(publicList.body.data[0].caption).toBe('Updated Highlight');

    const deleteRes = await request(app)
      .delete(`/api/v1/showcase/${reversedIds[0]}`)
      .set(bearer(admin.accessToken));
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data).toHaveLength(11);
    expect(deleteRes.body.data[0].position).toBe(0);
  });
});
