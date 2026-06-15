const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

/**
 * Send an appeal status update email
 * @param {string} to - Recipient email
 * @param {'approved'|'rejected'} status
 * @param {'seller'|'buyer'} role
 * @param {object} details - { phoneName, requestedPrice, listedPrice, adminNote }
 */
async function sendAppealUpdate(to, status, role, details) {
  const { phoneName, requestedPrice, listedPrice, adminNote } = details;

  const isApproved = status === 'approved';
  const subject = isApproved
    ? `✅ Your price appeal was approved — ${phoneName}`
    : `❌ Your price appeal was rejected — ${phoneName}`;

  const roleText = role === 'seller'
    ? `Your listing for <strong>${phoneName}</strong>`
    : `Your price appeal for <strong>${phoneName}</strong>`;

  const priceInfo = isApproved
    ? `<p>The phone will now be listed at <strong>₹${listedPrice?.toLocaleString('en-IN')}</strong>.</p>`
    : `<p>The phone remains listed at <strong>₹${listedPrice?.toLocaleString('en-IN')}</strong>.</p>`;

  const html = `
    <div style="font-family: Inter, sans-serif; max-width: 520px; margin: 0 auto; background: #0e0e10; color: #f4f4f5; padding: 32px; border-radius: 16px; border: 1px solid #27272a;">
      <div style="text-align:center; margin-bottom: 28px;">
        <span style="font-size: 40px;">${isApproved ? '✅' : '❌'}</span>
        <h2 style="margin: 12px 0 4px; font-size: 22px; color: ${isApproved ? '#34d399' : '#ef4444'};">
          Appeal ${isApproved ? 'Approved' : 'Rejected'}
        </h2>
      </div>

      <p style="color: #a1a1aa;">Hi there,</p>
      <p>${roleText} has been <strong style="color: ${isApproved ? '#34d399' : '#ef4444'};">${status}</strong> by the Xchange team.</p>

      <div style="background: #18181b; border: 1px solid #27272a; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p style="margin:0 0 8px;"><strong>Phone:</strong> ${phoneName}</p>
        <p style="margin:0 0 8px;"><strong>Your requested price:</strong> ₹${requestedPrice?.toLocaleString('en-IN')}</p>
        ${priceInfo}
        ${adminNote ? `<p style="margin:8px 0 0;"><strong>Note from team:</strong> ${adminNote}</p>` : ''}
      </div>

      <p style="color: #a1a1aa; font-size: 13px; text-align:center; margin-top: 28px;">
        — Xchange Team
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Xchange" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
}

/**
 * Send admin notification about a new appeal
 */
async function sendAdminAlert(role, details) {
  const { phoneName, userEmail, requestedPrice, currentPrice } = details;
  const subject = `🔔 New ${role} appeal — ${phoneName}`;
  const html = `
    <div style="font-family: Inter, sans-serif; max-width: 520px; margin: 0 auto; background: #0e0e10; color: #f4f4f5; padding: 32px; border-radius: 16px; border: 1px solid #27272a;">
      <h2 style="color: #8b5cf6;">New ${role} price appeal</h2>
      <p><strong>Phone:</strong> ${phoneName}</p>
      <p><strong>${role === 'seller' ? 'Seller' : 'Buyer'} email:</strong> ${userEmail}</p>
      <p><strong>Current listed price:</strong> ₹${currentPrice?.toLocaleString('en-IN')}</p>
      <p><strong>Requested price:</strong> ₹${requestedPrice?.toLocaleString('en-IN')}</p>
      <p style="margin-top:20px;">
        <a href="http://localhost:5173/admin" style="background: #7c3aed; color: #fff; padding: 12px 24px; border-radius: 8px; text-decoration: none;">
          Review in Admin Dashboard →
        </a>
      </p>
    </div>
  `;

  await transporter.sendMail({
    from: `"Xchange" <${process.env.EMAIL_USER}>`,
    to: process.env.ADMIN_EMAIL,
    subject,
    html,
  });
}

module.exports = { sendAppealUpdate, sendAdminAlert };
