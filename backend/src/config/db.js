import mongoose from 'mongoose';
import { env } from './env.js';

export const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI environment variable is missing.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(env.mongoUri, {
    serverSelectionTimeoutMS: 10000,
    maxPoolSize: 10,
  });

  console.log(`MongoDB Atlas connected: ${connection.connection.host}`);
  return connection;
};

export const isDbConnected = () => mongoose.connection.readyState === 1;
