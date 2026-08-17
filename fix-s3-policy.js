require('dotenv').config();
const { S3Client, PutBucketPolicyCommand, DeletePublicAccessBlockCommand } = require('@aws-sdk/client-s3');

async function fixS3() {
  try {
    const s3 = new S3Client({
      region: process.env.AWS_REGION,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
      },
    });

    const bucket = process.env.AWS_S3_BUCKET;

    console.log(`Fixing permissions for bucket: ${bucket}...`);

    // 1. Delete Public Access Block to allow public policies
    console.log('Removing Block Public Access settings...');
    try {
      await s3.send(new DeletePublicAccessBlockCommand({ Bucket: bucket }));
      console.log('Successfully removed Block Public Access.');
    } catch (err) {
      console.log('Could not remove Block Public Access (might already be disabled):', err.message);
    }

    // 2. Apply Public Read Bucket Policy
    console.log('Applying public read bucket policy...');
    const policy = {
      Version: '2012-10-17',
      Statement: [
        {
          Sid: 'PublicReadGetObject',
          Effect: 'Allow',
          Principal: '*',
          Action: 's3:GetObject',
          Resource: `arn:aws:s3:::${bucket}/*`
        }
      ]
    };

    await s3.send(new PutBucketPolicyCommand({
      Bucket: bucket,
      Policy: JSON.stringify(policy)
    }));

    console.log('Successfully applied public read bucket policy!');
    console.log('All images in the bucket are now publicly viewable.');

  } catch (err) {
    console.error('Error fixing S3:', err);
  }
}

fixS3();
