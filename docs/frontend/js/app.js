const API = 'http://localhost:5000/api';
let currentChatId = null;

// ===== Load sidebar data =====
async function loadChats() {
  const res = await fetch(`${API}/chats`);
  const chats = await res.json();
  document.getElementById('chatList').innerHTML = chats.map(c =>
    `<li class="list-item" onclick="openChat('${c._id}')">💬 ${c.title}</li>`
  ).join('');
}

async function loadDocuments() {
  const res = await fetch(`${API}/documents`);
  const docs = await res.json();
  document.getElementById('docList').innerHTML = docs.map(d =>
    `<li class="list-item">📄 ${d.filename} <span class="status ${d.status}">${d.status}</span></li>`
  ).join('');
}

// ===== New Chat =====
document.getElementById('newChatBtn').onclick = async () => {
  const res = await fetch(`${API}/chats`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
  const chat = await res.json();
  currentChatId = chat._id;
  document.getElementById('chatMessages').innerHTML = '<div class="welcome"><h2>New Chat</h2><p>Ask your first question.</p></div>';
  loadChats();
};

// ===== Open existing chat =====
async function openChat(id) {
  currentChatId = id;
  const res = await fetch(`${API}/chats/${id}`);
  const chat = await res.json();
  renderMessages(chat.messages);
}

function renderMessages(messages) {
  const container = document.getElementById('chatMessages');
  container.innerHTML = messages.map(m => `
    <div class="message ${m.role}">
      <div class="bubble">${m.content}</div>
      ${m.sources?.length ? `<div class="sources">${m.sources.map(s => `<span class="source-chip">📎 ${s.filename}</span>`).join('')}</div>` : ''}
    </div>
  `).join('');
  container.scrollTop = container.scrollHeight;
}

// ===== Send Message =====
document.getElementById('sendBtn').onclick = async () => {
  const input = document.getElementById('chatInput');
  const query = input.value.trim();
  if (!query) return;

  if (!currentChatId) {
    const res = await fetch(`${API}/chats`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
    currentChatId = (await res.json())._id;
  }

  // Show user message
  const container = document.getElementById('chatMessages');
  container.innerHTML += `<div class="message user"><div class="bubble">${query}</div></div>`;
  input.value = '';

  // Show loading
  container.innerHTML += `<div class="message assistant loading"><div class="bubble">Retrieving & generating...</div></div>`;

  // Call RAG API
  const res = await fetch(`${API}/chats/${currentChatId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query })
  });
  const data = await res.json();

  // Reload chat
  openChat(currentChatId);
  loadChats();
};

// ===== Upload Modal =====
document.getElementById('openUploadBtn').onclick = (e) => {
  e.preventDefault();
  document.getElementById('uploadModal').classList.remove('hidden');
};
document.getElementById('cancelUpload').onclick = () => {
  document.getElementById('uploadModal').classList.add('hidden');
};
document.getElementById('uploadBtn').onclick = async () => {
  const file = document.getElementById('fileInput').files[0];
  if (!file) return alert('Select a file');

  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch(`${API}/documents/upload`, { method: 'POST', body: formData });
  const data = await res.json();

  if (data.success) {
    alert('✅ Document indexed successfully!');
    document.getElementById('uploadModal').classList.add('hidden');
    loadDocuments();
  } else {
    alert('❌ Upload failed: ' + data.error);
  }
};

// ===== Init =====
loadChats();
loadDocuments();