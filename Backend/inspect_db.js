const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function inspectDb() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const users = await mongoose.connection.db.collection('users').find({}).limit(10).toArray();
    console.log('USER DATA:');
    users.forEach(u => {
      console.log(`User: ${u.name}, assignedProjects:`, JSON.stringify(u.assignedProjects));
    });

    const managers = await mongoose.connection.db.collection('managers').find({}).limit(10).toArray();
    console.log('MANAGER DATA:');
    managers.forEach(m => {
      console.log(`Manager: ${m.name}, assignedProjects:`, JSON.stringify(m.assignedProjects));
    });

    const projects = await mongoose.connection.db.collection('projects').find({}).toArray();
    console.log('ALL PROJECTS:');
    projects.forEach(p => {
      console.log(`Project: ${p.name}, _id: ${p._id}`);
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('Inspection failed:', err);
  }
}

inspectDb();
