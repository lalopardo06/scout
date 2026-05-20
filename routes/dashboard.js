const express = require('express');
const router = express.Router();
const { getAllLeads } = require('../services/supabase');

router.get('/', async (req, res) => {
  try {
    const leads = await getAllLeads();
    res.send(buildHTML(leads));
  } catch (err) {
    console.error('[dashboard] error:', err.message);
    res.status(500).send('<p style="font-family:sans-serif;padding:40px">Error loading dashboard. Check server logs.</p>');
  }
});

function buildHTML(leads) {
  const total = leads.length;
  const hot = leads.filter((l) => l.score === 'Hot').length;
  const warm = leads.filter((l) => l.score === 'Warm').length;
  const cold = leads.filter((l) => l.score === 'Cold').length;
  const booked = leads.filter((l) => l.booking_status?.startsWith('Booked')).length;

  const scoreChip = (score) => {
    const colors = { Hot: '#ef4444', Warm: '#f97316', Cold: '#3b82f6' };
    const color = colors[score];
    if (!color) return `<span style="color:#94a3b8">Pending</span>`;
    return `<span style="background:${color};color:#fff;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600">${e(score)}</span>`;
  };

  const statusChip = (status) => {
    if (!status) return '<span style="color:#94a3b8">—</span>';
    if (status.startsWith('Booked'))
      return `<span style="background:#10b981;color:#fff;padding:2px 10px;border-radius:99px;font-size:12px;font-weight:600">${e(status)}</span>`;
    if (status === 'booking_failed')
      return `<span style="background:#fca5a5;color:#7f1d1d;padding:2px 10px;border-radius:99px;font-size:12px">Failed</span>`;
    return `<span style="color:#64748b;font-size:13px">${e(status)}</span>`;
  };

  const callStatusChip = (status) => {
    const map = {
      pending: ['#f1f5f9', '#64748b'],
      initiated: ['#dbeafe', '#1d4ed8'],
      completed: ['#dcfce7', '#15803d'],
      call_failed: ['#fee2e2', '#991b1b'],
    };
    const [bg, fg] = map[status] ?? ['#f1f5f9', '#64748b'];
    return `<span style="background:${bg};color:${fg};padding:2px 8px;border-radius:99px;font-size:12px">${e(status ?? 'pending')}</span>`;
  };

  const rows = leads.length
    ? leads
        .map(
          (lead) => `
    <tr>
      <td>${e(lead.name)}</td>
      <td><a href="tel:${e(lead.phone)}" style="color:#3b82f6;text-decoration:none">${e(lead.phone)}</a></td>
      <td style="color:#64748b">${e(lead.email || '—')}</td>
      <td>${e(lead.case_type || '—')}</td>
      <td style="color:#64748b">${e(lead.source || '—')}</td>
      <td>${callStatusChip(lead.call_status)}</td>
      <td>${scoreChip(lead.score)}</td>
      <td>${statusChip(lead.booking_status)}</td>
      <td style="color:#94a3b8;font-size:13px">${new Date(lead.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
    </tr>`
        )
        .join('')
    : `<tr><td colspan="9" style="text-align:center;padding:48px;color:#94a3b8">No leads yet — send a POST to /lead to get started</td></tr>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Scout — Lead Dashboard</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #1e293b; line-height: 1.5; }

    header { background: #0f172a; color: #fff; padding: 18px 32px; display: flex; align-items: center; justify-content: space-between; }
    header .brand { display: flex; align-items: baseline; gap: 10px; }
    header h1 { font-size: 20px; font-weight: 800; letter-spacing: -0.5px; }
    header .tagline { font-size: 13px; color: #94a3b8; }
    header .refresh { font-size: 12px; color: #475569; cursor: pointer; border: 1px solid #334155; border-radius: 6px; padding: 6px 12px; background: none; color: #94a3b8; }
    header .refresh:hover { background: #1e293b; }

    .stats { display: grid; grid-template-columns: repeat(5, 1fr); gap: 12px; padding: 24px 32px; }
    .stat { background: #fff; border-radius: 10px; padding: 16px 20px; box-shadow: 0 1px 3px rgba(0,0,0,.07), 0 1px 2px rgba(0,0,0,.05); }
    .stat .label { font-size: 11px; font-weight: 600; color: #94a3b8; text-transform: uppercase; letter-spacing: .06em; }
    .stat .value { font-size: 32px; font-weight: 800; margin-top: 2px; }

    .container { padding: 0 32px 48px; }
    .table-wrap { background: #fff; border-radius: 10px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,.07); }
    table { width: 100%; border-collapse: collapse; }
    thead th { background: #f8fafc; padding: 11px 16px; text-align: left; font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: .06em; border-bottom: 1px solid #f1f5f9; white-space: nowrap; }
    tbody td { padding: 13px 16px; font-size: 13.5px; border-top: 1px solid #f8fafc; vertical-align: middle; }
    tbody tr:hover td { background: #fafafa; }
  </style>
</head>
<body>
  <header>
    <div class="brand">
      <h1>Scout</h1>
      <span class="tagline">AI Lead Qualification — Personal Injury</span>
    </div>
    <button class="refresh" onclick="location.reload()">Refresh</button>
  </header>

  <div class="stats">
    <div class="stat">
      <div class="label">Total Leads</div>
      <div class="value">${total}</div>
    </div>
    <div class="stat">
      <div class="label">Hot</div>
      <div class="value" style="color:#ef4444">${hot}</div>
    </div>
    <div class="stat">
      <div class="label">Warm</div>
      <div class="value" style="color:#f97316">${warm}</div>
    </div>
    <div class="stat">
      <div class="label">Cold</div>
      <div class="value" style="color:#3b82f6">${cold}</div>
    </div>
    <div class="stat">
      <div class="label">Consultations Booked</div>
      <div class="value" style="color:#10b981">${booked}</div>
    </div>
  </div>

  <div class="container">
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Email</th>
            <th>Case Type</th>
            <th>Source</th>
            <th>Call Status</th>
            <th>Score</th>
            <th>Booking</th>
            <th>Date</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>
  </div>
</body>
</html>`;
}

function e(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

module.exports = router;
