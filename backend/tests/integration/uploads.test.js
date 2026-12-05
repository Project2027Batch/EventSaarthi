import { describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../../src/app.js';
import { bearer, registerUser } from '../helpers.js';

describe('Cloudinary upload integration', () => {
  it('uploads a signature-valid image through the Cloudinary mock', async () => {
    const customer = await registerUser({ email: 'upload-user@example.com' });
    const png = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x00
    ]);

    const response = await request(app)
      .post('/api/v1/uploads')
      .set(bearer(customer.accessToken))
      .attach('file', png, {
        filename: 'sample.png',
        contentType: 'image/png'
      });

    expect(response.status).toBe(201);
    expect(response.body.data).toEqual({
      url: 'https://res.cloudinary.com/test/eventsaarthi/test.png',
      publicId: 'eventsaarthi/test',
      format: 'png',
      size: png.length
    });
  });

  it('rejects missing authentication and invalid file signatures', async () => {
    const unauthorized = await request(app)
      .post('/api/v1/uploads')
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'sample.png',
        contentType: 'image/png'
      });
    expect(unauthorized.status).toBe(401);

    const customer = await registerUser({ email: 'bad-upload@example.com' });
    const invalidSignature = await request(app)
      .post('/api/v1/uploads')
      .set(bearer(customer.accessToken))
      .attach('file', Buffer.from('not-an-image'), {
        filename: 'sample.png',
        contentType: 'image/png'
      });
    expect(invalidSignature.status).toBe(415);
  });
});
