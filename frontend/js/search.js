/** Search page: semantic search over chunks (no LLM answer, just the matching passages). */
(function () {
  const $form = document.getElementById('searchForm');
  const $query = document.getElementById('searchQuery');
  const $k = document.getElementById('searchK');
  const $out = document.getElementById('searchResults');

  const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  /** Highlight query words inside already-escaped text. */
  function highlight(text, query) {
    let html = App.escapeHtml(text);
    const words = [...new Set(query.toLowerCase().split(/\W+/).filter((w) => w.length >= 3))];
    if (!words.length) return html;
    const re = new RegExp(`(${words.map(escapeRegex).join('|')})`, 'gi');
    return html.replace(re, '<mark>$1</mark>');
  }

  $form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const query = $query.value.trim();
    if (!query) return;

    $out.innerHTML = '<div class="empty"><span class="spinner"></span></div>';
    try {
      const data = await API.search({ query, topK: Number($k.value) });
      if (!data.results.length) {
        $out.innerHTML = '<div class="card empty">No matching passages. Try different words or upload more documents.</div>';
        return;
      }
      $out.innerHTML =
        `<div class="result-meta">${data.results.length} result(s) in ${data.tookMs} ms</div>` +
        data.results
          .map(
            (r) => `
          <div class="card result-card">
            <div class="result-top">
              <div class="result-source">${App.icon('file', 16)} ${App.escapeHtml(r.source)}
                <span class="badge">page ${r.page}</span></div>
              <div class="score"><div class="score-bar"><span style="width:${Math.round(r.score * 100)}%"></span></div>${Math.round(r.score * 100)}%</div>
            </div>
            <div class="result-text">${highlight(r.text, query)}</div>
          </div>`
          )
          .join('');
    } catch (err) {
      $out.innerHTML = `<div class="card empty">${App.escapeHtml(err.message)}</div>`;
    }
  });
})();
