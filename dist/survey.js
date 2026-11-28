import { LIKERT, ITEMS, RECENT_MONTH_PROMPT, TRAITS } from './survey-content.mjs';
import { RESULT_INTRO, SCORE_NOTE, LEVEL_LABELS, FEEDBACK, STRATEGIES, EXTRA_FEEDBACK, STRATEGY_INTRO, NO_STRATEGY, REFLECTIONS, LIMIT_NOTICE } from './feedback-content.mjs';
import { analyze, QUESTION_IDS } from './analysis.mjs';

const app = document.querySelector('#app');
const homeLink = document.querySelector('#home-link');
const answers = {};
const pages = [
  { title: '계획한 시각에 대한 생각', itemIds: ITEMS.filter((item) => item.trait === 'H1').map((item) => item.id) },
  { title: '과제를 시작할 때의 마음', itemIds: ITEMS.filter((item) => item.trait === 'H2').map((item) => item.id) },
  { title: '시작 시각에 대한 생각', itemIds: ITEMS.filter((item) => item.trait === 'H3').map((item) => item.id) },
];
let page = -1;

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
}

function goTop() { window.scrollTo(0, 0); }

function renderHome() {
  page = -1;
  app.innerHTML = `
    <section class="hero"><div>
      <p class="eyebrow">학업 시작을 이해하는 짧은 시간</p>
      <h1>시작은 왜<br><em>그 시각</em>이어야 할까?</h1>
      <p class="lead">계획한 시각을 놓쳤을 때, 과제가 부담스러울 때, 정각을 기다릴 때. 최근 한 달의 경험을 30개 문항으로 돌아보세요.</p>
      <button class="button" id="start">설문 시작하기</button>
      <div class="hero-meta"><span>평소 문항 30개</span><span>3개 영역 · 5점 척도</span><span>로그인 없이 바로 결과 확인</span></div>
    </div><div class="visual" aria-hidden="true"><div class="clock"><span class="clock-dot"></span><span class="clock-mark mark12">12</span><span class="clock-mark mark3">3</span><span class="clock-mark mark6">6</span><span class="clock-mark mark9">9</span></div><div class="float-card float-one"><b>19:17</b>지금 시작해도 될까?</div><div class="float-card float-two"><b>20:00</b>정각이 더 편할까?</div></div></section>
    <h2 class="section-title">내 생각을 차분히 살펴보기</h2>
    <section class="features"><article class="feature"><span class="icon">①</span><h3>계획과 시작</h3><p>계획한 시각을 놓쳤을 때의 생각을 살펴봅니다.</p></article><article class="feature"><span class="icon">②</span><h3>과제와 감정</h3><p>과제를 시작할 때의 불편함과 회피 욕구를 돌아봅니다.</p></article><article class="feature"><span class="icon">③</span><h3>시간 경계점</h3><p>정각과 30분을 시작 기준으로 느끼는 정도를 확인합니다.</p></article></section>`;
  app.querySelector('#start').addEventListener('click', () => { page = 0; renderPage(); });
  goTop();
}

function choiceBlock(item, number) {
  return `<fieldset class="question-block" data-question="${item.id}"><legend><span class="question-number">${number}</span>${escapeHtml(item.text)}</legend><div class="options">${LIKERT.map((option, index) => {
    const value = index + 1;
    const checked = answers[item.id] === value;
    return `<label class="option${checked ? ' selected' : ''}"><input type="radio" name="${item.id}" value="${value}" ${checked ? 'checked' : ''}><span>${escapeHtml(option)}</span></label>`;
  }).join('')}</div></fieldset>`;
}

function updateProgress() {
  const done = QUESTION_IDS.filter((id) => answers[id] !== undefined).length;
  const progress = app.querySelector('.progress');
  progress.setAttribute('aria-valuenow', done);
  progress.querySelector('.progress-fill').style.width = `${done / QUESTION_IDS.length * 100}%`;
  app.querySelector('.progress-caption').textContent = `전체 ${QUESTION_IDS.length}개 응답 중 ${done}개 완료`;
}

