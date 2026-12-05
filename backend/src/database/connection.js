import mongoose from 'mongoose';

function sanitizeMongoError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return message.replace(/mongodb(?:\+srv)?:\/\/[^\s"'<>]+/gi, '[MongoDB URI redacted]');
}

function resolveDatabaseName(uri) {
  if (process.env.MONGODB_DB_NAME?.trim()) {
    return process.env.MONGODB_DB_NAME.trim();
  }
  const withoutQuery = uri.split('?')[0];
  const afterHosts = withoutQuery.replace(/^mongodb(?:\+srv)?:\/\/[^/]+/, '');
  const explicitDb = afterHosts.replace(/^\//, '').trim();
  return explicitDb || 'eventsaarthi';
}

export async function connectDatabase() {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is missing from .env and the process environment');
  }
  if (!/^mongodb(?:\+srv)?:\/\//.test(MONGODB_URI)) {
    throw new Error('MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme');
  }

  try {
    await mongoose.connect(MONGODB_URI, {
      dbName: resolveDatabaseName(MONGODB_URI),
      serverSelectionTimeoutMS: 10000
    });
    console.log(`MongoDB connected (database: ${mongoose.connection.name})`);
  } catch (error) {
    if (error?.code === 8000 || /bad auth|authentication failed/i.test(error?.message || '')) {
      throw new Error(
        'MongoDB Atlas authentication failed (bad auth). Check your username/password in backend/.env MONGODB_URI under Atlas Database Access.'
      );
    }
    throw new Error(`MongoDB connection failed: ${sanitizeMongoError(error)}`);
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
