/** Settings page: retrieval options (saved in the browser), theme, data cleanup, server info. */
(function () {
  const $topK = document.getElementById('topK');
  const $minScore = document.getElementById('minScore');
  const $temp = document.getElementById('temperature');
  const $grader = document.getElementById('useGrader');
  const $theme = document.getElementById('themeSelect');

  const bind = (input, outId, fmt) => {
    const out = document.getElementById(outId);
    const update = () => (out.textContent = fmt(input.value));
    input.addEventListener('input', update);
    update();
  };

  function fill(values) {
    $topK.value = values.topK;
    $minScore.value = values.minScore;
    $temp.value = values.temperature;
    $grader.checked = values.useGrader;
    ['topK', 'minScore', 'temperature'].forEach((id) =>
      document.getElementById(id).dispatchEvent(new Event('input'))
    );
  }

  bind($topK, 'topKOut', (v) => v);
  bind($minScore, 'minScoreOut', (v) => Number(v).toFixed(2));
  bind($temp, 'temperatureOut', (v) => Number(v).toFixed(1));

  fill(App.settings.get());
  $theme.value = document.documentElement.getAttribute('data-theme') || 'light';

  document.getElementById('saveBtn').addEventListener('click', () => {
    App.settings.set({
      topK: Number($topK.value),
      minScore: Number($minScore.value),
      temperature: Number($temp.value),
      useGrader: $grader.checked,
    });
    App.toast('Settings saved', 'success');
  });

  document.getElementById('defaultsBtn').addEventListener('click', () => {
    App.settings.reset();
    fill(App.settings.get());
    App.toast('Defaults restored', 'success');
  });

  $theme.addEventListener('change', () => {
    document.documentElement.setAttribute('data-theme', $theme.value);
    localStorage.setItem('rag.theme', $theme.value);
  });

  document.getElementById('clearChatBtn').addEventListener('click', () => {
    if (!confirm('Delete the saved chat conversation from this browser?')) return;
    localStorage.removeItem('rag.chat');
    App.toast('Chat history cleared', 'success');
  });

  document.getElementById('clearAnalyticsBtn').addEventListener('click', async () => {
    if (!confirm('Clear all analytics data on the server?')) return;
    try {
      await API.resetAnalytics();
      App.toast('Analytics cleared', 'success');
    } catch (err) {
      App.toast(err.message, 'error');
    }
  });

  // Server info
  (async () => {
    const $info = document.getElementById('serverInfo');
    try {
      const h = await API.health();
      $info.innerHTML = `
        <dt>Status</dt><dd>${h.status}</dd>
        <dt>Gemini API key</dt><dd>${h.geminiConfigured ? 'Configured' : 'Missing - edit backend/.env'}</dd>
        <dt>Chat model</dt><dd>${App.escapeHtml(h.chatModel)}</dd>
        <dt>Embedding model</dt><dd>${App.escapeHtml(h.embeddingModel)} (${h.embeddingDim} dims)</dd>
        <dt>Chunk size</dt><dd>${h.defaults.chunkSize} chars, overlap ${h.defaults.chunkOverlap}</dd>`;
    } catch (err) {
      $info.innerHTML = `<dt>Status</dt><dd>${App.escapeHtml(err.message)}</dd>`;
    }
  })();
})();
