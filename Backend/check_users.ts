import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './src/config/database';
import Admin from './src/models/Admin';
import Manager from './src/models/Manager';
import User from './src/models/User';

dotenv.config();

async function checkUsers() {
  try {
    await connectDB();
    
    console.log('\n========== DATABASE USER CHECK ==========\n');
    
    const admins = await Admin.find().lean();
    const managers = await Manager.find().lean();
    const users = await User.find().lean();
    
    console.log('Admins:', admins.length);
    if (admins.length > 0) {
      admins.forEach((a, i) => {
        console.log(`  [${i}] Email: ${a.email}, Name: ${a.name}, Status: ${a.status}`);
      });
    } else {
      console.log('  No admins found - need to create one!');
    }
    
    console.log('\nManagers:', managers.length);
    if (managers.length > 0) {
      managers.forEach((m, i) => {
        console.log(`  [${i}] Email: ${m.email}, Name: ${m.name}, Status: ${m.status}`);
      });
    }
    
    console.log('\nUsers:', users.length);
    if (users.length > 0) {
      users.forEach((u, i) => {
        console.log(`  [${i}] Email: ${u.email}, Name: ${u.name}, Status: ${u.status}`);
      });
    }
    
    console.log('\n========================================\n');
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkUsers();
