const mongoose = require('mongoose');
require('dotenv').config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function quickCheck() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const usersCollection = mongoose.connection.collection('users');
    const users = await usersCollection.find({}).limit(5).toArray();
    
    console.log('=== RAW USERS FROM DB ===');
    users.forEach(u => {
      console.log(`\nUser: ${u.name}`);
      console.log(`  _id: ${u._id}`);
      console.log(`  projectId: ${u.projectId}`);
      console.log(`  assignedProjects:`, u.assignedProjects);
      console.log(`  assignedProjects type:`, Array.isArray(u.assignedProjects) ? 'array' : typeof u.assignedProjects);
      if (Array.isArray(u.assignedProjects)) {
        console.log(`  assignedProjects length:`, u.assignedProjects.length);
        u.assignedProjects.forEach((p, i) => {
          console.log(`    [${i}]:`, p);
        });
      }
    });

    await mongoose.disconnect();
  } catch (err) {
    console.error('Check failed:', err);
  }
}

quickCheck();
