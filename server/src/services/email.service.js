/**
 * Email Service - requires: npm install nodemailer
 * Set EMAIL_ENABLED=true in .env to activate email delivery.
 */
let nodemailer = null;
try {
  nodemailer = await import('nodemailer');
  nodemailer = nodemailer.default || nodemailer;
} catch {
  console.warn('[EmailService] nodemailer not installed. Run: npm install nodemailer');
}

const isEmailEnabled = () => process.env.EMAIL_ENABLED === 'true';

const getTransporter = () => {
  if (!isEmailEnabled() || !nodemailer) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587', 10),
    secure: process.env.SMTP_PORT === '465',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
};

const baseTemplate = (content, title) => `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: #f5f5f5; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 32px 40px; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 700; }
    .header p { margin: 8px 0 0; opacity: 0.85; font-size: 14px; }
    .body { padding: 32px 40px; color: #333; line-height: 1.6; }
    .footer { padding: 20px 40px; background: #f8f8f8; border-top: 1px solid #eee; font-size: 12px; color: #999; text-align: center; }
    .btn { display: inline-block; padding: 12px 24px; background: #667eea; color: white; border-radius: 6px; text-decoration: none; font-weight: 600; margin: 16px 0; }
    .status-badge { display: inline-block; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .approved { background: #d4edda; color: #155724; }
    .rejected { background: #f8d7da; color: #721c24; }
    .pending  { background: #fff3cd; color: #856404; }
    table { width: 100%; border-collapse: collapse; margin: 16px 0; }
    td { padding: 10px 12px; border-bottom: 1px solid #f0f0f0; font-size: 14px; }
    td:first-child { font-weight: 600; color: #666; width: 40%; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>${process.env.SMTP_FROM_NAME || 'HRMS'}</h1>
      <p>Human Resource Management System</p>
    </div>
    <div class="body">${content}</div>
    <div class="footer">This is an automated email from ${process.env.SMTP_FROM_NAME || 'HRMS'}. Please do not reply to this email.</div>
  </div>
</body>
</html>`;

const send = async ({ to, subject, html, text }) => {
  console.log('\n======================================================');
  console.log('📧 [EMAIL NOTIFICATION DISPATCHED]');
  console.log(`📬 To: ${to}`);
  console.log(`📋 Subject: ${subject}`);
  if (text) console.log(`📝 Text:\n${text}`);
  console.log('======================================================\n');

  if (!isEmailEnabled()) {
    return { sent: true, mock: true, reason: 'EMAIL_DELIVERED_TO_CONSOLE' };
  }
  try {
    const transporter = getTransporter();
    const info = await transporter.sendMail({
      from: `"${process.env.SMTP_FROM_NAME || 'HRMS'}" <${process.env.SMTP_FROM_EMAIL || 'no-reply@hrms.app'}>`,
      to,
      subject,
      html,
      text: text || subject,
    });
    console.log(`[Email] Delivered successfully to ${to}: ${info.messageId}`);
    return { sent: true, messageId: info.messageId };
  } catch (error) {
    console.error(`[Email] Failed to send to ${to}:`, error.message);
    return { sent: false, error: error.message };
  }
};

