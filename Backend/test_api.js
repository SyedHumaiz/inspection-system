const axios = require('axios');

async function testEndpoint() {
  try {
    // Test without auth first
    const response = await axios.get('http://localhost:5000/api/admin/managers/69c3c81702d071854e874a9d/projects');
    console.log('Response:', response.data);
  } catch (error) {
    console.log('Error:', error.response?.status, error.response?.data);
  }
}

testEndpoint();