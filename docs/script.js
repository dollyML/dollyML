// Redessine le signal PWM selon le rapport cyclique choisi.
const duty = document.getElementById('duty');
const wave = document.getElementById('wave');
const value = document.getElementById('value');

const PERIOD = 60;
const CYCLES = 5;
const LEFT = 10;
const HIGH = 20;
const LOW = 90;

function draw() {
  const percent = Number(duty.value);
  let path = `M${LEFT} ${LOW}`;
  for (let i = 0; i < CYCLES; i++) {
    const start = LEFT + i * PERIOD;
    const fall = start + (PERIOD * percent) / 100;
    path += `H${start}V${HIGH}H${fall}V${LOW}`;
  }
  wave.setAttribute('d', `${path}H${LEFT + CYCLES * PERIOD}`);
  value.textContent = `${percent} %`;
}

duty.addEventListener('input', draw);
draw();
