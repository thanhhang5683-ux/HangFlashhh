const STORAGE_KEY = 'hangflash_state_v1';

const DEFAULT_STATE = {
  tab: 'home',
  profile: {
    name: 'Nguyễn Thị Thanh Hằng',
    appName: 'HangFlash',
    greeting: '오늘 뭘 공부할까요?',
    iconEmoji: '🐾',
    iconDataUrl: ''
  },
  prefs: {
    priority: 'parallel',
    track: 'grammar',
    level: 'all',
    direction: 'fwd',
    radius: 'round',
    density: 'normal',
    fontScale: 1,
    activeDeckId: 'deck-1a',
    activeLessonId: 'lesson-1a-1'
  },
  stats: { xp: 55, streak: 1, answeredQuiz: 0, correctQuiz: 0 },
  settingsTab: 'content',
  session: null,
  decks: [
    {
      id: 'deck-1a',
      title: '서울대 1A · Dual',
      track: 'grammar',
      level: 'beginner',
      lessons: [
        {
          id: 'lesson-1a-1',
          title: 'Bài 1 · Greeting & Intro',
          cards: [
            { id: 'c1', type: 'grammar', formula: 'N + 은/는', ko: '저는 학생이에요.', rom: 'jeoneun haksaengieyo', en: 'As for me, student.', vi: 'Nêu chủ đề chính (tương đương As for X...).', example: '저는 학생이에요. (As for me, student.)', status: 'learned' },
            { id: 'c2', type: 'vocab', formula: '', ko: '안녕하세요', rom: 'annyeonghaseyo', en: 'Hello', vi: 'Xin chào', example: '안녕하세요, 만나서 반가워요.', status: 'learned' },
            { id: 'c3', type: 'vocab', formula: '', ko: '감사합니다', rom: 'gamsahamnida', en: 'Thank you', vi: 'Cảm ơn', example: '도와줘서 감사합니다.', status: 'unlearned' },
            { id: 'c4', type: 'vocab', formula: '', ko: '이름', rom: 'ireum', en: 'Name', vi: 'Tên', example: '이름이 뭐예요?', status: 'unlearned' }
          ]
        }
      ]
    },
    {
      id: 'deck-1b',
      title: '서울대 1B · Dual',
      track: 'seoul',
      level: 'beginner',
      lessons: [
        {
          id: 'lesson-1b-1',
          title: 'Bài 2 · Daily Life',
          cards: [
            { id: 'c5', type: 'vocab', formula: '', ko: '커피', rom: 'keopi', en: 'Coffee', vi: 'Cà phê', example: '아침에 커피를 마셔요.', status: 'unlearned' },
            { id: 'c6', type: 'vocab', formula: '', ko: '도서관', rom: 'doseogwan', en: 'Library', vi: 'Thư viện', example: '도서관에서 공부해요.', status: 'learned' }
          ]
        }
      ]
    },
    {
      id: 'deck-2a',
      title: '서울대 2A · Dual',
      track: 'topik',
      level: 'intermediate',
      lessons: [
        {
          id: 'lesson-2a-1',
          title: 'Bài 3 · Experience',
          cards: [
            { id: 'c7', type: 'grammar', formula: 'V-(으)ㄴ 적이 있다', ko: '한국에 가 본 적이 있어요.', rom: 'hanguge ga bon jeogi isseoyo', en: 'I have been to Korea.', vi: 'Đã từng làm gì đó.', example: '한국에 가 본 적이 있어요.', status: 'unlearned' }
          ]
        }
      ]
    }
  ]
};

let state = loadState();

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    const merged = {
      ...structuredClone(DEFAULT_STATE),
      ...parsed,
      profile: { ...DEFAULT_STATE.profile, ...(parsed.profile || {}) },
      prefs: { ...DEFAULT_STATE.prefs, ...(parsed.prefs || {}) },
      stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) }
    };
    if (!['parallel', 'ko', 'en'].includes(merged.prefs.priority)) {
      merged.prefs.priority = 'parallel';
    }
    return merged;
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function setPriorityMode(mode) {
  if (!['parallel', 'ko', 'en'].includes(mode)) return;
  state.prefs.priority = mode;
  if (state.session) state.session.revealed = false;
  saveState();
  render();
}

