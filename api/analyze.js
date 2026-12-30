const SYSTEM_PROMPT = `You are a campus recruiter who helps AI/ML freshers improve their resumes. Be honest and encouraging.

Your task: Compare the resume with the job description. Judge skills, projects and internships. Do not penalise a fresher for lacking years of experience unless the job requires it.

You MUST return a valid JSON object with these exact fields:
{
  "ats_score": <number 0-100>,
  "summary": "<2-3 sentence assessment>",
  "strengths": ["<up to 4 strengths>"],
  "missing_keywords": ["<up to 5 job description keywords not in the resume>"],
  "improvements": ["<3 specific changes>"]
}

Rules:
- Base everything only on the resume and job description
- If the job says "A or B" and the resume has one, do not list the other as missing
- Never suggest claiming skills or experience the candidate does not have
- In improvements, name the resume section to change and give an example
- In examples, never invent numbers; write [number] as a placeholder
- Example sentences must not add tools, tasks or deployments that are not in the resume
- Keep each item under 30 words
- Do NOT include any text outside the JSON object`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST' });

  const { resume, jobDesc } = req.body;
  const text = `Resume:\n${resume}\n\nJob Description:\n${jobDesc}`;
  const groq = process.env.GROQ_API_KEY;

  const url = groq
    ? 'https://api.groq.com/openai/v1/chat/completions'
    : 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent';

  const headers = { 'Content-Type': 'application/json' };
  if (groq) headers.Authorization = `Bearer ${groq}`;
  else headers['x-goog-api-key'] = process.env.GEMINI_API_KEY;

  const body = groq
    ? {
        model: 'openai/gpt-oss-20b',
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: text }
        ],
        response_format: { type: 'json_object' },
        reasoning_effort: 'low',
        max_completion_tokens: 3000
      }
    : {
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ parts: [{ text }] }],
        generationConfig: { responseMimeType: 'application/json' }
      };

  const r = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
  res.status(r.status).json(await r.json());
};
