import mongoose from 'mongoose';
import Admin from './src/models/Admin';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';
const jwtSecret = process.env.JWT_SECRET || 'your_jwt_secret';

async function getToken() {
  try {
    await mongoose.connect(dbUri);
    const admin = await Admin.findOne();
    if (!admin) {
      console.log('No admin found');
      process.exit(1);
    }
    const token = jwt.sign(
      { userId: admin._id, role: 'admin' },
      jwtSecret,
      { expiresIn: '1h' }
    );
    console.log('TOKEN:' + token);
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
  }
}

getToken();
