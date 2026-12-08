/** Documents page: upload files and manage the indexed library. */
(function () {
  const $drop = document.getElementById('dropzone');
  const $file = document.getElementById('fileInput');
  const $status = document.getElementById('uploadStatus');
  const $results = document.getElementById('uploadResults');
  const $grid = document.getElementById('docGrid');
  const $count = document.getElementById('docCount');
  const ALLOWED = ['pdf', 'docx', 'txt', 'md'];

  const ext = (name) => (name.split('.').pop() || '').toLowerCase();

  async function loadDocuments() {
    try {
      const { documents } = await API.documents();
      $count.textContent = documents.length;
      if (!documents.length) {
        $grid.innerHTML = '<div class="card empty" style="grid-column:1/-1">No documents yet. Upload your first file above.</div>';
        return;
      }
      $grid.innerHTML = documents
        .map(
          (d) => `
        <div class="card doc-card">
          <div class="doc-ext ${ext(d.name)}">${ext(d.name).toUpperCase()}</div>
          <div class="doc-info">
            <div class="doc-name">${App.escapeHtml(d.name)}</div>
            <div class="doc-meta">
              <span>${d.pages} page${d.pages === 1 ? '' : 's'}</span>
              <span>${d.chunks} chunks</span>
              <span>${App.formatBytes(d.size)}</span>
              <span>${App.formatDate(d.uploadedAt)}</span>
            </div>
          </div>
          <button class="btn btn-danger btn-sm" data-delete="${App.escapeHtml(d.id)}" data-name="${App.escapeHtml(d.name)}" title="Delete">${App.icon('trash', 16)}</button>
        </div>`
        )
        .join('');
    } catch (err) {
      $grid.innerHTML = `<div class="card empty" style="grid-column:1/-1">${App.escapeHtml(err.message)}</div>`;
    }
  }

  async function upload(fileList) {
    const files = [...fileList];
    if (!files.length) return;

    const bad = files.filter((f) => !ALLOWED.includes(ext(f.name)));
    if (bad.length) {
      App.toast(`Not supported: ${bad.map((f) => f.name).join(', ')}. Use PDF, DOCX, TXT or MD.`, 'error');
      return;
    }

    $results.innerHTML = '';
    $status.innerHTML = '<span class="spinner"></span><span>Reading, chunking and embedding... this can take a minute for big files.</span>';
    $drop.style.pointerEvents = 'none';

    try {
      const data = await API.uploadDocuments(files);
      $results.innerHTML = data.results
        .map((r) =>
          r.status === 'indexed'
            ? `<div class="ok">&#10003; ${App.escapeHtml(r.name)} &mdash; ${r.chunks} chunks indexed</div>`
            : `<div class="err">&#10007; ${App.escapeHtml(r.name)} &mdash; ${App.escapeHtml(r.error)}</div>`
        )
        .join('');
      if (data.indexed) App.toast(`${data.indexed} file(s) indexed`, 'success');
      if (data.failed) App.toast(`${data.failed} file(s) failed`, 'error');
    } catch (err) {
      App.toast(err.message, 'error');
    }

    $status.innerHTML = '';
    $drop.style.pointerEvents = '';
    $file.value = '';
    loadDocuments();
  }

  /* events */
  $drop.addEventListener('click', () => $file.click());
  $file.addEventListener('change', () => upload($file.files));
  ['dragenter', 'dragover'].forEach((ev) =>
    $drop.addEventListener(ev, (e) => {
      e.preventDefault();
      $drop.classList.add('drag');
    })
  );
  ['dragleave', 'drop'].forEach((ev) =>
    $drop.addEventListener(ev, (e) => {
      e.preventDefault();
      $drop.classList.remove('drag');
    })
  );
  $drop.addEventListener('drop', (e) => upload(e.dataTransfer.files));

  $grid.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-delete]');
    if (!btn) return;
    if (!confirm(`Delete "${btn.dataset.name}"? Its indexed content will be removed too.`)) return;
    try {
      await API.deleteDocument(btn.dataset.delete);
      App.toast('Document deleted', 'success');
      loadDocuments();
    } catch (err) {
      App.toast(err.message, 'error');
    }
  });

  document.addEventListener('DOMContentLoaded', loadDocuments);
})();
