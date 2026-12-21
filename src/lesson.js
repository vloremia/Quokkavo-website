const greetings = { fr: 'Bonjour', es: 'Hola', de: 'Hallo', ja: 'こんにちは' };
const greeting = document.querySelector('.translation strong');
const languages = document.querySelectorAll('[data-lang]');
for (const button of languages) {
  button.addEventListener('click', () => {
    for (const item of languages) item.setAttribute('aria-pressed', String(item === button));
    greeting.lang = button.dataset.lang;
    greeting.textContent = greetings[greeting.lang];
  });
}

const pairs = [
  ['Merci', 'Thank you'],
  ['Bonjour', 'Hello'],
  ['Au revoir', 'Goodbye'],
  ['Bonsoir', 'Good evening'],
];
const step = document.querySelector('#step');
const bars = document.querySelectorAll('.meter span');
const question = document.querySelector('#question');
const choices = document.querySelector('#choices');
const feedback = document.querySelector('#feedback');
const next = document.querySelector('#next');
const answers = [];
let reviewing = false;

function shuffledChoices() {
  const options = pairs.map((pair) => pair[1]);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return options;
}

function answer(index, selected) {
  if (answers.length !== index) return;
  const [word, translation] = pairs[index];
  answers.push(selected);
  const correct = translation === selected;
  for (const button of choices.children) {
    button.disabled = true;
    if (button.textContent === translation) button.classList.add('right');
    else if (button.textContent === selected) button.classList.add('wrong');
  }
  bars[index].className = correct ? 'right' : 'wrong';
  feedback.className = correct ? 'success' : 'correction';
  feedback.textContent =
    (correct ? 'Correct! +5 XP. ' : 'Not quite. ') + word + ' means “' + translation + '”.';
  next.textContent = answers.length === pairs.length ? 'See results' : 'Next';
  next.hidden = false;
  next.focus({ preventScroll: true });
}

function promptWord() {
  const index = answers.length;
  step.textContent = index + 1 + ' / ' + pairs.length;
  bars[index].className = 'active';
  const word = document.createElement('em');
  word.lang = 'fr';
  word.textContent = pairs[index][0].toLowerCase();
  question.replaceChildren('What does ', word, ' mean?');
  feedback.textContent = '';
  next.hidden = true;
  choices.className = 'answers';
  choices.replaceChildren();
  for (const option of shuffledChoices()) {
    const button = document.createElement('button');
    button.textContent = option;
    button.addEventListener('click', () => answer(index, option));
    choices.append(button);
  }
}

function results() {
  reviewing = true;
  step.textContent = 'Review';
  choices.className = 'review';
  choices.replaceChildren();
  let score = 0;
  pairs.forEach(([word, translation], i) => {
    const matched = answers[i] === translation;
    if (matched) score++;
    const row = document.createElement('p');
    const french = document.createElement('strong');
    french.lang = 'fr';
    french.textContent = word;
    row.append(french, ' — ' + translation);
    const result = document.createElement('span');
    result.className = matched ? 'success' : 'correction';
    result.textContent = matched ? '✓ Correct' : 'You chose “' + answers[i] + '”';
    row.append(result);
    choices.append(row);
  });
  const perfect = score === pairs.length;
  question.textContent = score + ' out of 4 correct' + (perfect ? '!' : '');
  feedback.className = 'xp';
  feedback.textContent = score * 5 + (perfect ? 5 : 0) + ' XP' + (perfect ? ' · Includes 5 bonus XP' : '');
  next.textContent = 'Try again';
}

next.addEventListener('click', () => {
  if (reviewing) {
    answers.length = 0;
    reviewing = false;
    for (const bar of bars) bar.className = '';
  }
  if (answers.length === pairs.length) results();
  else promptWord();
  question.focus();
});

promptWord();
function focusLesson() {
  question.focus({ preventScroll: true });
}
for (const link of document.querySelectorAll('a[href="#lesson"]')) {
  link.addEventListener('click', () => requestAnimationFrame(focusLesson));
}
// A cross-page fragment jump can reset focus after deferred scripts run.
window.addEventListener('pageshow', () => {
  if (location.hash === '#lesson') requestAnimationFrame(focusLesson);
});