function speak(text, lang) {
  if (!('speechSynthesis' in window) || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = lang;
  window.speechSynthesis.speak(u);
}

function esc(s = '') {
  return String(s).replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function getActiveDeck() {
  return state.decks.find((d) => d.id === state.prefs.activeDeckId) || state.decks[0];
}

function getActiveLesson(deck = getActiveDeck()) {
  return deck?.lessons.find((l) => l.id === state.prefs.activeLessonId) || deck?.lessons[0];
}

function allCards() {
  return state.decks.flatMap((d) => d.lessons.flatMap((l) => l.cards.map((c) => ({ ...c, deckId: d.id, deckTitle: d.title, lessonId: l.id, lessonTitle: l.title }))));
}

function applyChrome() {
  const app = document.getElementById('app');
  app.dataset.radius = state.prefs.radius;
  app.dataset.density = state.prefs.density;
  document.documentElement.style.setProperty('--font-scale', String(state.prefs.fontScale || 1));

  document.getElementById('brandTitle').textContent = state.profile.appName || 'HangFlash';
  document.getElementById('streakPill').textContent = `🍓 ${state.stats.streak}`;
  document.getElementById('xpPill').textContent = `✨ ${state.stats.xp} XP`;

  const iconBtn = document.getElementById('brandIconBtn');
  iconBtn.innerHTML = state.profile.iconDataUrl
    ? `<img src="${esc(state.profile.iconDataUrl)}" alt="icon" />`
    : esc(state.profile.iconEmoji || '🐾');

  document.querySelectorAll('.nav-btn').forEach((btn) => {
    btn.classList.toggle('is-active', btn.dataset.tab === state.tab);
  });
}

function renderPriorityStrip(activeMode = state.prefs.priority) {
  const items = [
    ['parallel', '🇰🇷+🇬🇧 Song song'],
    ['ko', '🇰🇷 Ưu tiên Hàn'],
    ['en', '🇬🇧 Ưu tiên Anh']
  ];
  return `<div class="priority-strip">${items.map(([k, label]) =>
    `<button type="button" class="chip ${activeMode === k ? 'is-active' : ''}" data-priority="${k}">${label}</button>`
  ).join('')}</div>`;
}

function render() {
  applyChrome();
  const root = document.getElementById('viewRoot');
  if (state.session) {
    renderSession(root);
    return;
  }
  if (state.tab === 'home') renderHome(root);
  else if (state.tab === 'roadmap') renderRoadmap(root);
  else if (state.tab === 'decks') renderDecks(root);
  else renderSettings(root);
}

function renderHome(root) {
  const deck = getActiveDeck();
  const cards = allCards();
  const unlearned = cards.filter((c) => c.status !== 'learned');
  const learned = cards.filter((c) => c.status === 'learned');
  const quizCard = cards[state.stats.answeredQuiz % Math.max(1, cards.length)];
  const options = cards.slice(0, 4).map((c) => c.vi);
  const mode = state.prefs.priority;

  root.innerHTML = `
    <div class="span-full">
      <div class="muted">Chào, ${esc(state.profile.name)}</div>
      <h1 class="page-h1">${esc(state.profile.greeting)}</h1>
    </div>

    <section class="hero-slate">
      <span class="hero-tag">${deck.track === 'grammar' ? 'Ngữ pháp' : 'Lộ trình'}</span>
      <h2 class="hero-title">${esc(deck.title)}</h2>
      <p class="hero-sub">${deck.lessons.length} bài · Sửa form, thêm hoặc xoá khung trực tiếp</p>
      <div class="trio-grid">
        <button type="button" class="btn light" id="homeStartBtn">Học ngay</button>
        <button type="button" class="btn" id="homeReviewBtn">Ôn tập</button>
        <button type="button" class="btn" id="homeQuizBtn">Kiểm tra</button>
      </div>
      <div class="hero-actions">
        <button type="button" class="btn sm" id="homeRenameBtn">✏️ Đổi tên</button>
        <button type="button" class="btn sm" id="homeAddLessonBtn">+ Bài mới</button>
      </div>
    </section>

    <div class="stack">
      <div class="banner-warm" id="bannerUnlearned">
        <div>
          <div style="font-weight:800;font-size:17px">📌 Học lại từ chưa thuộc</div>
          <div style="font-size:13px;opacity:.9">${unlearned.length} từ chưa thuộc · ${learned.length} từ đã thuộc</div>
        </div>
        <span>›</span>
      </div>

      <div class="banner-sage" id="bannerQuiz">
        <div>
          <div style="font-weight:800;font-size:17px">🎀 Kiểm tra</div>
          <div style="font-size:13px;opacity:.9">Hàn · Anh · Việt · ${esc(deck.title)}</div>
        </div>
        <span>›</span>
      </div>

      <div class="card">
        <div class="row-between">
          <strong>Câu hỏi ôn nhanh</strong>
          <span class="muted">${state.stats.correctQuiz}/${state.stats.answeredQuiz} đúng</span>
        </div>
        ${mode !== 'en' ? `<div style="margin-top:8px;font-size:20px;font-weight:800">${esc(quizCard.ko)}</div>` : ''}
        ${mode !== 'ko' ? `<div class="muted">${esc(quizCard.en)}</div>` : ''}
        <div class="quiz-options">
          ${options.map((opt) => `<button type="button" class="quiz-opt" data-ans="${esc(opt)}">${esc(opt)}</button>`).join('')}
        </div>
      </div>
    </div>

    <div class="stack span-full">
      <div class="section-head">
        <h3 class="section-title">Học phần của bạn</h3>
        <button type="button" class="link-btn" id="goDecksBtn">Tất cả</button>
      </div>
      ${state.decks.map((d) => {
        const count = d.lessons.reduce((s, l) => s + l.cards.length, 0);
        return `
          <div class="deck-row">
            <div class="row">
              <div class="deck-thumb">🐾</div>
              <div>
                <div style="font-weight:800">${esc(d.title)}</div>
                <div class="muted">${count} thẻ · 🇰🇷 &amp; 🇬🇧 · ${d.lessons.length} bài</div>
              </div>
            </div>
            <button type="button" class="icon-sq" data-edit-deck="${d.id}" aria-label="Sửa học phần">✏️</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('homeStartBtn').onclick = () => startSession(deck.lessons[0]?.cards || [], deck.title);
  document.getElementById('homeReviewBtn').onclick = () => startSession(unlearned.length ? unlearned : cards, 'Ôn tập');
  document.getElementById('homeQuizBtn').onclick = () => openLessonSheet(deck, getActiveLesson(deck));
  document.getElementById('homeRenameBtn').onclick = () => openDeckModal(deck);
  document.getElementById('homeAddLessonBtn').onclick = () => openLessonModal(deck);
  document.getElementById('bannerUnlearned').onclick = () => startSession(unlearned.length ? unlearned : cards, 'Từ chưa thuộc');
  document.getElementById('bannerQuiz').onclick = () => openLessonSheet(deck, getActiveLesson(deck));
  document.getElementById('goDecksBtn').onclick = () => { state.tab = 'decks'; saveState(); render(); };

  root.querySelectorAll('.quiz-opt').forEach((btn) => {
    btn.onclick = () => {
      state.stats.answeredQuiz += 1;
      if (btn.dataset.ans === quizCard.vi) {
        btn.classList.add('is-right');
        state.stats.correctQuiz += 1;
        state.stats.xp += 10;
      } else {
        btn.classList.add('is-wrong');
      }
      saveState();
      setTimeout(render, 450);
    };
  });

  root.querySelectorAll('[data-edit-deck]').forEach((btn) => {
    btn.onclick = () => {
      const target = state.decks.find((d) => d.id === btn.dataset.editDeck);
      if (target) openDeckModal(target);
    };
  });
}

function renderRoadmap(root) {
  const tracks = [
    ['seoul', '서울대 (1A–6B)'],
    ['topik', 'TOPIK'],
    ['grammar', 'Ngữ pháp']
  ];
  const levels = [
    ['all', 'Tất cả'],
    ['beginner', 'Sơ cấp'],
    ['intermediate', 'Trung cấp'],
    ['advanced', 'Cao cấp']
  ];

  const filtered = state.decks.filter((d) =>
    (state.prefs.track ? d.track === state.prefs.track : true) &&
    (state.prefs.level === 'all' ? true : d.level === state.prefs.level)
  );
  const deck = filtered.find((d) => d.id === state.prefs.activeDeckId) || filtered[0] || state.decks[0];
  const lesson = getActiveLesson(deck);
  const mode = state.prefs.priority;

  root.innerHTML = `
    <div class="span-full stack">
      <h1 class="page-h1">Lộ trình song ngữ</h1>
      ${renderPriorityStrip(mode)}
      <div class="filter-row">
        ${tracks.map(([k, label]) => `<button type="button" class="chip ${state.prefs.track === k ? 'is-active' : ''}" data-track="${k}">${label}</button>`).join('')}
      </div>
      <div class="filter-row">
        ${levels.map(([k, label]) => `<button type="button" class="chip ${state.prefs.level === k ? 'is-active' : ''}" data-level="${k}">${label}</button>`).join('')}
      </div>
    </div>

    <section class="hero-slate span-full">
      <span class="hero-tag">Ngữ pháp</span>
      <h2 class="hero-title">${esc(deck.title)}</h2>
      <p class="hero-sub">${deck.lessons.length} bài · Sửa form, thêm hoặc xoá khung trực tiếp</p>
      <div class="hero-actions">
        <button type="button" class="btn light" id="rmStartBtn">Học ngay</button>
        <button type="button" class="btn" id="rmRenameBtn">✏️ Đổi tên</button>
        <button type="button" class="btn" id="rmAddLessonBtn">+ Bài mới</button>
      </div>
    </section>

    <div class="filter-row span-full">
      ${state.decks.map((d) => `<button type="button" class="chip ${d.id === deck.id ? 'is-active' : ''}" data-pick-deck="${d.id}">${esc(d.title)}</button>`).join('')}
    </div>

    <div class="span-full">
      <button type="button" class="btn slate" id="addGrammarBtn">+ Thêm khung ngữ pháp</button>
    </div>

    <div class="stack span-full">
      ${(lesson?.cards || []).map((c) => `
        <div class="card">
          <div class="row-between">
            <div class="muted">${esc(deck.title)} · ${esc(lesson.title)}</div>
            <div class="row">
              <button type="button" class="icon-sq" data-edit-card="${c.id}">✏️</button>
              <button type="button" class="icon-sq" data-del-card="${c.id}">🗑️</button>
            </div>
          </div>
          ${mode !== 'en' ? `<div style="font-size:20px;font-weight:800;margin-top:4px">${esc(c.ko)}</div>` : ''}
          ${c.formula ? `<div class="formula-pill">${esc(c.formula)}</div>` : ''}
          <div class="muted">${esc(c.vi)}</div>
          ${mode !== 'ko' ? `<div class="muted" style="margin-top:4px">“${esc(c.example || c.en)}”</div>` : ''}
          <div class="row" style="margin-top:10px">
            ${mode !== 'en' ? `<button type="button" class="btn sm" data-speak-ko="${esc(c.ko)}">🔈 Hàn</button>` : ''}
            ${mode !== 'ko' ? `<button type="button" class="btn sm" data-speak-en="${esc(c.en)}">🔈 Anh</button>` : ''}
            <button type="button" class="btn sm" data-open-sheet="${c.id}">Mở sheet bài</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  root.querySelectorAll('[data-track]').forEach((b) => b.onclick = () => { state.prefs.track = b.dataset.track; saveState(); render(); });
  root.querySelectorAll('[data-level]').forEach((b) => b.onclick = () => { state.prefs.level = b.dataset.level; saveState(); render(); });
  root.querySelectorAll('[data-pick-deck]').forEach((b) => b.onclick = () => { state.prefs.activeDeckId = b.dataset.pickDeck; saveState(); render(); });
  document.getElementById('rmStartBtn').onclick = () => openLessonSheet(deck, lesson);
  document.getElementById('rmRenameBtn').onclick = () => openDeckModal(deck);
  document.getElementById('rmAddLessonBtn').onclick = () => openLessonModal(deck);
  document.getElementById('addGrammarBtn').onclick = () => openCardModal(deck, lesson);

  root.querySelectorAll('[data-speak-ko]').forEach((b) => b.onclick = () => speak(b.dataset.speakKo, 'ko-KR'));
  root.querySelectorAll('[data-speak-en]').forEach((b) => b.onclick = () => speak(b.dataset.speakEn, 'en-US'));
  root.querySelectorAll('[data-open-sheet]').forEach((b) => b.onclick = () => openLessonSheet(deck, lesson));
  root.querySelectorAll('[data-edit-card]').forEach((b) => b.onclick = () => {
    const card = lesson.cards.find((x) => x.id === b.dataset.editCard);
    if (card) openCardModal(deck, lesson, card);
  });
  root.querySelectorAll('[data-del-card]').forEach((b) => b.onclick = () => {
    lesson.cards = lesson.cards.filter((x) => x.id !== b.dataset.delCard);
    saveState();
    render();
  });
}

function renderDecks(root) {
  const cards = allCards();
  const unlearned = cards.filter((c) => c.status !== 'learned');
  const learned = cards.filter((c) => c.status === 'learned');

  root.innerHTML = `
    <div class="span-full row-between">
      <h1 class="page-h1">Bộ thẻ</h1>
      <button type="button" class="btn slate sm" id="quickReviewBtn">⚡ Ôn nhanh</button>
    </div>
    <div class="card span-full row-between">
      <div><strong>📌 Chưa thuộc:</strong> ${unlearned.length} · <strong>✅ Đã thuộc:</strong> ${learned.length}</div>
      <button type="button" class="btn sm" id="reviewLearnedBtn">Ôn đã thuộc</button>
    </div>
    <div class="stack span-full">
      ${state.decks.map((d) => {
        const total = d.lessons.reduce((s, l) => s + l.cards.length, 0);
        return `
          <div class="deck-row">
            <div>
              <div style="font-weight:800">${esc(d.title)}</div>
              <div class="muted">${d.lessons.length} bài · ${total} thẻ</div>
            </div>
            <button type="button" class="btn slate sm" data-sheet-deck="${d.id}">Mở bài</button>
          </div>
        `;
      }).join('')}
    </div>
  `;

  document.getElementById('quickReviewBtn').onclick = () => startSession(unlearned.length ? unlearned : cards, 'Ôn nhanh');
  document.getElementById('reviewLearnedBtn').onclick = () => startSession(learned.length ? learned : cards, 'Ôn lại từ đã thuộc');
  root.querySelectorAll('[data-sheet-deck]').forEach((b) => b.onclick = () => {
    const d = state.decks.find((x) => x.id === b.dataset.sheetDeck);
    if (d) openLessonSheet(d, d.lessons[0]);
  });
}

function renderSettings(root) {
  const tab = state.settingsTab;
  root.innerHTML = `
    <div class="span-full">
      <h1 class="page-h1">Cài đặt &amp; Hồ sơ</h1>
      <div class="filter-row" style="margin-top:8px">
        <button type="button" class="chip ${tab === 'content' ? 'is-active' : ''}" data-stab="content">Nội dung</button>
        <button type="button" class="chip ${tab === 'frame' ? 'is-active' : ''}" data-stab="frame">Khung &amp; ưu tiên</button>
        <button type="button" class="chip ${tab === 'data' ? 'is-active' : ''}" data-stab="data">Icon &amp; dữ liệu</button>
      </div>
    </div>

    ${tab === 'content' ? `
      <div class="card span-full stack">
        <strong>Hồ sơ hiển thị</strong>
        <button type="button" class="btn slate" id="openProfileBtn">Tuỳ chỉnh hồ sơ</button>
        <div class="muted">Tên: ${esc(state.profile.name)} · Câu chào: ${esc(state.profile.greeting)}</div>
      </div>
    ` : ''}

    ${tab === 'frame' ? `
      <div class="card span-full stack">
        <strong>Chế độ ưu tiên</strong>
        ${renderPriorityStrip(state.prefs.priority)}
        <label class="muted">Bo góc</label>
        <select id="radiusSel">
          <option value="sharp" ${state.prefs.radius === 'sharp' ? 'selected' : ''}>Gọn (12px)</option>
          <option value="round" ${state.prefs.radius === 'round' ? 'selected' : ''}>Bo mềm (20px)</option>
          <option value="pill" ${state.prefs.radius === 'pill' ? 'selected' : ''}>Viên (26px)</option>
        </select>
        <label class="muted">Mật độ</label>
        <select id="densitySel">
          <option value="compact" ${state.prefs.density === 'compact' ? 'selected' : ''}>Gọn</option>
          <option value="normal" ${state.prefs.density === 'normal' ? 'selected' : ''}>Vừa</option>
          <option value="spacious" ${state.prefs.density === 'spacious' ? 'selected' : ''}>Thoáng</option>
        </select>
      </div>
    ` : ''}

    ${tab === 'data' ? `
      <div class="card span-full stack">
        <strong>Icon &amp; Sao lưu JSON</strong>
        <input type="file" id="iconUpload" accept="image/*" />
        <div class="row">
          <button type="button" class="btn slate" id="exportBtn">Xuất JSON</button>
          <label class="btn" style="cursor:pointer">Nhập JSON <input type="file" id="importInput" accept="application/json" hidden /></label>
          <button type="button" class="btn" id="resetBtn">Đặt lại mặc định</button>
        </div>
      </div>
    ` : ''}
  `;

  root.querySelectorAll('[data-stab]').forEach((b) => b.onclick = () => { state.settingsTab = b.dataset.stab; saveState(); render(); });
  document.getElementById('openProfileBtn')?.addEventListener('click', openProfileModal);
  document.getElementById('radiusSel')?.addEventListener('change', (e) => { state.prefs.radius = e.target.value; saveState(); render(); });
  document.getElementById('densitySel')?.addEventListener('change', (e) => { state.prefs.density = e.target.value; saveState(); render(); });

  document.getElementById('iconUpload')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => { state.profile.iconDataUrl = String(reader.result || ''); saveState(); render(); };
    reader.readAsDataURL(file);
  });

  document.getElementById('exportBtn')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'hangflash-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('importInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const next = JSON.parse(String(reader.result || '{}'));
        if (Array.isArray(next.decks)) { state = { ...DEFAULT_STATE, ...next, session: null }; saveState(); render(); }
      } catch {}
    };
    reader.readAsText(file);
  });

  document.getElementById('resetBtn')?.addEventListener('click', () => {
    state = structuredClone(DEFAULT_STATE);
    saveState();
    render();
  });
}

