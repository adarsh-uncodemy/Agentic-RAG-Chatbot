const { generateChat } = require('../config/gemini');

/**
 * Response Agent
 * Generates a grounded answer with citations.
 * Refuses to answer if context is insufficient.
 */
async function responseAgent(userQuestion, chunks) {
  if (!chunks || chunks.length === 0) {
    return {
      answer: "I couldn't find any relevant information in the uploaded documents to answer this question. Please try rephrasing or upload more related documents.",
      sources: []
    };
  }

  // Build context with citation markers
  const contextParts = chunks.map((c, i) => {
    return `[${i + 1}] (from: ${c.filename || 'document'})\n${c.text}`;
  });
  const context = contextParts.join('\n\n---\n\n');

  const systemInstruction = `You are a helpful assistant that answers questions strictly based on the provided document context.
Rules:
- Only use information from the context below.
- If the answer is not in the context, say clearly that you could not find the information in the documents.
- Cite sources using [1], [2], etc. corresponding to the context blocks.
- Be concise and accurate.
- Do not invent facts.`;

  const prompt = `
Context from documents:
${context}

User question: ${userQuestion}

Provide a clear answer with citations.
`;

  try {
    const answer = await generateChat(prompt, systemInstruction);

    const sources = chunks.map((c, i) => ({
      id: i + 1,
      filename: c.filename || 'Unknown',
      snippet: c.text.substring(0, 180) + (c.text.length > 180 ? '...' : ''),
      score: c.score ? Number(c.score.toFixed(3)) : null
    }));

    return { answer, sources };
  } catch (err) {
    console.error('Response Agent error:', err.message);
    return {
      answer: 'Sorry, I encountered an error while generating the answer. Please try again.',
      sources: []
    };
  }
}

module.exports = responseAgent;
