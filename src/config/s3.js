const { S3Client } = require('@aws-sdk/client-s3');
const multer = require('multer');
const multerS3 = require('multer-s3');
const path = require('path');
const { v4: uuidv4 } = require('uuid');

const s3Client = new S3Client({
  region: process.env.AWS_REGION,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID,
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,
  },
});

const createUploader = (folder) => {
  return multer({
    storage: multerS3({
      s3: s3Client,
      bucket: process.env.AWS_S3_BUCKET,
      contentType: multerS3.AUTO_CONTENT_TYPE,
      key: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, `${folder}/${uuidv4()}${ext}`);
      },
    }),
    limits: { fileSize: 50 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
      const allowedImages = /jpeg|jpg|png|webp/;
      const allowedVideos = /mp4|mov|avi|webm/;
      const allowedDocs = /pdf|doc|docx/;
      const ext = path.extname(file.originalname).toLowerCase().slice(1);

      if (allowedImages.test(ext) || allowedVideos.test(ext) || allowedDocs.test(ext)) {
        cb(null, true);
      } else {
        cb(new Error('Invalid file type'), false);
      }
    },
  });
};

const uploadPropertyImages = createUploader('properties/images');
const uploadPropertyVideos = createUploader('properties/videos');
const uploadDocuments = createUploader('documents');
const uploadProfileImages = createUploader('profiles');
const uploadVendorPortfolio = createUploader('vendors/portfolio');
const uploadProjectMedia = createUploader('projects/media');
const uploadMagazineImages = createUploader('magazine');
const uploadFloorPlans = createUploader('properties/floorplans');
const uploadBrochures = createUploader('projects/brochures');

module.exports = {
  s3Client,
  uploadPropertyImages,
  uploadPropertyVideos,
  uploadDocuments,
  uploadProfileImages,
  uploadVendorPortfolio,
  uploadProjectMedia,
  uploadMagazineImages,
  uploadFloorPlans,
  uploadBrochures,
};
