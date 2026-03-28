import mongoose from 'mongoose';
import User from './src/models/User';
import Project from './src/models/Project';
import dotenv from 'dotenv';

dotenv.config();

const dbUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system';

async function testQuery() {
  try {
    await mongoose.connect(dbUri);
    console.log('Connected to DB');

    // Get first project
    const project = await Project.findOne({});
    if (!project) {
      console.log('No projects found');
      return;
    }
    
    console.log('Testing with project:', project._id, project.name);
    
    const projectObjectId = new mongoose.Types.ObjectId(project._id);
    
    // Run the exact query from the API
    const usersQuery: any = { 
      role: 'user',
      $or: [
        { projectId: projectObjectId },
        { assignedProjects: projectObjectId }
      ]
    };
    
    console.log('\nQuery:', JSON.stringify(usersQuery, null, 2));
    
    const users = await User.find(usersQuery)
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
        u.assignedProjects.forEach((p: any, i: number) => {
          console.log(`    [${i}]:`, p);
        });
      }
      
      let assignedProjects: any[] = [];
      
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
