const mongoose = require('mongoose');
mongoose.connect('mongodb://localhost:27017/inspection-system').then(async () => {
  const result = await mongoose.connection.db.collection('users').updateMany(
    { role: { $exists: false } },
    { $set: { role: 'user' } }
  );
  console.log('Fixed users:', result.modifiedCount);
  await mongoose.disconnect();
}).catch(console.error);
