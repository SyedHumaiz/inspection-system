import mongoose from 'mongoose';
import User from './src/models/User';
import Manager from './src/models/Manager';
import dotenv from 'dotenv';

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function checkRawIds() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const users = await User.find().limit(10);
    console.log('RAW USER DATA:');
    users.forEach(u => {
      console.log(`User: ${u.name}, Raw AssignedProjects:`, u.assignedProjects);
    });

    const managers = await Manager.find().limit(10);
    console.log('RAW MANAGER DATA:');
    managers.forEach(m => {
      console.log(`Manager: ${m.name}, Raw AssignedProjects:`, m.assignedProjects);
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('Check failed:', err);
  }
}

checkRawIds();
