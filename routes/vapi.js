const express = require('express');
const router = express.Router();
const { getLeadById, updateLead } = require('../services/supabase');
const { sendLeadSMS } = require('../services/twilio');
const { bookConsultation } = require('../services/calendar');

router.post('/webhook', async (req, res) => {
  // Acknowledge VAPI immediately; process async
  res.sendStatus(200);

  const { message } = req.body;

  if (!message || message.type !== 'end-of-call-report') return;

  const { call, transcript, analysis } = message;
  const leadId = call?.metadata?.leadId;

  if (!leadId) {
    console.warn('[vapi] webhook received without leadId in metadata');
    return;
  }

  try {
    const structuredData = analysis?.structuredData ?? {};
    const score = scoreLead(structuredData);

    const updates = {
      call_status: 'completed',
      transcript: transcript ?? null,
      structured_data: structuredData,
      score,
    };

    if (score === 'Hot') {
      try {
        const lead = await getLeadById(leadId);
        const event = await bookConsultation({ ...lead, score });
        updates.booking_status = `Booked: ${new Date(event.start.dateTime).toLocaleString('en-US', { timeZone: process.env.TIMEZONE || 'America/New_York' })}`;
        updates.calendar_event_id = event.id;
        console.log(`[vapi] calendar booking created for lead ${leadId}: ${event.id}`);
      } catch (err) {
        console.error(`[vapi] calendar booking failed for lead ${leadId}:`, err.message);
        updates.booking_status = 'booking_failed';
      }
    }

    const updatedLead = await updateLead(leadId, updates);
    console.log(`[vapi] lead ${leadId} scored: ${score}`);

    try {
      await sendLeadSMS(updatedLead);
    } catch (err) {
      console.error(`[vapi] SMS failed for lead ${leadId}:`, err.message);
    }
  } catch (err) {
    console.error(`[vapi] webhook processing error for lead ${leadId}:`, err.message);
  }
});

function scoreLead(data) {
  if (!data || typeof data !== 'object') return 'Cold';

  const { currently_represented, medical_treatment, fault_party, willing_to_proceed } = data;

  // Hard disqualifier: already has an attorney
  if (currently_represented === true) return 'Cold';

  const otherAtFault = fault_party === 'other_party';
  const hasTreatment = medical_treatment === true;
  const isWilling = willing_to_proceed !== false;

  // Hot: all strong signals present
  if (hasTreatment && otherAtFault && isWilling) return 'Hot';

  // Warm: at least one qualifying signal
  if (hasTreatment || otherAtFault) return 'Warm';

  return 'Cold';
}

module.exports = router;
