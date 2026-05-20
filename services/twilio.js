const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_ACCOUNT_SID,
  process.env.TWILIO_AUTH_TOKEN
);

async function sendLeadSMS(lead) {
  const scoreLabel = { Hot: 'HOT', Warm: 'WARM', Cold: 'COLD' }[lead.score] ?? 'PENDING';
  const bookingLine = lead.booking_status ? `\nBooking: ${lead.booking_status}` : '';

  const body = [
    `[Scout] New Lead — ${scoreLabel}`,
    `Name: ${lead.name}`,
    `Phone: ${lead.phone}`,
    `Case: ${lead.case_type || 'Unknown'}`,
    `Score: ${lead.score || 'Pending'}${bookingLine}`,
  ].join('\n');

  await client.messages.create({
    body,
    from: process.env.TWILIO_FROM_NUMBER,
    to: process.env.ATTORNEY_PHONE_NUMBER,
  });
}

module.exports = { sendLeadSMS };
