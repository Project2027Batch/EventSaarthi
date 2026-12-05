import mongoose from 'mongoose';

export async function connectDB() {
  const { MONGODB_URI } = process.env;

  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is missing from .env and the process environment');
  }
  if (!/^mongodb(?:\+srv)?:\/\//.test(MONGODB_URI)) {
    throw new Error('MONGODB_URI must use the mongodb:// or mongodb+srv:// scheme');
  }

  await mongoose.connect(MONGODB_URI);
  console.log('MongoDB connected');
}
