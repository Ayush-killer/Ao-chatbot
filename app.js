// =============================================
// TURBO AI — Complete App JavaScript
// =============================================

// ===== STATE =====
const State = {
  user: null,
  currentChatId: null,
  messages: [],
  chatList: [],
  apiKey: localStorage.getItem('turbo_api_key') || '',
  model: localStorage.getItem('turbo_model') || 'grok-beta',
  personality: localStorage.getItem('turbo_personality') || 'helpful',
  theme: localStorage.getItem('turbo_theme') || 'dark',
  isTyping: false,
  totalMessages: parseInt(localStorage.getItem('turbo_total_msgs') || '0'),
  firstLogin: localStorage.getItem('turbo_first_login') || null,
};

// ===== PERSONALITY PROMPTS =====
const PERSONALITIES = {
  helpful: "You are Turbo AI, a highly capable, friendly, and helpful AI assistant. Be thorough but clear.",
  friendly: "You are Turbo AI, a casual, fun, and friendly AI assistant. Use emojis occasionally. Be warm and approachable like a knowledgeable friend.",
  professional: "You are Turbo AI, a professional AI assistant. Be precise, formal, and efficient. Use structured responses.",
  creative: "You are Turbo AI, a creative and witty AI assistant. Be imaginative, use clever analogies, and make conversations engaging.",
  concise: "You are Turbo AI. Be extremely concise and direct. No fluff. Give short, precise answers unless detail is requested."
};

// ===== INIT =====
window.addEventListener('firebaseReady', initApp);
window.addEventListener('load', () => {
  if (window.firebaseReady) initApp();
  applyTheme(State.theme);
  runSplash();
});

function runSplash() {
  const msgs = ['Initializing...', 'Loading AI Engine...', 'Almost ready...', 'Welcome to Turbo AI!'];
  let i = 0;
  const fill = document.getElementById('splashFill');
  const text = document.getElementById('splashText');

  const interval = setInterval(() => {
    i++;
    fill.style.width = (i / msgs.length * 100) + '%';
    text.textContent = msgs[i] || msgs[msgs.length - 1];
    if (i >= msgs.length) {
      clearInterval(interval);
      setTimeout(() => {
        document.getElementById('splash').classList.add('fade-out');
        setTimeout(() => document.getElementById('splash').style.display = 'none', 500);
      }, 600);
    }
  }, 400);
}

function initApp() {
  if (!window._onAuthStateChanged) return;
  window._onAuthStateChanged(window._auth, async (user) => {
    if (user) {
      State.user = user;
      await loadUserData(user);
      showApp();
    } else {
      State.user = null;
      showAuth();
    }
  });
}

// ===== AUTH FUNCTIONS =====
function switchTab(tab) {
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('signupForm').classList.toggle('hidden', tab !== 'signup');
  document.getElementById('loginTab').classList.toggle('active', tab === 'login');
  document.getElementById('signupTab').classList.toggle('active', tab === 'signup');
  document.getElementById('loginError').classList.add('hidden');
  document.getElementById('signupError').classList.add('hidden');
}

function showAuthError(formId, msg) {
  const el = document.getElementById(formId + 'Error');
  el.textContent = '⚠️ ' + msg;
  el.classList.remove('hidden');
}

async function handleLogin() {
  const email = document.getElementById('loginEmail').value.trim();
  const pw = document.getElementById('loginPassword').value;
  if (!email || !pw) { showAuthError('login', 'Please fill in all fields.'); return; }

  document.getElementById('loginBtnText').classList.add('hidden');
  document.getElementById('loginLoader').classList.remove('hidden');

  try {
    await window._signIn(window._auth, email, pw);
  } catch (e) {
    document.getElementById('loginBtnText').classList.remove('hidden');
    document.getElementById('loginLoader').classList.add('hidden');
    const msg = e.code === 'auth/invalid-credential' ? 'Wrong email or password.' :
                e.code === 'auth/user-not-found' ? 'No account with this email.' :
                e.code === 'auth/too-many-requests' ? 'Too many attempts. Try later.' : e.message;
    showAuthError('login', msg);
  }
}

