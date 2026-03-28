import axios from 'axios';

// Test the updateReport endpoint
async function testUpdateReport() {
  try {
    console.log('Starting update report test...');
    
    // This requires an actual report ID and JWT token from a logged-in session
    const reportId = 'test-report-id'; // Replace with actual ID
    const token = 'test-token'; // Replace with actual token
    
    const testData = {
      title: 'Test Report Update',
      description: 'Test description',
      plotNo: 'P1',
      towerName: 'Tower A',
      contractorName: 'Contractor Inc',
      clientName: 'Client LLC',
      drawingRef: 'DR-001',
      levelStage: 'Level 1',
      consultantName: 'Consultant Pro',
      consultantRep: 'Rep Name',
      consultantCell: '1234567890',
      remarks: 'Test remarks',
      inspectionDate: '2026-03-28',
      towerId: 'test-tower-id', // Extra field
      status: 'submitted' // Extra field
    };
    
    console.log('Sending PUT request with data:', testData);
    
    const response = await axios.put('http://localhost:5000/api/user/reports/' + reportId, testData, {
      headers: {
        'Cookie': `token=${token}`,
        'Content-Type': 'application/json'
      }
    });
    
    console.log('✅ Success! Response:', response.data);
  } catch (error: any) {
    console.error('❌ Error:', {
      status: error.response?.status,
      message: error.response?.data?.message,
      error: error.response?.data?.error,
      stack: error.response?.data?.stack,
      fullError: error.message
    });
  }
}

testUpdateReport();