function startSession(cards, title) {
  if (!cards.length) return;
  state.session = { title, cards, index: 0, revealed: false, learnedCount: 0, reviewCount: 0, done: false };
  render();
}

function renderSession(root) {
  const s = state.session;
  if (s.done) {
    root.innerHTML = `
      <div class="card span-full stack">
        <h2 class="hero-title">Xong phiên · ${esc(s.title)}</h2>
        <div class="muted">Đã thuộc: ${s.learnedCount} · Cần ôn lại: ${s.reviewCount}</div>
        <button type="button" class="btn slate" id="finishBtn">Quay lại lộ trình</button>
      </div>
    `;
    document.getElementById('finishBtn').onclick = () => { state.session = null; render(); };
    return;
  }

  const card = s.cards[s.index];
  const mode = state.prefs.priority;
  const showKo = mode !== 'en';
  const showEn = mode !== 'ko';

  root.innerHTML = `
    <div class="span-full row-between">
      <button type="button" class="link-btn" id="backSessBtn">← Quay lại</button>
      <div class="muted">${esc(s.title)} · ${s.index + 1}/${s.cards.length}</div>
    </div>

    <div class="span-full">${renderPriorityStrip(mode)}</div>

    <div class="card span-full">
      <div class="session-dual">
        ${showKo ? `
          <div class="lang-panel">
            <div class="lang-kicker">🇰🇷 KOREAN</div>
            <div class="lang-main">${esc(card.ko)}</div>
            <div class="lang-rom">[${esc(card.rom || '')}]</div>
            <button type="button" class="btn sm" id="playKoBtn">🔈 Nghe Hàn</button>
          </div>
        ` : ''}
        ${showEn ? `
          <div class="lang-panel">
            <div class="lang-kicker">🇬🇧 ENGLISH</div>
            <div class="lang-main">${esc(card.en)}</div>
            <div class="lang-rom">${mode === 'parallel' ? 'Parallel' : 'Priority'}</div>
            <button type="button" class="btn sm" id="playEnBtn">🔈 Nghe Anh</button>
          </div>
        ` : ''}
      </div>
      <div class="muted" style="text-align:center;margin-top:10px">Chạm để lật xem nghĩa tiếng Việt &amp; ví dụ</div>
      ${s.revealed ? `
        <div class="reveal-box">
          <div style="font-weight:800">${esc(card.vi)}</div>
          <div class="muted" style="margin-top:4px">${esc(card.example || '')}</div>
        </div>
      ` : ''}
    </div>

    <div class="mark-row span-full">
      <button type="button" class="btn mark-ok" id="markOkBtn">✅ Đã thuộc</button>
      <button type="button" class="btn mark-warn" id="markWarnBtn">📌 Chưa thuộc</button>
    </div>

    <div class="session-bottom span-full">
      <button type="button" class="btn" id="flipBtn">${s.revealed ? 'Ẩn nghĩa' : 'Lật xem Việt'}</button>
      <button type="button" class="btn slate" id="nextBtn">Tiếp →</button>
    </div>
  `;

  document.getElementById('backSessBtn').onclick = () => { state.session = null; render(); };
  document.getElementById('playKoBtn')?.addEventListener('click', () => speak(card.ko, 'ko-KR'));
  document.getElementById('playEnBtn')?.addEventListener('click', () => speak(card.en, 'en-US'));
  document.getElementById('flipBtn').onclick = () => { s.revealed = !s.revealed; render(); };

  const setStatus = (status) => {
    for (const d of state.decks) {
      for (const l of d.lessons) {
        const target = l.cards.find((c) => c.id === card.id);
        if (target) target.status = status;
      }
    }
    if (status === 'learned') { s.learnedCount += 1; state.stats.xp += 15; }
    else s.reviewCount += 1;
    saveState();
    nextCard();
  };

  const nextCard = () => {
    if (s.index + 1 >= s.cards.length) s.done = true;
    else { s.index += 1; s.revealed = false; }
    render();
  };

  document.getElementById('markOkBtn').onclick = () => setStatus('learned');
  document.getElementById('markWarnBtn').onclick = () => setStatus('unlearned');
  document.getElementById('nextBtn').onclick = nextCard;
}

