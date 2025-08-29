import * as MailModel from '../../config/mail.js';


export const sendEmail = async (subject, from, to, cc, bcc, html) => {
  try {
    const transporter = await MailModel.emailConfig();
    const info = await transporter.sendMail({
      from: from, // sender address
      to: to,
      bcc: bcc,
      cc: cc,
      subject: subject, // Subject line
      html: html,
    });
    return info;
  } catch (err) {
    console.log('-err', err);
    throw err;
  }
};