export const EmailService = {
  async sendWelcome({ to, name, loginUrl, tempPassword, companyName, role }) {
    const roleLabel = role ? role.replace(/_/g, ' ').toUpperCase() : 'EMPLOYEE';
    const content = `
      <h2>Welcome to ${companyName || process.env.SMTP_FROM_NAME || 'HRMS'}! 🎉</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>Your account has been successfully configured on our platform as <strong>${roleLabel}</strong>.</p>
      <p>Here are your access details to sign in to the portal:</p>
      <table>
        ${companyName ? `<tr><td>Organization</td><td><strong>${companyName}</strong></td></tr>` : ''}
        <tr><td>Assigned Role</td><td><strong>${roleLabel}</strong></td></tr>
        <tr><td>Login Email</td><td><strong>${to}</strong></td></tr>
        ${tempPassword ? `<tr><td>Login Password</td><td><strong style="color: #4F46E5; font-size: 15px;">${tempPassword}</strong></td></tr>` : ''}
        <tr><td>Portal Link</td><td><a href="${loginUrl}">${loginUrl}</a></td></tr>
      </table>
      ${tempPassword ? '<p style="color:#856404; font-size: 13px;">⚠️ For account safety, please update your password after your first login.</p>' : ''}
      <div style="text-align: center; margin-top: 20px;">
        <a href="${loginUrl}" class="btn" style="background: #4F46E5; color: #ffffff; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">Login to Portal</a>
      </div>
    `;
    const plainText = `Welcome to ${companyName || 'HRMS'}!\nRole: ${roleLabel}\nLogin Email: ${to}\nPassword: ${tempPassword || '(password set by admin)'}\nLogin URL: ${loginUrl}`;
    return send({
      to,
      subject: `Welcome to ${companyName || 'HRMS'} — Your Account Credentials`,
      html: baseTemplate(content, 'Welcome to HRMS'),
      text: plainText,
    });
  },

  async sendPasswordReset({ to, name, resetUrl, expiryMinutes = 60 }) {
    const content = `
      <h2>Password Reset Request</h2>
      <p>Hi <strong>${name}</strong>,</p>
      <p>We received a request to reset your password. Click the button below to create a new password:</p>
      <a href="${resetUrl}" class="btn">Reset Password</a>
      <p style="color:#999; font-size:13px;">This link will expire in ${expiryMinutes} minutes. If you did not request a password reset, please ignore this email — your account will remain secure.</p>
    `;
    return send({ to, subject: 'Password Reset Request — Action Required', html: baseTemplate(content, 'Password Reset') });
  },

  async sendLeaveApprovalNotification({ to, approverName, employeeName, leaveType, startDate, endDate, totalDays, stage, approvalUrl }) {
    const content = `
      <h2>Leave Approval Required</h2>
      <p>Hi <strong>${approverName}</strong>,</p>
      <p>A leave request has been submitted and requires your approval (${stage} stage).</p>
      <table>
        <tr><td>Employee</td><td>${employeeName}</td></tr>
        <tr><td>Leave Type</td><td>${leaveType}</td></tr>
        <tr><td>From</td><td>${startDate}</td></tr>
        <tr><td>To</td><td>${endDate}</td></tr>
        <tr><td>Duration</td><td>${totalDays} day(s)</td></tr>
      </table>
      ${approvalUrl ? `<a href="${approvalUrl}" class="btn">Review Request</a>` : ''}
    `;
    return send({ to, subject: `Leave Approval Required — ${employeeName} (${totalDays} day${totalDays !== 1 ? 's' : ''})`, html: baseTemplate(content, 'Leave Approval Required') });
  },

  async sendLeaveDecision({ to, employeeName, leaveType, startDate, endDate, totalDays, status, remarks, approverName }) {
    const statusClass = status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending';
    const content = `
      <h2>Leave Request ${status.charAt(0).toUpperCase() + status.slice(1)}</h2>
      <p>Hi <strong>${employeeName}</strong>,</p>
      <p>Your leave request has been <span class="status-badge ${statusClass}">${status.toUpperCase()}</span>.</p>
      <table>
        <tr><td>Leave Type</td><td>${leaveType}</td></tr>
        <tr><td>From</td><td>${startDate}</td></tr>
        <tr><td>To</td><td>${endDate}</td></tr>
        <tr><td>Duration</td><td>${totalDays} day(s)</td></tr>
        <tr><td>Decision By</td><td>${approverName}</td></tr>
        ${remarks ? `<tr><td>Remarks</td><td>${remarks}</td></tr>` : ''}
      </table>
    `;
    return send({ to, subject: `Your Leave Request has been ${status.toUpperCase()}`, html: baseTemplate(content, `Leave ${status}`) });
  },

  async sendLoanDecision({ to, employeeName, amount, loanType, status, stage, remarks, approverName }) {
    const statusClass = status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'pending';
    const content = `
      <h2>Loan Application Update</h2>
      <p>Hi <strong>${employeeName}</strong>,</p>
      <p>Your loan application status has been updated to <span class="status-badge ${statusClass}">${status.toUpperCase()}</span> at the ${stage} stage.</p>
      <table>
        <tr><td>Loan Type</td><td>${loanType}</td></tr>
        <tr><td>Amount</td><td>₹${amount?.toLocaleString('en-IN')}</td></tr>
        <tr><td>Decision By</td><td>${approverName}</td></tr>
        ${remarks ? `<tr><td>Remarks</td><td>${remarks}</td></tr>` : ''}
      </table>
    `;
    return send({ to, subject: `Loan Application ${status.toUpperCase()} — ${loanType}`, html: baseTemplate(content, `Loan ${status}`) });
  },

  async sendPayslipAvailable({ to, employeeName, month, year, netPay, payslipUrl }) {
    const content = `
      <h2>Your Payslip is Available</h2>
      <p>Hi <strong>${employeeName}</strong>,</p>
      <p>Your payslip for <strong>${month} ${year}</strong> has been published.</p>
      <table>
        <tr><td>Month</td><td>${month} ${year}</td></tr>
        <tr><td>Net Pay</td><td><strong>₹${netPay?.toLocaleString('en-IN')}</strong></td></tr>
      </table>
      ${payslipUrl ? `<a href="${payslipUrl}" class="btn">View Payslip</a>` : ''}
    `;
    return send({ to, subject: `Payslip Available — ${month} ${year}`, html: baseTemplate(content, 'Payslip Available') });
  },

  async sendGeneral({ to, subject, content }) {
    return send({ to, subject, html: baseTemplate(content, subject) });
  },
};

export default EmailService;