function openModal(html, onBind) {
  const root = document.getElementById('modalRoot');
  root.classList.remove('hidden');
  root.innerHTML = `<div class="sheet-card"><div class="sheet-handle"></div>${html}</div>`;
  root.onclick = (e) => { if (e.target === root) closeModal(); };
  onBind?.(root);
}

function closeModal() {
  const root = document.getElementById('modalRoot');
  root.classList.add('hidden');
  root.innerHTML = '';
}

function openProfileModal() {
  openModal(`
    <div class="row-between"><strong>Tuỳ chỉnh hồ sơ</strong><button type="button" class="icon-sq" id="mClose">✕</button></div>
    <label class="muted">Tên hiển thị</label><input id="pName" value="${esc(state.profile.name)}" />
    <label class="muted">Tên ứng dụng</label><input id="pApp" value="${esc(state.profile.appName)}" />
    <label class="muted">Câu chào màn hình chính</label><input id="pGreet" value="${esc(state.profile.greeting)}" />
    <div class="row"><button type="button" class="btn" id="mCancel">Huỷ</button><button type="button" class="btn slate" id="mSave">Lưu</button></div>
  `, (root) => {
    root.querySelector('#mClose').onclick = root.querySelector('#mCancel').onclick = closeModal;
    root.querySelector('#mSave').onclick = () => {
      state.profile.name = root.querySelector('#pName').value.trim() || state.profile.name;
      state.profile.appName = root.querySelector('#pApp').value.trim() || 'HangFlash';
      state.profile.greeting = root.querySelector('#pGreet').value.trim() || state.profile.greeting;
      saveState(); closeModal(); render();
    };
  });
}

