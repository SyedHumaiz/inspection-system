import mongoose from 'mongoose';
import ReportReviewRequest from './src/models/ReportReviewRequest';
require('dotenv').config();

async function check() {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/inspection-system');
    const allRequests = await ReportReviewRequest.find().lean();
    console.log('Total ReportReviewRequests in DB:', allRequests.length);
    
    // Group by reportId and managerId
    const grouped = new Map();
    allRequests.forEach(req => {
      const key = `${req.reportId}-${req.managerId}`;
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key).push(req);
    });
    
    console.log('\nGrouped by reportId+managerId:');
    let duplicateCount = 0;
    grouped.forEach((reqs: any[], key: string) => {
      if (reqs.length > 1) {
        duplicateCount++;
        console.log(`${key}: ${reqs.length} requests (DUPLICATE!)`);
        reqs.forEach((r: any, idx: number) => {
          console.log(`  [${idx}] ID: ${r._id}, Status: ${r.status}, Created: ${r.createdAt}`);
        });
      }
    });
    
    console.log(`\nTotal duplicate groups: ${duplicateCount}`);
    console.log('Unique report-manager combinations:', grouped.size);
    
    mongoose.connection.close();
  } catch (err) {
    console.error('Error:', err);
  }
}
check();
