import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function inspectDb() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const collections = await mongoose.connection.db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name));

    const User = mongoose.connection.collection('users');
    const sampleUser = await User.findOne({});
    console.log('Sample User Keys:', sampleUser ? Object.keys(sampleUser) : 'No user found');
    console.log('Sample User assignedProjects:', sampleUser?.assignedProjects);

    const Project = mongoose.connection.collection('projects');
    const sampleProject = await Project.findOne({});
    console.log('Sample Project Name:', sampleProject?.name);

    await mongoose.disconnect();
  } catch (err) {
    console.error('Inspection failed:', err);
  }
}

inspectDb();