function openDeckModal(deck) {
  openModal(`
    <div class="row-between"><strong>Sửa học phần</strong><button type="button" class="icon-sq" id="mClose">✕</button></div>
    <input id="dTitle" value="${esc(deck.title)}" />
    <div class="row"><button type="button" class="btn" id="mCancel">Huỷ</button><button type="button" class="btn slate" id="mSave">Lưu</button></div>
  `, (root) => {
    root.querySelector('#mClose').onclick = root.querySelector('#mCancel').onclick = closeModal;
    root.querySelector('#mSave').onclick = () => {
      deck.title = root.querySelector('#dTitle').value.trim() || deck.title;
      saveState(); closeModal(); render();
    };
  });
}

function openLessonModal(deck) {
  openModal(`
    <div class="row-between"><strong>Thêm bài mới</strong><button type="button" class="icon-sq" id="mClose">✕</button></div>
    <input id="lTitle" placeholder="Tên bài (vd: Bài 4 · Shopping)" />
    <div class="row"><button type="button" class="btn" id="mCancel">Huỷ</button><button type="button" class="btn slate" id="mSave">Tạo</button></div>
  `, (root) => {
    root.querySelector('#mClose').onclick = root.querySelector('#mCancel').onclick = closeModal;
    root.querySelector('#mSave').onclick = () => {
      const title = root.querySelector('#lTitle').value.trim();
      if (!title) return;
      const id = 'lesson-' + Date.now();
      deck.lessons.push({ id, title, cards: [] });
      state.prefs.activeLessonId = id;
      saveState(); closeModal(); render();
    };
  });
}

