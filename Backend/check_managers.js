const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function checkData() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const managers = await mongoose.connection.db.collection('managers').find({}).limit(10).toArray();
    console.log('MANAGERS:');
    managers.forEach(m => {
      console.log(`ID: ${m._id}, Name: ${m.name}, Projects: ${JSON.stringify(m.projects)}, AssignedProjects: ${JSON.stringify(m.assignedProjects)}`);
    });

    const projects = await mongoose.connection.db.collection('projects').find({}).toArray();
    console.log('PROJECTS:');
    projects.forEach(p => {
      console.log(`Name: ${p.name}, ID: ${p._id}, managerIds: ${JSON.stringify(p.managerIds)}`);
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('Failed:', err);
  }
}

checkData();