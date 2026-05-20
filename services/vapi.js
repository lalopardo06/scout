const axios = require('axios');

const VAPI_BASE = 'https://api.vapi.ai';

async function initiateCall(lead) {
  const { data } = await axios.post(
    `${VAPI_BASE}/call/phone`,
    {
      phoneNumberId: process.env.VAPI_PHONE_NUMBER_ID,
      customer: {
        number: lead.phone,
        name: lead.name,
      },
      assistant: buildAssistant(lead),
      metadata: {
        leadId: lead.id,
        source: lead.source,
      },
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.VAPI_API_KEY}`,
        'Content-Type': 'application/json',
      },
      timeout: 10_000,
    }
  );
  return data;
}

function buildAssistant(lead) {
  const firmName = process.env.FIRM_NAME || 'our law firm';

  return {
    name: 'Scout PI Qualifier',
    model: {
      provider: 'openai',
      model: 'gpt-4o',
      systemPrompt: `You are Scout, a professional intake specialist for ${firmName}, a personal injury law firm. Your role is to qualify prospective clients by conducting a brief, empathetic intake conversation.

The caller's name is ${lead.name}. They submitted an inquiry about a ${lead.case_type || 'personal injury'} case.

Your goal is to gather answers to all five of the following questions through natural conversation:
1. What type of injury or accident did you experience?
2. When did this injury or accident occur?
3. Who do you believe was at fault for the accident?
4. Have you received any medical treatment for your injuries?
5. Are you currently working with another attorney on this case?

Guidelines:
- Open warmly and confirm it is a good time to talk
- Ask questions naturally — do not read them as a list
- Show empathy, especially regarding the injury itself
- Never provide legal advice or comment on case merit
- If already represented, thank them and end the call gracefully
- Keep total call time under 5 minutes
- After all questions are answered, let them know an attorney will review their information and follow up shortly`,
    },
    voice: {
      provider: 'elevenlabs',
      voiceId: process.env.VAPI_VOICE_ID || 'burt',
    },
    firstMessage: `Hi, is this ${lead.name}? This is Scout calling from ${firmName}. I'm reaching out because you recently submitted an inquiry about a personal injury matter. I just have a few quick questions to help our attorneys understand your situation — it should only take a couple of minutes. Is now a good time?`,
    endCallMessage: 'Thank you so much for your time today. One of our attorneys will review your information and reach out to you shortly. Take care.',
    analysisPlan: {
      structuredDataPrompt:
        'From the call transcript, extract the lead qualification answers. For injury_date, use ISO 8601 format if possible or a descriptive string.',
      structuredDataSchema: {
        type: 'object',
        properties: {
          case_type_detail: {
            type: 'string',
            description: 'Specific type of accident or injury described',
          },
          injury_date: {
            type: 'string',
            description: 'When the injury occurred (ISO date or descriptive)',
          },
          fault_party: {
            type: 'string',
            enum: ['other_party', 'self', 'unknown', 'unclear'],
            description: 'Who was at fault for the accident',
          },
          medical_treatment: {
            type: 'boolean',
            description: 'Whether the lead received medical treatment',
          },
          currently_represented: {
            type: 'boolean',
            description: 'Whether the lead is currently working with another attorney',
          },
          willing_to_proceed: {
            type: 'boolean',
            description: 'Whether the lead expressed willingness to move forward',
          },
        },
        required: ['fault_party', 'medical_treatment', 'currently_represented'],
      },
    },
  };
}

module.exports = { initiateCall };