function openCardModal(deck, lesson, card = null) {
  openModal(`
    <div class="row-between"><strong>${card ? 'Sửa khung ngữ pháp' : 'Thêm khung ngữ pháp'}</strong><button type="button" class="icon-sq" id="mClose">✕</button></div>
    <input id="cFormula" placeholder="Công thức (vd: N + 에서)" value="${esc(card?.formula || '')}" />
    <input id="cKo" placeholder="Câu tiếng Hàn" value="${esc(card?.ko || '')}" />
    <input id="cEn" placeholder="Nghĩa tiếng Anh" value="${esc(card?.en || '')}" />
    <input id="cVi" placeholder="Giải thích tiếng Việt" value="${esc(card?.vi || '')}" />
    <input id="cEx" placeholder="Ví dụ" value="${esc(card?.example || '')}" />
    <div class="row"><button type="button" class="btn" id="mCancel">Huỷ</button><button type="button" class="btn slate" id="mSave">Lưu</button></div>
  `, (root) => {
    root.querySelector('#mClose').onclick = root.querySelector('#mCancel').onclick = closeModal;
    root.querySelector('#mSave').onclick = () => {
      const ko = root.querySelector('#cKo').value.trim();
      if (!ko) return;
      const payload = {
        id: card?.id || 'c-' + Date.now(),
        type: 'grammar',
        formula: root.querySelector('#cFormula').value.trim(),
        ko,
        rom: card?.rom || '',
        en: root.querySelector('#cEn').value.trim() || ko,
        vi: root.querySelector('#cVi').value.trim() || ko,
        example: root.querySelector('#cEx').value.trim() || ko,
        status: card?.status || 'unlearned'
      };
      if (card) {
        const idx = lesson.cards.findIndex((x) => x.id === card.id);
        lesson.cards[idx] = payload;
      } else {
        lesson.cards.push(payload);
      }
      saveState(); closeModal(); render();
    };
  });
}

