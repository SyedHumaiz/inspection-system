const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function migrateData() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    const User = mongoose.connection.db.collection('users');
    const allUsers = await User.find({}).toArray();
    
    for (const user of allUsers) {
      if (user.assignedProjects && Array.isArray(user.assignedProjects)) {
        const objectIds = user.assignedProjects.map(id => {
          if (typeof id === 'string' && id.length === 24) {
            return new mongoose.Types.ObjectId(id);
          }
          return id;
        });
        await User.updateOne({ _id: user._id }, { $set: { assignedProjects: objectIds } });
        console.log(`Migrated user ${user.name}`);
      }
    }

    const Manager = mongoose.connection.db.collection('managers');
    const allManagers = await Manager.find({}).toArray();
    
    for (const manager of allManagers) {
      if (manager.assignedProjects && Array.isArray(manager.assignedProjects)) {
        const objectIds = manager.assignedProjects.map(id => {
          if (typeof id === 'string' && id.length === 24) {
            return new mongoose.Types.ObjectId(id);
          }
          return id;
        });
        await Manager.updateOne({ _id: manager._id }, { $set: { assignedProjects: objectIds } });
        console.log(`Migrated manager ${manager.name}`);
      }
    }

    console.log('Migration complete');
    await mongoose.disconnect();
  } catch (err) {
    console.error('Migration failed:', err);
  }
}

migrateData();
