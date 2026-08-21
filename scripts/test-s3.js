require('dotenv').config();
const { S3Client, ListBucketsCommand } = require('@aws-sdk/client-s3');

async function testS3() {
  console.log('Testing S3 Credentials...');
  console.log('Region:', process.env.AWS_REGION);
  console.log('Bucket:', process.env.AWS_S3_BUCKET);
  console.log('Access Key ID:', process.env.AWS_ACCESS_KEY_ID ? '***' + process.env.AWS_ACCESS_KEY_ID.slice(-4) : 'MISSING');
  console.log('Secret Key:', process.env.AWS_SECRET_ACCESS_KEY ? '***' + process.env.AWS_SECRET_ACCESS_KEY.slice(-4) : 'MISSING');

  if (!process.env.AWS_ACCESS_KEY_ID || !process.env.AWS_SECRET_ACCESS_KEY) {
    console.error('\n❌ ERROR: Missing AWS credentials in .env file!');
    process.exit(1);
  }

  const s3Client = new S3Client({
    region: process.env.AWS_REGION || 'ap-south-1',
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
    },
  });

  try {
    // Attempt to list buckets as a simple authentication test
    const command = new ListBucketsCommand({});
    const response = await s3Client.send(command);
    
    console.log('\n✅ SUCCESS: Credentials are valid!');
    console.log(`Found ${response.Buckets.length} buckets.`);
    
    // Check if the specified bucket exists in the list
    const targetBucket = process.env.AWS_S3_BUCKET;
    if (targetBucket) {
      const bucketExists = response.Buckets.some(b => b.Name === targetBucket);
      if (bucketExists) {
        console.log(`✅ SUCCESS: Target bucket '${targetBucket}' found and accessible.`);
      } else {
        console.log(`⚠️ WARNING: Target bucket '${targetBucket}' was not found in your account.`);
      }
    }
  } catch (error) {
    console.error('\n❌ ERROR: AWS S3 Authentication Failed!');
    console.error('Error Name:', error.name);
    console.error('Error Message:', error.message);
    if (error.name === 'SignatureDoesNotMatch') {
      console.error('\n💡 HINT: Your Secret Access Key is incorrect or has extra spaces. Generate a new key in AWS IAM.');
    } else if (error.name === 'InvalidAccessKeyId') {
      console.error('\n💡 HINT: Your Access Key ID is incorrect.');
    }
  }
}

testS3();