function openLessonSheet(deck, lesson) {
  const learnedCount = (lesson?.cards || []).filter((c) => c.status === 'learned').length;
  const total = (lesson?.cards || []).length;
  let mode = 'flashcard';
  let prio = state.prefs.priority;
  let dir = state.prefs.direction;

  openModal(`
    <div class="row-between">
      <div>
        <div class="muted">${esc(deck.title)} · ✅ ${learnedCount}/${total} đã thuộc</div>
        <div style="font-size:20px;font-weight:800">${esc(lesson?.title || '')}</div>
      </div>
      <button type="button" class="icon-sq" id="mClose">✕</button>
    </div>
    <div class="choice-grid">
      <button type="button" class="choice-tile is-active" data-mode="flashcard">🐱 <strong>Flashcard</strong><div class="muted">Hàn + Anh song song</div></button>
      <button type="button" class="choice-tile" data-mode="quiz">🍓 <strong>Kiểm tra</strong><div class="muted">Hàn · Anh · Việt</div></button>
      <button type="button" class="choice-tile" data-mode="match">✨ <strong>Ghép từ</strong><div class="muted">Hàn ↔ Anh / Việt</div></button>
      <button type="button" class="choice-tile" data-mode="grammar">🎀 <strong>Ngữ pháp</strong><div class="muted">Công thức &amp; ví dụ</div></button>
    </div>
    <div class="row">
      <button type="button" class="chip ${prio === 'parallel' ? 'is-active' : ''}" data-p="parallel">Song song</button>
      <button type="button" class="chip ${prio === 'ko' ? 'is-active' : ''}" data-p="ko">Ưu tiên Hàn</button>
      <button type="button" class="chip ${prio === 'en' ? 'is-active' : ''}" data-p="en">Ưu tiên Anh</button>
    </div>
    <div class="row">
      <button type="button" class="chip ${dir === 'fwd' ? 'is-active' : ''}" data-dir="fwd">Đề → Việt</button>
      <button type="button" class="chip ${dir === 'rev' ? 'is-active' : ''}" data-dir="rev">Việt → Đề</button>
    </div>
    <button type="button" class="btn slate" id="goLearnBtn">Bắt đầu học nào 💕</button>
    <button type="button" class="btn" id="reviewLearnedLessonBtn">✅ Ôn lại từ đã thuộc của bài (${learnedCount})</button>
  `, (root) => {
    root.querySelector('#mClose').onclick = closeModal;
    root.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => {
      mode = b.dataset.mode;
      root.querySelectorAll('[data-mode]').forEach((x) => x.classList.toggle('is-active', x === b));
    });
    root.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => {
      prio = b.dataset.p;
      state.prefs.priority = prio;
      saveState();
      root.querySelectorAll('[data-p]').forEach((x) => x.classList.toggle('is-active', x === b));
    });
    root.querySelectorAll('[data-dir]').forEach((b) => b.onclick = () => {
      dir = b.dataset.dir;
      root.querySelectorAll('[data-dir]').forEach((x) => x.classList.toggle('is-active', x === b));
    });
    root.querySelector('#goLearnBtn').onclick = () => {
      state.prefs.priority = prio;
      state.prefs.direction = dir;
      saveState(); closeModal();
      startSession(lesson?.cards || [], `${deck.title} · ${mode}`);
    };
    root.querySelector('#reviewLearnedLessonBtn').onclick = () => {
      state.prefs.priority = prio;
      saveState();
      const doneCards = (lesson?.cards || []).filter((c) => c.status === 'learned');
      closeModal();
      startSession(doneCards.length ? doneCards : lesson?.cards || [], 'Ôn lại từ đã thuộc');
    };
  });
}

document.addEventListener('click', (e) => {
  const prioBtn = e.target.closest('[data-priority]');
  if (prioBtn && !prioBtn.closest('.modal-card, .sheet-card')) {
    setPriorityMode(prioBtn.dataset.priority);
  }
});

document.querySelectorAll('.nav-btn').forEach((btn) => {
  btn.onclick = () => {
    state.tab = btn.dataset.tab;
    state.session = null;
    saveState();
    render();
  };
});

document.getElementById('brandTitleBtn').onclick = openProfileModal;
document.getElementById('brandIconBtn').onclick = () => {
  const emojis = ['🐾', '🍓', '☁️', '🧸', '🌸'];
  const idx = emojis.indexOf(state.profile.iconEmoji);
  state.profile.iconDataUrl = '';
  state.profile.iconEmoji = emojis[(idx + 1) % emojis.length];
  saveState();
  render();
};

render();