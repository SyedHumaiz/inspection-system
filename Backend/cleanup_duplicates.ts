import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './src/config/database';
import ReportReviewRequest from './src/models/ReportReviewRequest';

dotenv.config();

async function cleanup() {
  try {
    await connectDB();
    
    console.log('\n=== Cleaning up duplicate review requests ===\n');
    
    // Get all report+manager combinations
    const duplicates = await ReportReviewRequest.aggregate([
      {
        $group: {
          _id: { reportId: '$reportId', managerId: '$managerId' },
          count: { $sum: 1 },
          ids: { $push: '$_id' },
          createdAts: { $push: '$createdAt' }
        }
      },
      {
        $match: { count: { $gt: 1 } }
      }
    ]);
    
    console.log(`Found ${duplicates.length} duplicate groups\n`);
    
    let totalDeleted = 0;
    
    for (const dup of duplicates) {
      console.log(`📋 Report ${dup._id.reportId} - Manager ${dup._id.managerId}:`);
      console.log(`   ${dup.count} records found`);
      
      // Sort by creation date and keep the oldest
      const sorted = dup.ids
        .map((id: any, idx: number) => ({ id, createdAt: dup.createdAts[idx] }))
        .sort((a: any, b: any) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      
      const keepId = sorted[0].id;
      const deleteIds = sorted.slice(1).map((s: any) => s.id);
      
      console.log(`   Keeping oldest: ${keepId}`);
      console.log(`   Deleting: ${deleteIds.join(', ')}`);
      
      // Delete the newer duplicates
      const result = await ReportReviewRequest.deleteMany({ _id: { $in: deleteIds } });
      console.log(`   Deleted: ${result.deletedCount}`);
      
      totalDeleted += result.deletedCount;
    }
    
    console.log(`\n✅ Cleanup complete! Deleted ${totalDeleted} duplicate records\n`);
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

cleanup();
