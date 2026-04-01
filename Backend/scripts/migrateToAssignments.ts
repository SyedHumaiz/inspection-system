import mongoose from 'mongoose';
import User from '../src/models/User';
import dotenv from 'dotenv';

dotenv.config();

const migrateToAssignments = async () => {
  try {
    console.log('🔄 Starting migration: Converting users to new assignments structure...');

    // Connect to MongoDB
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI not set in environment variables');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find all users with managerId and projectId but no assignments
    const usersToMigrate = await User.find({
      managerId: { $exists: true },
      $or: [
        { assignments: { $exists: false } },
        { assignments: { $eq: [] } }
      ]
    });

    console.log(`📊 Found ${usersToMigrate.length} users to migrate`);

    let successCount = 0;
    let errorCount = 0;

    for (const user of usersToMigrate) {
      try {
        // Create assignments from legacy fields
        if (user.managerId && user.projectId) {
          user.assignments = [
            {
              managerId: user.managerId,
              projectId: user.projectId,
            }
          ];

          // Update assignedProjects if not already set
          if (!user.assignedProjects || user.assignedProjects.length === 0) {
            user.assignedProjects = [user.projectId];
          }

          await user.save();
          successCount++;
          console.log(`✅ Migrated user: ${user.name} (${user.email})`);
        } else {
          console.warn(`⚠️  Skipped user ${user.name} - missing managerId or projectId`);
        }
      } catch (error) {
        errorCount++;
        console.error(`❌ Error migrating user ${user.name}:`, error);
      }
    }

    console.log(`\n📈 Migration Complete:`);
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ❌ Errors: ${errorCount}`);
    console.log(`   📊 Total: ${successCount + errorCount}`);

    // Verify migration
    const usersWithAssignments = await User.find({
      assignments: { $ne: [] }
    }).countDocuments();

    console.log(`\n🔍 Verification: ${usersWithAssignments} users now have assignments`);

    // Add indexes if needed
    await User.collection.createIndex({ 'assignments.managerId': 1 });
    await User.collection.createIndex({ 'assignments.projectId': 1 });
    console.log('📑 Created indexes on assignments');

    await mongoose.connection.close();
    console.log('✅ Migration complete and database disconnected');
    process.exit(0);
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
};

migrateToAssignments();
