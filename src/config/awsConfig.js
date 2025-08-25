import AWS from "aws-sdk";

const S3Config = new AWS.S3({
  accessKeyId: process.env.AWS_ACCESS_KEY_ID,         
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY,  
  region: process.env.AWS_DEFAULT_REGION || "us-east-1",      
});

export default S3Config;
