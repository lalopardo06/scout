const { google } = require('googleapis');

function getCalendarClient() {
  const auth = new google.auth.GoogleAuth({
    keyFile: process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE,
    scopes: ['https://www.googleapis.com/auth/calendar'],
  });
  return google.calendar({ version: 'v3', auth });
}

function getNextBusinessDay9AM() {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + 1);
  }
  date.setHours(9, 0, 0, 0);
  return date;
}

async function bookConsultation(lead) {
  const calendar = getCalendarClient();
  const start = getNextBusinessDay9AM();
  const end = new Date(start.getTime() + 30 * 60 * 1000);
  const tz = process.env.TIMEZONE || 'America/New_York';

  const event = {
    summary: `PI Consultation — ${lead.name}`,
    description: [
      `Score: ${lead.score}`,
      `Case Type: ${lead.case_type || 'Unknown'}`,
      `Phone: ${lead.phone}`,
      `Email: ${lead.email || 'N/A'}`,
      `Source: ${lead.source || 'Unknown'}`,
    ].join('\n'),
    start: { dateTime: start.toISOString(), timeZone: tz },
    end: { dateTime: end.toISOString(), timeZone: tz },
    attendees: lead.email ? [{ email: lead.email }] : [],
    reminders: {
      useDefault: false,
      overrides: [
        { method: 'email', minutes: 24 * 60 },
        { method: 'popup', minutes: 30 },
      ],
    },
  };

  const { data } = await calendar.events.insert({
    calendarId: process.env.GOOGLE_CALENDAR_ID || 'primary',
    resource: event,
    sendUpdates: 'all',
  });

  return data;
}

module.exports = { bookConsultation };
