/** Chat page: sends questions to /api/chat and renders answers, sources and agent trace. */
(function () {
  const STORAGE_KEY = 'rag.chat';
  const SUGGESTIONS = [
    'How many casual leaves do employees get?',
    'What is the work-from-home policy?',
    'How do I claim travel expenses?',
    'Summarize the company policy document',
  ];

  const $messages = document.getElementById('messages');
  const $form = document.getElementById('chatForm');
  const $input = document.getElementById('chatInput');
  const $send = document.getElementById('sendBtn');
  const $new = document.getElementById('newChatBtn');

  let messages = load();
  let busy = false;

  function load() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (_) {
      return [];
    }
  }

  function save() {
    // keep storage small: last 60 messages
    localStorage.setItem(STORAGE_KEY, JSON.stringify(messages.slice(-60)));
  }

  function scrollDown() {
    $messages.scrollTop = $messages.scrollHeight;
  }

  /* ---------- rendering ---------- */
  function welcomeHtml() {
    return `
      <div class="welcome">
        <div class="big-logo">${App.icon('bot', 32)}</div>
        <h2>Ask anything about your company documents</h2>
        <p class="muted">Upload documents first (Documents page), then ask questions. Every answer shows the sources it came from.</p>
        <div class="suggestions">
          ${SUGGESTIONS.map((s) => `<button class="suggestion" type="button">${App.escapeHtml(s)}</button>`).join('')}
        </div>
      </div>`;
  }

  function sourcesHtml(sources) {
    if (!sources || !sources.length) return '';
    const items = sources
      .map(
        (s) => `
        <div class="source-item ${s.cited ? 'cited' : ''}">
          <div class="source-head">
            <span>[${s.ref}] ${App.escapeHtml(s.source)} &middot; p.${s.page}</span>
            <span class="muted">${Math.round(s.score * 100)}% match</span>
          </div>
          <div class="source-snippet">${App.escapeHtml(s.snippet)}</div>
        </div>`
      )
      .join('');
    return `<details class="details"><summary>Sources (${sources.length})</summary>${items}</details>`;
  }

  function traceHtml(trace) {
    if (!trace || !trace.length) return '';
    const rows = trace
      .map(
        (t) => `
        <div class="trace-step">
          <span class="trace-agent">${App.escapeHtml(t.agent)}</span>
          <span><strong>${App.escapeHtml(t.action)}</strong><br><span class="muted">${App.escapeHtml(t.detail)}</span></span>
          <span class="trace-ms">${t.ms} ms</span>
        </div>`
      )
      .join('');
    return `<details class="details"><summary>How this answer was made</summary>${rows}</details>`;
  }

  function messageEl(m, index) {
    const el = document.createElement('div');
    const isUser = m.role === 'user';
    el.className = `msg ${isUser ? 'user' : 'bot'} ${m.error ? 'error' : ''}`;

    const body = isUser ? `<p>${App.escapeHtml(m.content)}</p>` : App.renderMarkdown(m.content);
    const meta = isUser
      ? ''
      : `<div class="msg-meta">
           ${m.latencyMs ? `<span>${(m.latencyMs / 1000).toFixed(1)}s</span>` : ''}
           ${m.error ? '' : `<button class="link-btn" data-copy="${index}" type="button">Copy</button>`}
         </div>`;

    el.innerHTML = `
      <div class="avatar">${isUser ? 'You' : App.icon('bot', 18)}</div>
      <div class="bubble">${body}${isUser ? '' : sourcesHtml(m.sources) + traceHtml(m.trace) + meta}</div>`;
    return el;
  }

  function render() {
    $messages.innerHTML = '';
    if (!messages.length) {
      $messages.innerHTML = welcomeHtml();
      return;
    }
    messages.forEach((m, i) => $messages.appendChild(messageEl(m, i)));
    scrollDown();
  }

  function showTyping() {
    const el = document.createElement('div');
    el.className = 'msg bot';
    el.id = 'typing';
    el.innerHTML = `<div class="avatar">${App.icon('bot', 18)}</div>
      <div class="bubble"><div class="typing"><span></span><span></span><span></span></div></div>`;
    $messages.appendChild(el);
    scrollDown();
  }

  const hideTyping = () => document.getElementById('typing')?.remove();

  /* ---------- sending ---------- */
  async function send(text) {
    const message = text.trim();
    if (!message || busy) return;

    busy = true;
    $send.disabled = true;

    // history for the backend = previous successful turns only
    const history = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, content: m.content }));

    messages.push({ role: 'user', content: message });
    save();
    $input.value = '';
    autoGrow();
    render();
    showTyping();

    try {
      const data = await API.chat({ message, history, settings: App.settings.get() });
      messages.push({
        role: 'assistant',
        content: data.answer,
        sources: data.sources,
        trace: data.trace,
        latencyMs: data.latencyMs,
      });
    } catch (err) {
      messages.push({ role: 'assistant', content: err.message, error: true });
    }

    hideTyping();
    busy = false;
    $send.disabled = false;
    save();
    render();
    $input.focus();
  }

  function autoGrow() {
    $input.style.height = 'auto';
    $input.style.height = `${Math.min($input.scrollHeight, 160)}px`;
  }

  /* ---------- events ---------- */
  $form.addEventListener('submit', (e) => {
    e.preventDefault();
    send($input.value);
  });

  $input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send($input.value);
    }
  });
  $input.addEventListener('input', autoGrow);

  $messages.addEventListener('click', async (e) => {
    const sug = e.target.closest('.suggestion');
    if (sug) return send(sug.textContent);

    const copy = e.target.closest('[data-copy]');
    if (copy) {
      try {
        await navigator.clipboard.writeText(messages[Number(copy.dataset.copy)].content);
        App.toast('Answer copied', 'success');
      } catch (_) {
        App.toast('Copy failed', 'error');
      }
    }
  });

  $new.addEventListener('click', () => {
    if (messages.length && !confirm('Start a new chat? The current conversation will be cleared.')) return;
    messages = [];
    save();
    render();
  });

  document.addEventListener('DOMContentLoaded', () => {
    render();
    $input.focus();
  });
})();
