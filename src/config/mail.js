// const nodemailer = require('nodemailer');
// const aws = require('aws-sdk');
import nodemailer from "nodemailer";
import aws from 'aws-sdk'

export const emailConfig = async () => {
  return nodemailer.createTransport({
    SES: new aws.SES({
      apiVersion: "2010-12-01",
      region: "eu-west-1", 
      accessKeyId: process.env.AWS_MAIL,
      secretAccessKey: process.env.AWS_MAIL_SECRET
    }),
  });
};
