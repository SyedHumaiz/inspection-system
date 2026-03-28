import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import connectDB from './src/config/database';
import Admin from './src/models/Admin';

dotenv.config();

async function createTestAdmin() {
  try {
    await connectDB();
    
    console.log('\n========== TEST DATA SETUP ==========\n');
    
    // Check if admin already exists
    const existingAdmin = await Admin.findOne({ email: 'admin@test.com' });
    if (existingAdmin) {
      console.log('Admin already exists:');
      console.log('  Email: admin@test.com');
      console.log('  Password: Password123!');
      console.log('\nNo changes made.\n');
      process.exit(0);
    }
    
    // Create test admin
    const hashedPassword = await bcrypt.hash('Password123!', 10);
    const admin = new Admin({
      email: 'admin@test.com',
      name: 'Test Admin',
      password: hashedPassword,
      status: 'active'
    });
    
    await admin.save();
    
    console.log('Test admin created successfully:');
    console.log('  Email: admin@test.com');
    console.log('  Name: Test Admin');
    console.log('  Password: Password123!');
    console.log('  Status: active');
    console.log('\nYou can now login with these credentials.\n');
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

createTestAdmin();
