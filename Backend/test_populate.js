const mongoose = require('mongoose');
require('dotenv').config();

// Load models
const userModel = require('./src/models/User').default;
const projectModel = require('./src/models/Project').default;

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function testQuery() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    // Get first project
    const project = await projectModel.findOne({});
    if (!project) {
      console.log('No projects found');
      return;
    }
    
    console.log('Testing with project:', project._id, project.name);
    
    const projectObjectId = new mongoose.Types.ObjectId(project._id);
    
    // Run the exact query from the API
    const usersQuery = { 
      role: 'user',
      $or: [
        { projectId: projectObjectId },
        { assignedProjects: projectObjectId }
      ]
    };
    
    console.log('\nQuery:', JSON.stringify(usersQuery, null, 2));
    
    const users = await userModel.find(usersQuery)
      .populate('projectId', '_id name')
      .populate('assignedProjects', '_id name')
      .populate('managerId', 'name');
    
    console.log(`\n=== FOUND ${users.length} USERS ===`);
    
    const data = users.map((user) => {
      const u = user.toObject();
      
      console.log(`\nUser: ${u.email}`);
      console.log(`  assignedProjects (raw):`, u.assignedProjects);
      console.log(`  projectId (raw):`, u.projectId);
      console.log(`  assignedProjects type:`, Array.isArray(u.assignedProjects) ? 'array' : typeof u.assignedProjects);
      if (Array.isArray(u.assignedProjects)) {
        console.log(`  assignedProjects length:`, u.assignedProjects.length);
      }
      
      let assignedProjects = [];
      
      if (u.assignedProjects && Array.isArray(u.assignedProjects) && u.assignedProjects.length > 0) {
        assignedProjects = u.assignedProjects;
      } else if (u.projectId) {
        assignedProjects = [u.projectId];
      }
      
      u.assignedProjects = assignedProjects;
      console.log(`  assignedProjects (final):`, u.assignedProjects);
      
      return u;
    });
    
    console.log('\n=== FINAL DATA ===');
    console.log(JSON.stringify(data.slice(0, 2), null, 2));

    await mongoose.disconnect();
  } catch (err) {
    console.error('Test failed:', err);
  }
}

testQuery();
