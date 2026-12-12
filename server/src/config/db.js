import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

let fallbackServer;

function isLocalMongoUri(uri) {
  try {
    const parsed = new URL(uri);
    const host = parsed.hostname.toLowerCase();
    return ['127.0.0.1', 'localhost', '[::1]', '::1'].includes(host)
      && (!parsed.port || parsed.port === '27017');
  } catch {
    return false;
  }
}

export async function connectDatabase(uri) {
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 2000 });
  } catch (error) {
    if (!isLocalMongoUri(uri)) throw error;

    console.warn('Local MongoDB is unavailable; starting an in-memory database.');
    fallbackServer = await MongoMemoryServer.create();
    try {
      await mongoose.connect(fallbackServer.getUri(), { serverSelectionTimeoutMS: 2000 });
    } catch (fallbackError) {
      await fallbackServer.stop();
      fallbackServer = undefined;
      throw fallbackError;
    }
  }
  return mongoose.connection;
}

export async function closeDatabase() {
  await mongoose.disconnect();
  if (fallbackServer) {
    await fallbackServer.stop();
    fallbackServer = undefined;
  }
}
