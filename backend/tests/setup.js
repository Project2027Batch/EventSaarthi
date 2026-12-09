import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { afterAll, afterEach, beforeAll, vi } from 'vitest';

vi.mock('razorpay', () => ({
  default: vi.fn().mockImplementation(function RazorpayMock() {
    return {
      orders: {
        create: vi.fn().mockResolvedValue({ id: 'order_test_123' })
      },
      payments: {
        fetch: vi.fn().mockResolvedValue({
          order_id: 'order_test_123',
          amount: 5000000,
          currency: 'INR',
          status: 'captured'
        })
      }
    };
  })
}));

vi.mock('cloudinary', () => ({
  default: {
    v2: {
      config: vi.fn(),
      uploader: {
        upload_stream: vi.fn((options, callback) => ({
          end: vi.fn((buffer) => callback(null, {
            secure_url: 'https://res.cloudinary.com/test/eventsaarthi/test.png',
            public_id: 'eventsaarthi/test',
            format: 'png',
            bytes: buffer.length
          }))
        }))
      }
    }
  }
}));

let mongoServer;

function configureTestEnvironment() {
  Object.assign(process.env, {
    NODE_ENV: 'test',
    JWT_ACCESS_SECRET: 'integration-access-secret',
    JWT_REFRESH_SECRET: 'integration-refresh-secret',
    JWT_ACCESS_EXPIRES_IN: '15m',
    JWT_REFRESH_EXPIRES_IN: '7d',
    BCRYPT_SALT_ROUNDS: '4',
    RAZORPAY_KEY_ID: 'rzp_test_integration',
    RAZORPAY_KEY_SECRET: 'integration-razorpay-secret',
    RAZORPAY_WEBHOOK_SECRET: 'integration-webhook-secret',
    MOCK_PAYMENT_SECRET: 'integration-mock-payment-secret',
    CLOUDINARY_CLOUD_NAME: 'integration-cloud',
    CLOUDINARY_API_KEY: 'integration-cloud-key',
    CLOUDINARY_API_SECRET: 'integration-cloud-secret',
    AWS_S3_BUCKET: '',
    AWS_S3_BUCKET_DEV: '',
    AWS_S3_BUCKET_PROD: '',
    CLIENT_ORIGIN: 'http://localhost:3000'
  });
}

configureTestEnvironment();

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const mongoUri = mongoServer.getUri();
  process.env.MONGODB_URI = mongoUri;
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });

  await Promise.all(
    Object.values(mongoose.connection.models).map((model) => model.init())
  );
}, 30000);

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) => (
      collection.deleteMany({})
    ))
  );
  vi.clearAllMocks();
  vi.unstubAllEnvs();
  configureTestEnvironment();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}, 30000);
