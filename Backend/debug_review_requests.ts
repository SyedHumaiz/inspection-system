import mongoose from 'mongoose';
import dotenv from 'dotenv';
import connectDB from './src/config/database';
import ReportReviewRequest from './src/models/ReportReviewRequest';
import InspectionReport from './src/models/InspectionReport';

dotenv.config();

async function debug() {
  try {
    await connectDB();
    
    console.log('\n=== Debugging Review Requests ===\n');
    
    // Get all pending reports
    const pendingReports = await InspectionReport.find({ status: 'pending' }).lean();
    console.log(`Total pending reports: ${pendingReports.length}`);
    
    for (const report of pendingReports) {
      console.log(`\n📋 Report: ${report.IRNumber} (ID: ${report._id})`);
      
      // Get all review requests for this report
      const reviewRequests = await ReportReviewRequest.find({ 
        reportId: report._id 
      }).lean();
      
      console.log(`   Total review requests for this report: ${reviewRequests.length}`);
      
      // Group by managerId to see if there are duplicates
      const byManager: any = {};
      for (const req of reviewRequests) {
        const managerId = req.managerId.toString();
        if (!byManager[managerId]) {
          byManager[managerId] = [];
        }
        byManager[managerId].push(req._id.toString());
      }
      
      for (const [managerId, ids] of Object.entries(byManager)) {
        const idArray = ids as string[];
        if (idArray.length > 1) {
          console.log(`   ⚠️  Manager ${managerId} has ${idArray.length} requests (DUPLICATE!)`);
          console.log(`       IDs: ${idArray.join(', ')}`);
        } else {
          console.log(`   ✓ Manager ${managerId} has 1 request`);
        }
      }
    }
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

debug();
