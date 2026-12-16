import mongoose from 'mongoose';

export async function connectDatabase(uri) {
  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
  return mongoose.connection;
}

export function getGridBucket() {
  if (!mongoose.connection.db) {
    throw new Error('MongoDB is not connected');
  }
  return new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
    bucketName: 'bookCovers',
  });
}
