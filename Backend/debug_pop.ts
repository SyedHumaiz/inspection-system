import mongoose from 'mongoose';
import User from './src/models/User';
import Manager from './src/models/Manager';
import Project from './src/models/Project';
import dotenv from 'dotenv';

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function debugPopulation() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const users = await User.find().limit(5).populate('assignedProjects', 'name').lean();
    console.log('USER DEBUG:');
    users.forEach(u => {
      console.log(`User: ${u.name}, Projects:`, JSON.stringify(u.assignedProjects, null, 2));
    });

    const managers = await Manager.find().limit(5).populate('assignedProjects', 'name').lean();
    console.log('MANAGER DEBUG:');
    managers.forEach(m => {
      console.log(`Manager: ${m.name}, Projects:`, JSON.stringify(m.assignedProjects, null, 2));
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('Debug failed:', err);
  }
}

debugPopulation();
