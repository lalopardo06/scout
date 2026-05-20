const { createClient } = require('@supabase/supabase-js');

let _client;
function db() {
  if (!_client) {
    _client = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_KEY
    );
  }
  return _client;
}

async function saveLead({ name, phone, email, case_type, source }) {
  const { data, error } = await db()
    .from('leads')
    .insert([{ name, phone, email, case_type, source }])
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function updateLead(id, updates) {
  const { data, error } = await db()
    .from('leads')
    .update(updates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw error;
  return data;
}

async function getLeadById(id) {
  const { data, error } = await db()
    .from('leads')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw error;
  return data;
}

async function getAllLeads() {
  const { data, error } = await db()
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
}

module.exports = { saveLead, updateLead, getLeadById, getAllLeads };