function renderPage() {
  const config = pages[page];
  const items = config.itemIds.map((id) => ITEMS.find((item) => item.id === id));
  app.innerHTML = `<section class="survey-wrap"><div class="survey-head"><h1>${escapeHtml(config.title)}</h1><span class="step-label">${page + 1} / ${pages.length} 페이지</span></div><div class="progress" role="progressbar" aria-label="설문 진행률" aria-valuemin="0" aria-valuemax="${QUESTION_IDS.length}" aria-valuenow="0"><div class="progress-fill"></div></div><p class="progress-caption"></p><p class="hint">${escapeHtml(RECENT_MONTH_PROMPT)}</p><div class="panel">${items.map((item, index) => choiceBlock(item, index + 1)).join('')}</div><p class="error" id="form-error" role="alert"></p><div class="survey-actions"><button class="button secondary" id="back">이전</button><button class="button" id="next">${page === pages.length - 1 ? '결과 보기' : '다음'}</button></div></section>`;
  updateProgress();
  app.querySelectorAll('input[type="radio"]').forEach((input) => input.addEventListener('change', (event) => {
    answers[event.target.name] = Number(event.target.value);
    event.target.closest('.options').querySelectorAll('.option').forEach((label) => label.classList.toggle('selected', label.contains(event.target)));
    updateProgress();
    app.querySelector('#form-error').textContent = '';
  }));
  app.querySelector('#back').addEventListener('click', () => { page = page === 0 ? -1 : page - 1; page === -1 ? renderHome() : renderPage(); });
  app.querySelector('#next').addEventListener('click', () => {
    const missing = config.itemIds.find((id) => answers[id] === undefined);
    if (missing) {
      app.querySelector('#form-error').textContent = '이 페이지의 모든 문항에 답해 주세요.';
      app.querySelector(`[data-question="${missing}"]`).scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }
    if (page < pages.length - 1) { page += 1; renderPage(); }
    else renderResults();
  });
  goTop();
}

function renderResults() {
  const { scores, levels, strategyTraits, extraKeys } = analyze(answers);
  const traits = TRAITS.map((trait) => {
    const score = scores[trait.id];
    const level = levels[trait.id];
    return `<article class="panel trait-card"><div class="trait-heading"><h3>${escapeHtml(trait.name)}</h3><strong>${score.toFixed(1)} / 5.0</strong></div><div class="bar" role="img" aria-label="5점 만점 중 ${score.toFixed(1)}점"><span style="width:${score / 5 * 100}%"></span></div><span class="level-badge level-${level.toLowerCase()}">${LEVEL_LABELS[level]}</span><p class="trait-description">${escapeHtml(trait.description)}</p><p class="feedback-text">${escapeHtml(FEEDBACK[trait.id][level])}</p></article>`;
  }).join('');
  const strategies = strategyTraits.flatMap((traitId) => {
    const trait = TRAITS.find((entry) => entry.id === traitId);
    return STRATEGIES[traitId].map((strategy) => `<article class="guide-item"><span class="strategy-label">${escapeHtml(trait.name)} · 선택적으로 알아보기</span><h3>${escapeHtml(strategy.title)}</h3><p>${escapeHtml(strategy.text)}</p></article>`);
  }).join('');
  const insights = extraKeys.map((key) => `<p>${escapeHtml(EXTRA_FEEDBACK[key])}</p>`).join('');
  app.innerHTML = `<section class="results-wrap">
    <span class="result-kicker">나의 응답 살펴보기</span><h1>학업 시작 성향 결과</h1>
    <p class="result-intro">${escapeHtml(RESULT_INTRO)}</p>
    <section class="result-section"><h2>세 영역의 평균 점수와 해석</h2><p class="section-lead">${escapeHtml(SCORE_NOTE)}</p><div class="trait-grid">${traits}</div></section>
    <section class="result-section"><h2>선택적으로 알아볼 방법</h2><p class="section-lead">${escapeHtml(STRATEGY_INTRO)}</p><div class="guide">${strategies || `<p class="quiet">${escapeHtml(NO_STRATEGY)}</p>`}</div></section>
    <section class="result-section"><h2>결과를 읽는 방법</h2><div class="insight-list">${insights}</div></section>
    <section class="result-section"><h2>나에게 묻기</h2><ol class="reflection-list">${REFLECTIONS.map((text) => `<li>${escapeHtml(text)}</li>`).join('')}</ol></section>
    <aside class="limit-notice"><h2>결과를 읽을 때</h2><p>${escapeHtml(LIMIT_NOTICE)}</p></aside>
    <div class="result-actions"><button class="button" id="restart">처음부터 다시 하기</button></div>
  </section>`;
  app.querySelector('#restart').addEventListener('click', () => { for (const key of Object.keys(answers)) delete answers[key]; renderHome(); });
  goTop();
}

homeLink.addEventListener('click', (event) => { event.preventDefault(); renderHome(); });
renderHome();
