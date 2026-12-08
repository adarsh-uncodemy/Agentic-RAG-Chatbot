/** Analytics page: usage numbers, 7-day chart, top and unanswered questions. */
(function () {
  const $root = document.getElementById('analyticsRoot');

  const dayLabel = (iso) => new Date(`${iso}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });

  function render(a) {
    const t = a.totals;
    const max = Math.max(1, ...a.perDay.map((d) => d.count));

    const rankList = (items, empty, fmt) =>
      items.length
        ? `<ul class="rank-list">${items.map(fmt).join('')}</ul>`
        : `<div class="empty">${empty}</div>`;

    $root.innerHTML = `
      <div class="stat-grid">
        <div class="card stat"><span class="stat-label">Total questions</span><span class="stat-value">${t.questions}</span></div>
        <div class="card stat"><span class="stat-label">Documents indexed</span><span class="stat-value">${t.documents}</span><span class="stat-sub">${t.chunks} chunks</span></div>
        <div class="card stat"><span class="stat-label">Avg. response time</span><span class="stat-value">${(t.avgLatencyMs / 1000).toFixed(1)}s</span></div>
        <div class="card stat"><span class="stat-label">Answer rate</span><span class="stat-value">${t.answerRate == null ? '-' : t.answerRate + '%'}</span><span class="stat-sub">questions answered from documents</span></div>
      </div>

      <div class="card" style="margin-bottom:18px">
        <h3>Questions in the last 7 days</h3>
        <div class="bars">
          ${a.perDay
            .map(
              (d) => `
            <div class="bar-col">
              <span class="bar-val">${d.count}</span>
              <div class="bar" style="height:${Math.round((d.count / max) * 100)}%"></div>
              <span class="bar-label">${dayLabel(d.date)}</span>
            </div>`
            )
            .join('')}
        </div>
      </div>

      <div class="two-col">
        <div class="card">
          <h3>Most asked questions</h3>
          ${rankList(a.topQuestions, 'No questions yet.', (q) => `<li><span>${App.escapeHtml(q.question)}</span><span class="badge">${q.count}&times;</span></li>`)}
        </div>
        <div class="card">
          <h3>Not found in documents</h3>
          <p class="muted" style="margin-top:-4px">Add documents covering these topics to improve answers.</p>
          ${rankList(a.unanswered, 'Great - nothing unanswered.', (q) => `<li><span>${App.escapeHtml(q.question)}</span><span class="muted">${App.formatDate(q.ts)}</span></li>`)}
        </div>
      </div>

      <div class="card">
        <h3>Recent activity</h3>
        ${
          a.recent.length
            ? `<table class="table"><thead><tr><th>Question</th><th>Type</th><th>Sources</th><th>Time</th></tr></thead><tbody>
              ${a.recent
                .map(
                  (r) => `<tr>
                    <td>${App.escapeHtml(r.question)}</td>
                    <td>${r.intent === 'chitchat' ? 'Small talk' : r.answered ? 'Answered' : 'Not found'}</td>
                    <td>${r.sourceCount}</td>
                    <td>${(r.latencyMs / 1000).toFixed(1)}s</td>
                  </tr>`
                )
                .join('')}
            </tbody></table>`
            : '<div class="empty">No activity yet. Ask something in Chat.</div>'
        }
      </div>`;
  }

  async function load() {
    try {
      render(await API.analytics());
    } catch (err) {
      $root.innerHTML = `<div class="card empty">${App.escapeHtml(err.message)}</div>`;
    }
  }

  document.getElementById('resetBtn').addEventListener('click', async () => {
    if (!confirm('Clear all analytics data?')) return;
    try {
      await API.resetAnalytics();
      App.toast('Analytics cleared', 'success');
      load();
    } catch (err) {
      App.toast(err.message, 'error');
    }
  });

  document.addEventListener('DOMContentLoaded', load);
})();
