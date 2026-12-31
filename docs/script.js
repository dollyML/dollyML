const root = document.documentElement;
root.classList.add('js');

const $ = (id) => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const panels = [...document.querySelectorAll('.panel')];
const pageUrl = location.pathname + location.search;

for (const list of document.querySelectorAll('.skills')) {
  [...list.children].forEach((item, i) => item.style.setProperty('--i', i));
}

// Les boutons se remplissent depuis la position du pointeur.
document.addEventListener('pointerover', (event) => {
  const button = event.target.closest?.('.btn');
  if (!button || button.contains(event.relatedTarget)) return;
  const box = button.getBoundingClientRect();
  button.style.setProperty('--x', `${event.clientX - box.left}px`);
  button.style.setProperty('--y', `${event.clientY - box.top}px`);
});

/* ---------- Panneaux de compétences ---------- */

const tileOf = (panel) => document.querySelector(`.tile[href="#${panel.id}"]`);
const current = () => panels.find((panel) => panel.open);

function setNames(element, on) {
  if (!element) return;
  element.style.viewTransitionName = on ? 'panel' : '';
  element.querySelector('.art').style.viewTransitionName = on ? 'art' : '';
}

// Affiche le panneau demandé (ou aucun) en transformant l'élément de départ en élément d'arrivée.
function show(next) {
  const previous = current();
  if (previous === next) return;
  const from = previous ?? tileOf(next);
  const to = next ?? tileOf(previous);

  const update = () => {
    setNames(from, false);
    previous?.close();
    previous?.classList.remove('open');
    if (next) {
      next.showModal();
      next.scrollTop = 0;
      next.classList.add('open');
    } else {
      tileOf(previous).focus({ preventScroll: true });
    }
    setNames(to, true);
    updateWheel();
  };

  if (!document.startViewTransition || calm.matches) {
    update();
    setNames(to, false);
    return;
  }
  setNames(from, true);
  root.classList.toggle('same-art', !(previous && next));
  const transition = document.startViewTransition(update);
  transition.ready.catch(() => {});
  transition.finished.finally(() => {
    // Une autre transition a pu commencer entre-temps.
    if (latest === transition) setNames(to, false);
  });
  latest = transition;
}
let latest;

const fromHash = () => panels.find((panel) => `#${panel.id}` === location.hash);

function open(id) {
  const state = { panel: true };
  if (current()) history.replaceState(history.state, '', `#${id}`);
  else history.pushState(state, '', `#${id}`);
  show($(id));
}

// Le bouton « retour » du téléphone ferme aussi le panneau.
function close() {
  if (history.state?.panel) {
    history.back();
  } else {
    history.replaceState(null, '', pageUrl);
    show(undefined);
  }
}

window.addEventListener('popstate', () => show(fromHash()));

document.addEventListener('click', (event) => {
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  const link = event.target.closest('.tile, [data-open], [data-swap], [data-close], [data-project]');
  if (!link) return;
  event.preventDefault();
  const id = link.hash.slice(1);
  if ('close' in link.dataset) {
    close();
  } else if ('project' in link.dataset) {
    history.replaceState(null, '', `#${id}`);
    show(undefined);
    const project = $(id);
    latest?.finished.finally(() => goTo(project)) ?? goTo(project);
  } else {
    open(id);
  }
});

function goTo(project) {
  project.scrollIntoView({ block: 'center' });
  project.classList.add('hit');
  setTimeout(() => project.classList.remove('hit'), 1800);
}

for (const panel of panels) {
  panel.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
}

/* ---------- Web : dessiner un bouton ---------- */

$('radius').addEventListener('input', ({ target }) => {
  $('sample').style.borderRadius = `${target.value}px`;
  $('radius-out').textContent = `${target.value} px`;
});
const swatches = [...document.querySelectorAll('.swatches button')];
for (const swatch of swatches) {
  swatch.style.backgroundColor = swatch.dataset.bg;
  swatch.addEventListener('click', () => {
    $('sample').style.backgroundColor = swatch.dataset.bg;
    $('sample').style.color = swatch.dataset.ink;
    for (const other of swatches) other.setAttribute('aria-pressed', other === swatch);
  });
}

/* ---------- Logiciel : tri par insertion ---------- */

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, calm.matches ? 0 : ms));
let bars = [9, 4, 12, 2, 14, 7, 1, 11, 5, 13, 3, 8, 10, 6].map((value) => {
  const element = document.createElement('i');
  element.style.height = `${(value / 14) * 100}%`;
  $('sort').append(element);
  return { value, element };
});
let sortRun = 0;

function place() {
  bars.forEach(({ element }, i) => { element.style.transform = `translateX(${i * 100}%)`; });
}

async function sort() {
  const run = ++sortRun;
  for (let i = 1; i < bars.length; i++) {
    const bar = bars[i];
    bar.element.classList.add('on');
    for (let j = i; j > 0 && bars[j - 1].value > bar.value; j--) {
      [bars[j - 1], bars[j]] = [bars[j], bars[j - 1]];
      place();
      await pause(70);
      if (run !== sortRun) return;
    }
    bar.element.classList.remove('on');
  }
}

function shuffle() {
  sortRun++;
  for (const { element } of bars) element.classList.remove('on');
  for (let i = bars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bars[i], bars[j]] = [bars[j], bars[i]];
  }
  place();
}

$('run').addEventListener('click', () => {
  for (const { element } of bars) element.classList.remove('on');
  sort();
});
$('mix').addEventListener('click', shuffle);
place();

/* ---------- Systèmes : message d'un client aux autres ---------- */

let sent = 0;
$('send').addEventListener('click', () => {
  sent++;
  $('count').textContent = sent === 1 ? '1 message envoyé' : `${sent} messages envoyés`;
  if (calm.matches) return;
  const [first, ...copies] = $('msgs').children;
  const fly = (dot, x, y, delay) => dot.animate(
    [{ transform: 'none' }, { transform: `translate(${x}px, ${y}px)` }],
    { duration: 450, delay, easing: 'ease-in-out' },
  );
  fly(first, 140, 0, 0);
  fly(copies[0], 140, -60, 450);
  fly(copies[1], 140, 60, 450);
  for (const peer of document.querySelectorAll('.peer')) {
    peer.style.transformBox = 'fill-box';
    peer.style.transformOrigin = 'center';
    peer.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 350, delay: 850 });
  }
});

/* ---------- Matériel : signal PWM et roue ---------- */

const wheel = $('wheel');
wheel.style.transformOrigin = '90px 100px';
const spin = wheel.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(360deg)' }], { duration: 900, iterations: Infinity });
spin.pause();

function updateWheel() {
  const power = Number($('duty').value);
  if ($('materiel').open && power > 0 && !calm.matches) {
    spin.playbackRate = power / 100;
    spin.play();
  } else {
    spin.pause();
  }
}

function drawSignal() {
  const power = Number($('duty').value);
  let path = 'M200 140';
  for (let x = 200; x < 390; x += 48) {
    if (power > 0) path += `H${x}V60H${x + 0.48 * power}`;
    if (power < 100) path += `V140H${x + 48}`;
  }
  $('wave').setAttribute('d', path);
  $('duty-out').textContent = `${power} %`;
  updateWheel();
}
$('duty').addEventListener('input', drawSignal);
drawSignal();

// Lien direct vers un domaine, par exemple …/#web.
if (fromHash()) show(fromHash());
