const queryAgent = require('./queryAgent');
const retrievalAgent = require('./retrievalAgent');
const responseAgent = require('./responseAgent');

/**
 * Supervisor Agent
 * Orchestrates the multi-agent workflow and builds a visible trace.
 */
async function runSupervisor(userMessage, history = []) {
  const trace = [];

  // Step 1: Query Agent
  trace.push({ step: 'Query Agent', status: 'running', detail: 'Analyzing intent and rewriting query...' });
  const queryResult = await queryAgent(userMessage, history);
  trace[trace.length - 1] = {
    step: 'Query Agent',
    status: 'done',
    detail: queryResult.isSmallTalk
      ? 'Detected small talk'
      : `Created ${queryResult.queries.length} search quer${queryResult.queries.length > 1 ? 'ies' : 'y'}`
  };

  if (queryResult.isSmallTalk) {
    return {
      answer: queryResult.reply,
      sources: [],
      trace
    };
  }

  // Step 2: Retrieval Agent
  trace.push({ step: 'Retrieval Agent', status: 'running', detail: 'Searching documents...' });
  const retrievalResult = await retrievalAgent(queryResult.queries);
  trace[trace.length - 1] = {
    step: 'Retrieval Agent',
    status: 'done',
    detail: retrievalResult.chunks.length
      ? `Retrieved ${retrievalResult.chunks.length} relevant chunks${retrievalResult.retried ? ' (after retry)' : ''}`
      : 'No relevant documents found'
  };

  // Step 3: Response Agent
  trace.push({ step: 'Response Agent', status: 'running', detail: 'Generating grounded answer...' });
  const responseResult = await responseAgent(userMessage, retrievalResult.chunks);
  trace[trace.length - 1] = {
    step: 'Response Agent',
    status: 'done',
    detail: responseResult.sources.length
      ? `Answer grounded in ${responseResult.sources.length} source(s)`
      : 'No sources used – answer not found in documents'
  };

  return {
    answer: responseResult.answer,
    sources: responseResult.sources,
    trace
  };
}

module.exports = runSupervisor;
