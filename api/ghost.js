/* global process */
// Vercel serverless function: /api/ghost
// Returns a short ghost line for a given situation.
// Env: GROQ_API_KEY

const ALLOWED_SITUATIONS = new Set([
  'power_off_click',
  'power_on',
  'tape_ready',
  'tape_inserted',
  'tape_finished',
  'bad_code',
]);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 20;
const rateMap = new Map(); // ip -> { count, resetAt }

function getIp(req) {
  const xf = req.headers?.['x-forwarded-for'];
  if (typeof xf === 'string' && xf.length > 0) return xf.split(',')[0].trim();
  return req.socket?.remoteAddress || 'unknown';
}

function checkRateLimit(ip) {
  const now = Date.now();
  const entry = rateMap.get(ip);
  if (!entry || now > entry.resetAt) {
    rateMap.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

function stripHtml(text) {
  return String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function wordCount(text) {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

function cleanLine(text) {
  let line = stripHtml(text);
  line = line.replace(/^["'`]+|["'`]+$/g, '').trim();
  // Keep first line only
  line = line.split(/\n/)[0].trim();
  return line;
}

const SITUATION_PROMPTS = {
  power_off_click: 'User tried to use the cassette deck while power is off. Tell them to press POWER first.',
  power_on: 'The deck just powered on. Give a short spooky awake remark.',
  tape_ready: 'Power is on but no tape is loaded. Tell user to pick a tape from the shelf.',
  tape_inserted: 'A tape is inserted but not playing. Tell user to press PLAY.',
  tape_finished: 'The tape side finished. Tell user to try FLIP.',
  bad_code: 'The user entered an invalid/cursed share code. Tell them to try another code.',
};

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip = getIp(req);
  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Rate limit exceeded' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); } catch { body = {}; }
  }
  const situation = body?.situation;
  if (!ALLOWED_SITUATIONS.has(situation)) {
    res.status(400).json({ error: 'Invalid situation' });
    return;
  }

  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(503).json({ error: 'AI unavailable' });
    return;
  }

  const prompt = SITUATION_PROMPTS[situation];

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.GROQ_MODEL || 'openai/gpt-oss-20b',
        temperature: 0.9,
        max_tokens: 80,
        reasoning_effort: 'low',
        messages: [
          {
            role: 'system',
            content: 'You are a haunted cassette deck ghost. Reply with exactly one short, funny, spooky line. Maximum 15 words. Plain text only. No quotes, no markdown, no HTML.',
          },
          { role: 'user', content: prompt },
        ],
      }),
      signal: controller.signal,
    });
    clearTimeout(timeout);

    if (!groqRes.ok) {
      res.status(502).json({ error: 'AI request failed' });
      return;
    }

    const data = await groqRes.json();
    const raw = data?.choices?.[0]?.message?.content ?? '';
    let line = cleanLine(raw);
    if (!line || wordCount(line) < 2) {
      res.status(502).json({ error: 'Invalid AI reply' });
      return;
    }
    if (wordCount(line) > 15) {
      line = line.split(/\s+/).slice(0, 15).join(' ').replace(/[,:;-]+$/, '') + '.';
    }

    res.status(200).json({ line });
  } catch {
    res.status(502).json({ error: 'AI request failed' });
  }
}
