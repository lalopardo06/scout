const express = require('express');
const router = express.Router();
const { saveLead, updateLead } = require('../services/supabase');
const { initiateCall } = require('../services/vapi');

router.post('/', async (req, res) => {
  const { name, phone, email, case_type, source } = req.body;

  if (!name || !phone) {
    return res.status(400).json({ error: 'name and phone are required' });
  }

  // Validate phone is E.164-ish before passing to VAPI
  const e164 = /^\+?[1-9]\d{7,14}$/.test(phone.replace(/[\s\-().]/g, ''));
  if (!e164) {
    return res.status(400).json({ error: 'phone must be a valid number' });
  }

  let lead;
  try {
    lead = await saveLead({ name, phone, email, case_type, source });
  } catch (err) {
    console.error('[lead] supabase save failed:', err.message);
    return res.status(500).json({ error: 'Failed to save lead' });
  }

  // Respond immediately — VAPI call is fire-and-update
  res.status(202).json({ id: lead.id, message: 'Lead received. Qualification call initiated.' });

  initiateCall(lead)
    .then((call) => updateLead(lead.id, { call_id: call.id, call_status: 'initiated' }))
    .catch((err) => {
      console.error(`[lead] VAPI call failed for lead ${lead.id}:`, err.message);
      updateLead(lead.id, { call_status: 'call_failed' }).catch(() => {});
    });
});

module.exports = router;