async function handleSignup() {
  const name = document.getElementById('signupName').value.trim();
  const email = document.getElementById('signupEmail').value.trim();
  const pw = document.getElementById('signupPassword').value;
  const confirm = document.getElementById('signupConfirm').value;

  if (!name || !email || !pw) { showAuthError('signup', 'Fill in all fields.'); return; }
  if (pw.length < 6) { showAuthError('signup', 'Password must be at least 6 characters.'); return; }
  if (pw !== confirm) { showAuthError('signup', 'Passwords do not match.'); return; }

  document.getElementById('signupBtnText').classList.add('hidden');
  document.getElementById('signupLoader').classList.remove('hidden');

  try {
    const cred = await window._createUser(window._auth, email, pw);
    await window._updateProfile(cred.user, { displayName: name });

    // Save to Firestore
    await window._setDoc(window._doc(window._db, 'users', cred.user.uid), {
      name, email,
      createdAt: new Date().toISOString(),
      totalMessages: 0,
      firstLogin: new Date().toISOString()
    });
  } catch (e) {
    document.getElementById('signupBtnText').classList.remove('hidden');
    document.getElementById('signupLoader').classList.add('hidden');
    const msg = e.code === 'auth/email-already-in-use' ? 'Email already registered.' :
                e.code === 'auth/invalid-email' ? 'Invalid email address.' : e.message;
    showAuthError('signup', msg);
  }
}

async function handleLogout() {
  if (!confirm('Log out of Turbo AI?')) return;
  await window._signOut(window._auth);
  State.user = null;
  State.messages = [];
  State.currentChatId = null;
  State.chatList = [];
  showAuth();
  showToast('👋 Logged out successfully!');
}

// ===== LOAD USER DATA =====
async function loadUserData(user) {
  try {
    const docSnap = await window._getDoc(window._doc(window._db, 'users', user.uid));
    if (docSnap.exists()) {
      const data = docSnap.data();
      State.totalMessages = data.totalMessages || 0;
      State.firstLogin = data.firstLogin || new Date().toISOString();
    }
  } catch(e) { console.log('Load user data error:', e); }
}

// ===== SHOW/HIDE SCREENS =====
function showAuth() {
  document.getElementById('authScreen').classList.remove('hidden');
  document.getElementById('mainApp').classList.add('hidden');
}

function showApp() {
  document.getElementById('authScreen').classList.add('hidden');
  document.getElementById('mainApp').classList.remove('hidden');

  const name = State.user?.displayName || 'User';
  const initial = name[0]?.toUpperCase() || 'U';

  document.getElementById('sbAvatar').textContent = initial;
  document.getElementById('sbName').textContent = name;
  document.getElementById('sbEmail').textContent = State.user?.email || '';
  document.getElementById('welcomeGreeting').textContent = `Hello, ${name}! 👋`;

  loadChatHistory();
}

// ===== NAVIGATE VIEWS =====
function navigate(view) {
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  if (view === 'chat') {
    document.getElementById('chatView').classList.add('active');
  } else if (view === 'settings') {
    document.getElementById('settingsView').classList.add('active');
    loadSettingsData();
  }
}

// ===== CHAT HISTORY (Firestore) =====
async function loadChatHistory() {
  if (!State.user) return;
  try {
    const q = window._query(
      window._collection(window._db, 'users', State.user.uid, 'chats'),
      window._orderBy('updatedAt', 'desc')
    );
    const snap = await window._getDocs(q);
    State.chatList = [];
    snap.forEach(d => State.chatList.push({ id: d.id, ...d.data() }));
    renderChatList();
  } catch(e) { console.log('Load chats error:', e); }
}

