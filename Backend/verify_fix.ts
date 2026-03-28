import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './src/config/database';
import ReportReviewRequest from './src/models/ReportReviewRequest';

dotenv.config();

async function verifyIndex() {
  try {
    await connectDB();
    
    console.log('\n=== Verifying Database Setup ===\n');
    
    // Get collection indexes
    const collection = (ReportReviewRequest.collection as any);
    const indexes = await collection.getIndexes();
    
    console.log('ReportReviewRequest Collection Indexes:');
    console.log(JSON.stringify(indexes, null, 2));
    
    // Check for unique compound index
    const hasUniqueIndex = Object.entries(indexes).some(([_, idx]: any) => {
      return idx.unique === true && 
             idx.key && 
             idx.key.reportId === 1 && 
             idx.key.managerId === 1;
    });
    
    console.log(`\n✅ Unique compound index exists: ${hasUniqueIndex}`);
    
    // Count duplicates
    const duplicates = await ReportReviewRequest.aggregate([
      {
        $group: {
          _id: { reportId: '$reportId', managerId: '$managerId' },
          count: { $sum: 1 }
        }
      },
      {
        $match: { count: { $gt: 1 } }
      }
    ]);
    
    console.log(`\n📊 Duplicate groups found: ${duplicates.length}`);
    if (duplicates.length > 0) {
      console.log('⚠️  WARNING: Duplicates still exist in database!');
      console.log(JSON.stringify(duplicates, null, 2));
    } else {
      console.log('✅ No duplicates detected - database is clean!');
    }
    
    // Show total review requests
    const total = await ReportReviewRequest.countDocuments();
    console.log(`\n📈 Total review requests in database: ${total}`);
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

verifyIndex();
