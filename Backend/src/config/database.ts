import mongoose from 'mongoose';

const connectDB = async (): Promise<void> => {
  try {
    const mongoURI = process.env.MONGO_URI || 'mongodb://localhost:27017/inspection-system';
    console.log('Connecting to MongoDB at', mongoURI);
    const conn = await mongoose.connect(mongoURI);
    console.log('MongoDB connected:', conn.connection.name, conn.connection.host);

    if (mongoose.connection.db) {
      const collections = await mongoose.connection.db.listCollections().toArray();
      console.log('MongoDB collections:', collections.map((c) => c.name));
    } else {
      console.warn('MongoDB connection db is undefined');
    }
  } catch (error) {
    console.error('MongoDB connection error:', error);
    process.exit(1);
  }
};

export default connectDB;