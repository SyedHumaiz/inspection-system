import axios from 'axios';

const testLogin = async () => {
  try {
    console.log('\n========== TESTING LOGIN ENDPOINT ==========\n');
    
    const testCases = [
      {
        name: 'Valid Admin Login',
        email: 'admin@example.com',
        password: 'admin123'
      },
      {
        name: 'Invalid Email Format',
        email: 'not-an-email',
        password: 'password123'
      },
      {
        name: 'Short Password',
        email: 'test@example.com',
        password: '12345'
      },
      {
        name: 'Empty Email',
        email: '',
        password: 'password123'
      },
    ];

    for (const testCase of testCases) {
      console.log(`\n➤ Test: ${testCase.name}`);
      console.log(`  Sending: { email: "${testCase.email}", password: "${testCase.password}" }`);
      
      try {
        const response = await axios.post('http://localhost:5000/api/auth/login', {
          email: testCase.email,
          password: testCase.password
        }, {
          headers: {
            'Content-Type': 'application/json'
          }
        });
        
        console.log(`  ✅ Success: ${response.status}`);
        console.log(`  Response:`, JSON.stringify(response.data, null, 2));
      } catch (error: any) {
        console.log(`  ❌ Error: ${error.response?.status || error.code}`);
        console.log(`  Message:`, error.response?.data?.message);
        if (error.response?.data?.errors) {
          console.log(`  Validation Errors:`, error.response.data.errors);
        }
      }
    }
    
    console.log('\n========== TEST COMPLETE ==========\n');
  } catch (error) {
    console.error('Test setup error:', error);
  }
};

testLogin();
