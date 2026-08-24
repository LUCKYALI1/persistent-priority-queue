const PersistentPriorityQueue = require('./module');

async function testQueue() {
  const queue = new PersistentPriorityQueue({
    host: process.env.DB_HOST || 'localhost',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASS || 'postgres',
    database: process.env.DB_NAME || 'postgres',
    port: 5432,
  });

  await queue.initialize();
  console.log('--- Priority Queue Initialized ---');

  console.log('Is Queue Empty?:', await queue.is_empty());

  // Insert test tasks
  await queue.insert('job-1', 10, { title: 'Background cleanup' });
  await queue.insert('job-2', 1, { title: 'Send OTP SMS' });
  await queue.insert('job-3', 5, { title: 'Process PDF Export' });

  // Peek test
  const peekItem = await queue.peek();
  console.log('Peek Min Item:', peekItem.id, 'Priority:', peekItem.priority);

  // Update test
  await queue.update('job-1', 0); // Give job-1 highest priority
  console.log('Updated job-1 priority to 0');

  // Extract Min
  const minItem = await queue.extract_min();
  console.log('Extracted Min:', minItem.id, 'Priority:', minItem.priority);

  // Extract Max
  const maxItem = await queue.extract_max();
  console.log('Extracted Max:', maxItem.id, 'Priority:', maxItem.priority);

  // Delete test
  await queue.delete('job-2');
  console.log('Deleted job-2');

  console.log('Is Queue Empty?:', await queue.is_empty());

  await queue.close();
}

testQueue().catch(console.error);