function renderChatList(filter = '') {
  const container = document.getElementById('chatHistory');
  const filtered = filter
    ? State.chatList.filter(c => c.title?.toLowerCase().includes(filter.toLowerCase()))
    : State.chatList;

  if (filtered.length === 0) {
    container.innerHTML = `<div class="no-chats">${filter ? 'No chats found.' : 'No chats yet.<br/>Start a conversation!'}</div>`;
    return;
  }

  container.innerHTML = filtered.map(chat => `
    <div class="chat-item ${chat.id === State.currentChatId ? 'active' : ''}" onclick="loadChat('${chat.id}')">
      <span class="chat-item-icon">💬</span>
      <div class="chat-item-info">
        <div class="chat-item-title">${escapeHtml(chat.title || 'New Chat')}</div>
        <div class="chat-item-time">${timeAgo(chat.updatedAt)}</div>
      </div>
      <button class="chat-item-del" onclick="deleteChat(event, '${chat.id}')" title="Delete">🗑️</button>
    </div>
  `).join('');
}

function filterChats() {
  renderChatList(document.getElementById('searchChats').value);
}

// ===== NEW CHAT =====
function newChat() {
  State.currentChatId = null;
  State.messages = [];

  const area = document.getElementById('messagesArea');
  area.innerHTML = `
    <div class="welcome-screen" id="welcomeScreen">
      <div class="welcome-logo">
        <div class="logo-icon big">
          <svg viewBox="0 0 40 40" fill="none">
            <circle cx="20" cy="20" r="18" stroke="url(#gw)" stroke-width="2"/>
            <path d="M12 20 L20 12 L28 20 L20 28 Z" fill="url(#gw)" opacity="0.8"/>
            <circle cx="20" cy="20" r="4" fill="white"/>
            <defs><linearGradient id="gw" x1="0" y1="0" x2="40" y2="40"><stop offset="0%" stop-color="#00f5ff"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs>
          </svg>
        </div>
      </div>
      <h2>Hello, ${State.user?.displayName || 'there'}! 👋</h2>
      <p>I'm <strong>Turbo AI</strong> — your intelligent assistant. Ask me anything.</p>
      <div class="suggestion-grid">
        <button class="suggestion-chip" onclick="useSuggestion(this)">💡 Explain quantum physics simply</button>
        <button class="suggestion-chip" onclick="useSuggestion(this)">✍️ Write a poem about the ocean</button>
        <button class="suggestion-chip" onclick="useSuggestion(this)">🧮 Help me solve a math problem</button>
        <button class="suggestion-chip" onclick="useSuggestion(this)">💼 Review my business idea</button>
        <button class="suggestion-chip" onclick="useSuggestion(this)">🌍 Translate text to Urdu</button>
        <button class="suggestion-chip" onclick="useSuggestion(this)">🔥 Give me startup ideas</button>
      </div>
    </div>
  `;

  document.getElementById('currentChatTitle').textContent = 'New Conversation';
  document.getElementById('messageInput').value = '';
  navigate('chat');
  renderChatList();

  // Close mobile sidebar
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.add('hidden');
}

// ===== LOAD EXISTING CHAT =====
async function loadChat(chatId) {
  State.currentChatId = chatId;
  State.messages = [];

  try {
    const q = window._query(
      window._collection(window._db, 'users', State.user.uid, 'chats', chatId, 'messages'),
      window._orderBy('timestamp', 'asc')
    );
    const snap = await window._getDocs(q);
    const area = document.getElementById('messagesArea');
    area.innerHTML = '';

    snap.forEach(d => {
      const msg = d.data();
      State.messages.push({ role: msg.role, content: msg.content });
      renderMessage(msg.role === 'user' ? 'user' : 'ai', msg.content, msg.time);
    });

    // Update title
    const chat = State.chatList.find(c => c.id === chatId);
    document.getElementById('currentChatTitle').textContent = chat?.title || 'Chat';

    area.scrollTop = area.scrollHeight;
    renderChatList();
  } catch(e) { console.log('Load chat error:', e); showToast('❌ Error loading chat'); }

  // Mobile close sidebar
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.add('hidden');
}

