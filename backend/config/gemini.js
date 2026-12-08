const https = require('https');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const CHAT_MODEL = process.env.CHAT_MODEL || 'gemini-2.0-flash';
const EMBEDDING_MODEL = process.env.EMBEDDING_MODEL || 'text-embedding-004';

function callGemini(path, body) {
  return new Promise((resolve, reject) => {
    if (!GEMINI_API_KEY || GEMINI_API_KEY === 'your_gemini_api_key_here') {
      return reject(new Error('GEMINI_API_KEY is missing. Set it in backend/.env'));
    }

    const data = JSON.stringify(body);
    const options = {
      hostname: 'generativelanguage.googleapis.com',
      path: `${path}?key=${GEMINI_API_KEY}`,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(data)
      }
    };

    const req = https.request(options, (res) => {
      let responseData = '';
      res.on('data', (chunk) => (responseData += chunk));
      res.on('end', () => {
        try {
          const json = JSON.parse(responseData);
          if (json.error) {
            reject(new Error(json.error.message || 'Gemini API error'));
          } else {
            resolve(json);
          }
        } catch (e) {
          reject(new Error('Invalid response from Gemini'));
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

async function generateEmbedding(text) {
  const result = await callGemini(`/v1beta/models/${EMBEDDING_MODEL}:embedContent`, {
    content: { parts: [{ text: text.substring(0, 8000) }] }
  });
  return result.embedding?.values || [];
}

async function generateChat(prompt, systemInstruction = '') {
  const body = {
    contents: [{ role: 'user', parts: [{ text: prompt }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 2048
    }
  };

  if (systemInstruction) {
    body.systemInstruction = { parts: [{ text: systemInstruction }] };
  }

  const result = await callGemini(`/v1beta/models/${CHAT_MODEL}:generateContent`, body);
  return result.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
}

module.exports = { generateEmbedding, generateChat };
