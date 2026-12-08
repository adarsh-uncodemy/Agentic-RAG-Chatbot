const { generateChat } = require('../config/gemini');

/**
 * Query Agent
 * - Detects small talk
 * - Rewrites follow-up questions into standalone questions
 * - Produces 1-3 search queries
 */
async function queryAgent(userMessage, history = []) {
  const historyText = history
    .slice(-6)
    .map((m) => `${m.role}: ${m.content}`)
    .join('\n');

  const prompt = `
You are the Query Agent in an Agentic RAG system.

Conversation history:
${historyText || '(none)'}

Current user message: "${userMessage}"

Decide:
1. Is this small talk / greeting / off-topic? (yes/no)
2. If yes → give a short friendly reply.
3. If no → rewrite the question as a clear standalone question (resolve pronouns) and generate 1 to 3 good search queries for document retrieval.

Respond ONLY in this exact JSON format:
{
  "isSmallTalk": true/false,
  "reply": "only if small talk",
  "standaloneQuestion": "rewritten question",
  "queries": ["query1", "query2"]
}
`;

  try {
    const raw = await generateChat(prompt);
    // Extract JSON from possible markdown
    const match = raw.match(/\{[\s\S]*\}/);
    if (match) {
      const parsed = JSON.parse(match[0]);
      return {
        isSmallTalk: !!parsed.isSmallTalk,
        reply: parsed.reply || 'Hello! How can I help you with your documents?',
        standaloneQuestion: parsed.standaloneQuestion || userMessage,
        queries: Array.isArray(parsed.queries) && parsed.queries.length
          ? parsed.queries.slice(0, 3)
          : [userMessage]
      };
    }
  } catch (err) {
    console.error('Query Agent error:', err.message);
  }

  // Fallback
  return {
    isSmallTalk: false,
    standaloneQuestion: userMessage,
    queries: [userMessage]
  };
}

module.exports = queryAgent;