// ===== SEND MESSAGE =====
async function sendMessage() {
  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (!text || State.isTyping) return;
  if (!State.apiKey) { showToast('⚠️ Set your API key in Settings first!'); navigate('settings'); return; }

  input.value = '';
  autoResize(input);

  // Hide welcome screen
  const ws = document.getElementById('welcomeScreen');
  if (ws) ws.remove();

  const now = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  renderMessage('user', text, now);

  State.messages.push({ role: 'user', content: text });

  // Generate chat title from first message
  if (!State.currentChatId) {
    const shortTitle = text.length > 40 ? text.substring(0, 40) + '...' : text;
    await createNewChat(shortTitle);
  }

  // Save user message
  await saveMessage('user', text, now);

  // Show typing
  State.isTyping = true;
  document.getElementById('typingIndicator').classList.remove('hidden');
  document.getElementById('sendBtn').disabled = true;
  scrollToBottom();

  try {
    const aiResponse = await callGrokAPI(State.messages);
    document.getElementById('typingIndicator').classList.add('hidden');
    State.isTyping = false;
    document.getElementById('sendBtn').disabled = false;

    const aiTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    renderMessage('ai', aiResponse, aiTime);
    State.messages.push({ role: 'assistant', content: aiResponse });

    await saveMessage('assistant', aiResponse, aiTime);
    await updateChatTimestamp();

    // Update stats
    State.totalMessages++;
    localStorage.setItem('turbo_total_msgs', State.totalMessages);
    try {
      await window._setDoc(window._doc(window._db, 'users', State.user.uid), {
        totalMessages: State.totalMessages
      }, { merge: true });
    } catch(e) {}

  } catch(e) {
    document.getElementById('typingIndicator').classList.add('hidden');
    State.isTyping = false;
    document.getElementById('sendBtn').disabled = false;
    renderMessage('ai', `❌ Error: ${e.message}\n\nPlease check your API key in Settings.`, now);
  }
}

