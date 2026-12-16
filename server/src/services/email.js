import nodemailer from 'nodemailer';

export async function sendRentalConfirmation(user, order) {
  const rows = order.books
    .map(book => `${book.title} — ${book.format} × ${book.quantity} = LKR ${(book.unitFee * book.quantity).toFixed(2)}`)
    .join('\n');
  const text = [
    `Hi ${user.name},`,
    '',
    'Your rental is confirmed.',
    '',
    rows,
    '',
    `Order ID: ${order._id}`,
    `Rental date: ${order.orderDate.toLocaleDateString()}`,
    `Due date: ${order.dueDate.toLocaleDateString()}`,
    `Total fee: LKR ${order.totalFee.toFixed(2)}`,
    '',
    'Thank you for using the library.',
  ].join('\n');

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log(`Email preview for ${user.email}:\n${text}`);
    return { sent: false, reason: 'SMTP is not configured; the confirmation was printed in the server console.' };
  }

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to: user.email,
    subject: `Rental confirmed — order ${order._id}`,
    text,
  });
  return { sent: true };
}