// ===== CREATE NEW CHAT IN FIRESTORE =====
async function createNewChat(title) {
  try {
    const ref = await window._addDoc(
      window._collection(window._db, 'users', State.user.uid, 'chats'),
      { title, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
    );
    State.currentChatId = ref.id;
    State.chatList.unshift({ id: ref.id, title, updatedAt: new Date().toISOString() });
    renderChatList();
    document.getElementById('currentChatTitle').textContent = title;
  } catch(e) { console.log('Create chat error:', e); }
}

async function saveMessage(role, content, time) {
  if (!State.currentChatId) return;
  try {
    await window._addDoc(
      window._collection(window._db, 'users', State.user.uid, 'chats', State.currentChatId, 'messages'),
      { role, content, time, timestamp: new Date().toISOString() }
    );
  } catch(e) { console.log('Save msg error:', e); }
}

async function updateChatTimestamp() {
  if (!State.currentChatId) return;
  try {
    await window._setDoc(
      window._doc(window._db, 'users', State.user.uid, 'chats', State.currentChatId),
      { updatedAt: new Date().toISOString() }, { merge: true }
    );
    const idx = State.chatList.findIndex(c => c.id === State.currentChatId);
    if (idx > -1) { State.chatList[idx].updatedAt = new Date().toISOString(); }
    renderChatList();
  } catch(e) {}
}

// ===== DELETE CHAT =====
async function deleteChat(e, chatId) {
  e.stopPropagation();
  if (!confirm('Delete this chat?')) return;
  try {
    await window._deleteDoc(window._doc(window._db, 'users', State.user.uid, 'chats', chatId));
    State.chatList = State.chatList.filter(c => c.id !== chatId);
    if (State.currentChatId === chatId) newChat();
    renderChatList();
    showToast('🗑️ Chat deleted');
  } catch(e) { showToast('❌ Could not delete chat'); }
}

// ===== CLEAR CURRENT CHAT =====
function clearCurrentChat() {
  if (!confirm('Clear this conversation?')) return;
  State.messages = [];
  newChat();
  showToast('🗑️ Chat cleared');
}

// ===== EXPORT CHAT =====
function exportChat() {
  if (State.messages.length === 0) { showToast('⚠️ No messages to export!'); return; }
  const text = State.messages.map(m => `[${m.role === 'user' ? 'You' : 'Turbo AI'}]\n${m.content}`).join('\n\n---\n\n');
  const blob = new Blob([text], { type: 'text/plain' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `turbo-ai-chat-${Date.now()}.txt`;
  a.click();
  showToast('📤 Chat exported!');
}

// ===== GROK API =====
async function callGrokAPI(messages) {
  const systemPrompt = PERSONALITIES[State.personality] || PERSONALITIES.helpful;

  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${State.apiKey}`
    },
    body: JSON.stringify({
      model: State.model,
      max_tokens: 2048,
      messages: [
        { role: 'system', content: systemPrompt },
        ...messages.slice(-20) // last 20 messages for context
      ]
    })
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error?.message || `API Error ${response.status}`);
  }

  const data = await response.json();
  return data.choices?.[0]?.message?.content || 'No response received.';
}

// ===== RENDER MESSAGE =====
function renderMessage(type, content, time) {
  const area = document.getElementById('messagesArea');
  const div = document.createElement('div');
  div.className = 'message-group';

  const initial = type === 'user'
    ? (State.user?.displayName?.[0]?.toUpperCase() || 'U')
    : '⚡';

  const formattedContent = formatMessage(content);

  div.innerHTML = `
    <div class="msg-row ${type}">
      <div class="msg-avatar ${type}">${type === 'ai' ? `<svg viewBox="0 0 40 40" fill="none" width="16" height="16"><circle cx="20" cy="20" r="18" stroke="url(#gr${Date.now()})" stroke-width="2.5"/><path d="M12 20 L20 12 L28 20 L20 28 Z" fill="url(#gr${Date.now()})" opacity="0.9"/><circle cx="20" cy="20" r="4" fill="white"/><defs><linearGradient id="gr${Date.now()}" x1="0" y1="0" x2="40" y2="40"><stop offset="0%" stop-color="#00f5ff"/><stop offset="100%" stop-color="#7c3aed"/></linearGradient></defs></svg>` : initial}</div>
      <div class="msg-bubble">
        ${formattedContent}
        ${type === 'ai' ? `<button class="copy-msg-btn" onclick="copyText(this, \`${escapeAttr(content)}\`)">📋 Copy</button>` : ''}
      </div>
    </div>
    <div class="msg-time">${time || ''}</div>
  `;

  area.appendChild(div);
  scrollToBottom();
}

function formatMessage(text) {
  // Code blocks
  text = text.replace(/```(\w+)?\n?([\s\S]*?)```/g, '<pre><code>$2</code></pre>');
  // Inline code
  text = text.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold
  text = text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  // Italic
  text = text.replace(/\*(.*?)\*/g, '<em>$1</em>');
  // Headings
  text = text.replace(/^### (.*$)/gm, '<h4 style="margin:8px 0 4px">$1</h4>');
  text = text.replace(/^## (.*$)/gm, '<h3 style="margin:10px 0 6px">$1</h3>');
  // Lists
  text = text.replace(/^\* (.*$)/gm, '<li>$1</li>');
  text = text.replace(/^\- (.*$)/gm, '<li>$1</li>');
  text = text.replace(/^(\d+)\. (.*$)/gm, '<li>$2</li>');
  // Newlines to paragraphs (skip inside pre/code)
  text = text.replace(/\n\n/g, '</p><p>');
  text = text.replace(/\n/g, '<br>');
  return `<p>${text}</p>`;
}

// ===== SETTINGS =====
function loadSettingsData() {
  const user = State.user;
  if (!user) return;
  const name = user.displayName || 'User';
  const initial = name[0]?.toUpperCase() || 'U';

  document.getElementById('settingsAvatar').textContent = initial;
  document.getElementById('settingsName').value = name;
  document.getElementById('settingsEmail').value = user.email || '';
  document.getElementById('settingsApiKey').value = State.apiKey;
  document.getElementById('settingsModel').value = State.model;
  document.getElementById('settingsPersonality').value = State.personality;

  // Stats
  const daysSince = State.firstLogin
    ? Math.ceil((Date.now() - new Date(State.firstLogin).getTime()) / (1000 * 60 * 60 * 24))
    : 1;
  document.getElementById('statChats').textContent = State.chatList.length;
  document.getElementById('statMessages').textContent = State.totalMessages;
  document.getElementById('statDays').textContent = daysSince;

  // Theme
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
  const activeTheme = document.getElementById(`theme-${State.theme}`);
  if (activeTheme) activeTheme.classList.add('active');
}

async function updateProfile() {
  const name = document.getElementById('settingsName').value.trim();
  if (!name) { showToast('⚠️ Name cannot be empty'); return; }
  try {
    await window._updateProfile(State.user, { displayName: name });
    await window._setDoc(window._doc(window._db, 'users', State.user.uid), { name }, { merge: true });
    document.getElementById('sbName').textContent = name;
    document.getElementById('sbAvatar').textContent = name[0].toUpperCase();
    document.getElementById('settingsAvatar').textContent = name[0].toUpperCase();
    showToast('✅ Profile updated!');
  } catch(e) { showToast('❌ Error: ' + e.message); }
}

function saveAISettings() {
  const key = document.getElementById('settingsApiKey').value.trim();
  const model = document.getElementById('settingsModel').value;
  const personality = document.getElementById('settingsPersonality').value;
  if (!key) { showToast('⚠️ API key cannot be empty'); return; }
  State.apiKey = key;
  State.model = model;
  State.personality = personality;
  localStorage.setItem('turbo_api_key', key);
  localStorage.setItem('turbo_model', model);
  localStorage.setItem('turbo_personality', personality);
  showToast('✅ AI settings saved!');
}

function setTheme(theme) {
  State.theme = theme;
  localStorage.setItem('turbo_theme', theme);
  applyTheme(theme);
  document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(`theme-${theme}`)?.classList.add('active');
  showToast(`🎨 Theme changed to ${theme}!`);
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme === 'dark' ? '' : theme);
}

async function clearAllChats() {
  if (!confirm('Delete ALL your chat history? This cannot be undone.')) return;
  try {
    for (const chat of State.chatList) {
      await window._deleteDoc(window._doc(window._db, 'users', State.user.uid, 'chats', chat.id));
    }
    State.chatList = [];
    State.currentChatId = null;
    State.messages = [];
    renderChatList();
    newChat();
    showToast('🗑️ All chats cleared');
  } catch(e) { showToast('❌ Error clearing chats'); }
}

// ===== HELPERS =====
function useSuggestion(btn) {
  document.getElementById('messageInput').value = btn.textContent.replace(/^[^\s]+\s/, '');
  document.getElementById('messageInput').focus();
}

function handleKeydown(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function autoResize(el) {
  el.style.height = 'auto';
  el.style.height = Math.min(el.scrollHeight, 160) + 'px';
}

function scrollToBottom() {
  const area = document.getElementById('messagesArea');
  setTimeout(() => area.scrollTop = area.scrollHeight, 50);
}

function toggleSidebar() {
  const sb = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sb.classList.toggle('open');
  overlay.classList.toggle('hidden');
}

function togglePw(id, btn) {
  const input = document.getElementById(id);
  if (input.type === 'password') { input.type = 'text'; btn.textContent = '🙈'; }
  else { input.type = 'password'; btn.textContent = '👁️'; }
}

function copyText(btn, text) {
  navigator.clipboard.writeText(text).then(() => {
    btn.textContent = '✅ Copied';
    setTimeout(() => btn.textContent = '📋 Copy', 2000);
  });
}

function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 3000);
}

function escapeHtml(text) {
  return text?.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;') || '';
}

function escapeAttr(text) {
  return text?.replace(/\\/g,'\\\\').replace(/`/g,'\\`').replace(/\$/g,'\\$') || '';
}

function timeAgo(dateStr) {
  if (!dateStr) return '';
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
