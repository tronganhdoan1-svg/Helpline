let audioCtx = null;
let masterGain = null;

const volumeInput = document.getElementById('volume');

function getAudio() {
    if (!audioCtx) {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;

        if (!AudioContextClass) {
            return null;
        }

        audioCtx = new AudioContextClass();
        masterGain = audioCtx.createGain();
        masterGain.gain.value = volumeInput.value / 100;
        masterGain.connect(audioCtx.destination);
    }

    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }

    return audioCtx;
}

const breathCircle = document.getElementById('breathCircle');
const breathPhase = document.getElementById('breathPhase');
const breathCount = document.getElementById('breathCount');
const breathRounds = document.getElementById('breathRounds');
const breathBtn = document.getElementById('breathBtn');

const breathPatterns = {
    calm: [
        { phase: 'Breathe in', seconds: 4, scale: 1 },
        { phase: 'Breathe out', seconds: 6, scale: 0.55 }
    ],
    box: [
        { phase: 'Breathe in', seconds: 4, scale: 1 },
        { phase: 'Hold', seconds: 4, scale: 1 },
        { phase: 'Breathe out', seconds: 4, scale: 0.55 },
        { phase: 'Hold', seconds: 4, scale: 0.55 }
    ],
    relax: [
        { phase: 'Breathe in', seconds: 4, scale: 1 },
        { phase: 'Hold', seconds: 7, scale: 1 },
        { phase: 'Breathe out', seconds: 8, scale: 0.55 }
    ]
};

let breathRunning = false;
let breathStep = 0;
let breathRoundCount = 0;
let breathStepTimer = null;
let breathCountTimer = null;

function selectedBreathPattern() {
    return document.querySelector('input[name="breathPattern"]:checked').value;
}

function setBreathButton(isRunning) {
    breathBtn.querySelector('.icon').className = `icon ${isRunning ? 'icon-pause' : 'icon-play'}`;
    breathBtn.querySelector('.btn-label').textContent = isRunning ? 'Stop' : 'Start';
}

function runBreathStep() {
    const pattern = breathPatterns[selectedBreathPattern()];
    const step = pattern[breathStep];
    let remaining = step.seconds;

    breathCircle.style.transitionDuration = `${step.seconds}s`;
    breathCircle.style.transform = `scale(${step.scale})`;
    breathPhase.textContent = step.phase;
    breathCount.textContent = remaining;

    clearInterval(breathCountTimer);
    breathCountTimer = setInterval(() => {
        remaining -= 1;

        if (remaining > 0) {
            breathCount.textContent = remaining;
        }
    }, 1000);

    breathStepTimer = setTimeout(() => {
        breathStep += 1;

        if (breathStep >= pattern.length) {
            breathStep = 0;
            breathRoundCount += 1;
            breathRounds.textContent = `${breathRoundCount} ${breathRoundCount === 1 ? 'round' : 'rounds'} done`;
        }

        runBreathStep();
    }, step.seconds * 1000);
}

function startBreathing() {
    breathRunning = true;
    breathStep = 0;
    breathRoundCount = 0;
    breathRounds.textContent = 'Breathe through your nose if you can.';
    setBreathButton(true);
    runBreathStep();
}

function stopBreathing() {
    breathRunning = false;
    clearTimeout(breathStepTimer);
    clearInterval(breathCountTimer);

    breathCircle.style.transitionDuration = '1.2s';
    breathCircle.style.transform = 'scale(0.55)';
    breathPhase.textContent = 'Ready when you are';
    breathCount.textContent = '';
    setBreathButton(false);
}

breathBtn.addEventListener('click', () => {
    if (breathRunning) {
        stopBreathing();
        breathRounds.textContent = breathRoundCount > 0
            ? `Nice work. ${breathRoundCount} ${breathRoundCount === 1 ? 'round' : 'rounds'} done.`
            : 'Follow the circle as it grows and shrinks.';
    } else {
        startBreathing();
    }
});

document.querySelectorAll('input[name="breathPattern"]').forEach((input) => {
    input.addEventListener('change', () => {
        if (breathRunning) {
            stopBreathing();
            startBreathing();
        }
    });
});

const soundTiles = document.querySelectorAll('.sound-tile');
const stopSoundsBtn = document.getElementById('stopSounds');
const soundStatus = document.getElementById('soundStatus');

const activeSounds = {};

function makeNoise(ctx, type) {
    const length = ctx.sampleRate * 4;
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;

    for (let i = 0; i < length; i += 1) {
        const white = Math.random() * 2 - 1;

        if (type === 'brown') {
            last = (last + 0.02 * white) / 1.02;
            data[i] = last * 3.5;
        } else {
            data[i] = white;
        }
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    return source;
}

function makeFilter(ctx, type, frequency, q) {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = frequency;

    if (q) {
        filter.Q.value = q;
    }

    return filter;
}

function makeWobble(ctx, rate, depth, target) {
    const oscillator = ctx.createOscillator();
    const amount = ctx.createGain();

    oscillator.frequency.value = rate;
    amount.gain.value = depth;
    oscillator.connect(amount);
    amount.connect(target);
    oscillator.start();

    return oscillator;
}

const soundBuilders = {
    rain(ctx, output) {
        const noise = makeNoise(ctx, 'white');
        const highpass = makeFilter(ctx, 'highpass', 900);
        const lowpass = makeFilter(ctx, 'lowpass', 7000);
        const level = ctx.createGain();

        level.gain.value = 0.16;
        noise.connect(highpass).connect(lowpass).connect(level).connect(output);
        noise.start();

        return [noise];
    },

    ocean(ctx, output) {
        const noise = makeNoise(ctx, 'brown');
        const lowpass = makeFilter(ctx, 'lowpass', 700);
        const level = ctx.createGain();

        level.gain.value = 0.5;
        noise.connect(lowpass).connect(level).connect(output);
        noise.start();

        const swell = makeWobble(ctx, 0.09, 0.35, level.gain);
        return [noise, swell];
    },

    wind(ctx, output) {
        const noise = makeNoise(ctx, 'white');
        const bandpass = makeFilter(ctx, 'bandpass', 500, 0.8);
        const level = ctx.createGain();

        level.gain.value = 0.22;
        noise.connect(bandpass).connect(level).connect(output);
        noise.start();

        const gust = makeWobble(ctx, 0.13, 300, bandpass.frequency);
        const breeze = makeWobble(ctx, 0.07, 0.1, level.gain);
        return [noise, gust, breeze];
    },

    hum(ctx, output) {
        const lowpass = makeFilter(ctx, 'lowpass', 800);
        const level = ctx.createGain();
        const notes = [110, 164.81, 220];

        level.gain.value = 0.05;
        lowpass.connect(level).connect(output);

        const oscillators = notes.map((frequency, index) => {
            const oscillator = ctx.createOscillator();
            oscillator.type = 'sine';
            oscillator.frequency.value = frequency;
            oscillator.detune.value = index * 4;
            oscillator.connect(lowpass);
            oscillator.start();
            return oscillator;
        });

        const pulse = makeWobble(ctx, 0.2, 0.015, level.gain);
        return [...oscillators, pulse];
    }
};

function updateSoundStatus() {
    const playing = [...soundTiles]
        .filter((tile) => tile.getAttribute('aria-pressed') === 'true')
        .map((tile) => tile.querySelector('.sound-name').textContent);

    soundStatus.textContent = playing.length ? `Playing: ${playing.join(', ')}` : 'Nothing playing';
}

function startSound(name, tile) {
    const ctx = getAudio();

    if (!ctx) {
        soundStatus.textContent = "Sound isn't available in this browser.";
        return;
    }

    const output = ctx.createGain();
    output.gain.setValueAtTime(0, ctx.currentTime);
    output.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    output.connect(masterGain);

    activeSounds[name] = {
        output: output,
        parts: soundBuilders[name](ctx, output)
    };

    tile.setAttribute('aria-pressed', 'true');
}

function stopSound(name, tile) {
    const sound = activeSounds[name];

    if (!sound) {
        return;
    }

    const now = audioCtx.currentTime;

    sound.output.gain.cancelScheduledValues(now);
    sound.output.gain.setValueAtTime(sound.output.gain.value, now);
    sound.output.gain.linearRampToValueAtTime(0, now + 1.2);
    sound.parts.forEach((part) => part.stop(now + 1.3));

    delete activeSounds[name];
    tile.setAttribute('aria-pressed', 'false');
}

soundTiles.forEach((tile) => {
    tile.addEventListener('click', () => {
        const name = tile.dataset.sound;

        if (activeSounds[name]) {
            stopSound(name, tile);
        } else {
            startSound(name, tile);
        }

        updateSoundStatus();
    });
});

stopSoundsBtn.addEventListener('click', () => {
    soundTiles.forEach((tile) => stopSound(tile.dataset.sound, tile));
    updateSoundStatus();
});

volumeInput.addEventListener('input', () => {
    if (masterGain) {
        masterGain.gain.setTargetAtTime(volumeInput.value / 100, audioCtx.currentTime, 0.1);
    }
});

const timerRing = document.getElementById('timerRing');
const timerTime = document.getElementById('timerTime');
const timerLabel = document.getElementById('timerLabel');
const timerGuide = document.getElementById('timerGuide');
const timerBtn = document.getElementById('timerBtn');
const timerReset = document.getElementById('timerReset');
const chimeToggle = document.getElementById('chimeToggle');

const guidance = [
    'Settle in. Let your shoulders drop.',
    'Notice your breath, without changing it.',
    "If your mind wanders, that's okay. Gently come back.",
    'Feel where your body meets the chair or the floor.',
    'Soften your jaw and the space between your eyes.',
    'Let each breath out be a little longer than the last.'
];

const startGuide = 'Find a comfortable position. You can close your eyes once you start.';

let timerDuration = 5 * 60;
let timerRemaining = timerDuration;
let timerEnd = null;
let timerTick = null;
let timerRunning = false;

function formatTime(totalSeconds) {
    const seconds = Math.ceil(totalSeconds);
    const minutes = Math.floor(seconds / 60);
    return `${minutes}:${String(seconds % 60).padStart(2, '0')}`;
}

function renderTimer() {
    timerTime.textContent = formatTime(timerRemaining);
    const degrees = (1 - timerRemaining / timerDuration) * 360;
    timerRing.style.backgroundImage = `conic-gradient(currentColor ${degrees}deg, transparent ${degrees}deg)`;
}

function playChime() {
    const ctx = getAudio();

    if (!ctx) {
        return;
    }

    const now = ctx.currentTime;

    [528, 792].forEach((frequency, index) => {
        const oscillator = ctx.createOscillator();
        const level = ctx.createGain();

        oscillator.type = 'sine';
        oscillator.frequency.value = frequency;
        level.gain.setValueAtTime(0.0001, now);
        level.gain.exponentialRampToValueAtTime(0.22 / (index + 1), now + 0.03);
        level.gain.exponentialRampToValueAtTime(0.0001, now + 4);

        oscillator.connect(level).connect(ctx.destination);
        oscillator.start(now);
        oscillator.stop(now + 4.2);
    });
}

function tickTimer() {
    timerRemaining = Math.max(0, (timerEnd - Date.now()) / 1000);
    renderTimer();

    const elapsed = timerDuration - timerRemaining;
    timerGuide.textContent = guidance[Math.floor(elapsed / 30) % guidance.length];

    if (timerRemaining <= 0) {
        finishTimer();
    }
}

function startTimer() {
    if (timerRemaining <= 0) {
        timerRemaining = timerDuration;
    }

    if (chimeToggle.checked) {
        getAudio();
    }

    timerEnd = Date.now() + timerRemaining * 1000;
    timerRunning = true;
    timerTick = setInterval(tickTimer, 250);
    timerBtn.textContent = 'Pause';
    timerLabel.textContent = 'Breathing';
    tickTimer();
}

function pauseTimer() {
    clearInterval(timerTick);
    timerRunning = false;
    timerBtn.textContent = 'Resume';
    timerLabel.textContent = 'Paused';
}

function resetTimer() {
    clearInterval(timerTick);
    timerRunning = false;
    timerRemaining = timerDuration;
    timerBtn.textContent = 'Start';
    timerLabel.textContent = 'Ready';
    timerGuide.textContent = startGuide;
    renderTimer();
}

function finishTimer() {
    clearInterval(timerTick);
    timerRunning = false;
    timerRemaining = 0;
    renderTimer();
    timerBtn.textContent = 'Start again';
    timerLabel.textContent = 'Done';
    timerGuide.textContent = "Time's up. Take your time coming back.";

    if (chimeToggle.checked) {
        playChime();
    }
}

timerBtn.addEventListener('click', () => {
    if (timerRunning) {
        pauseTimer();
    } else {
        startTimer();
    }
});

timerReset.addEventListener('click', resetTimer);

document.querySelectorAll('input[name="meditateLength"]').forEach((input) => {
    input.addEventListener('change', () => {
        timerDuration = Number(input.value) * 60;
        resetTimer();
    });
});

renderTimer();

const groundNumber = document.getElementById('groundNumber');
const groundSense = document.getElementById('groundSense');
const groundHint = document.getElementById('groundHint');
const groundDots = document.querySelectorAll('#groundDots span');
const groundBack = document.getElementById('groundBack');
const groundNext = document.getElementById('groundNext');

const groundSteps = [
    { number: '5', sense: 'things you can see', hint: 'Look around slowly. Name each one in your head or out loud.' },
    { number: '4', sense: 'things you can touch', hint: 'The chair under you, your sleeve, the floor beneath your feet.' },
    { number: '3', sense: 'things you can hear', hint: 'Near or far. A hum, a car outside, your own breathing.' },
    { number: '2', sense: 'things you can smell', hint: "If nothing comes to mind, think of two smells you like." },
    { number: '1', sense: 'thing you can taste', hint: 'Or take a slow sip of water and notice it.' }
];

const groundDone = {
    number: '✓',
    sense: "You're here.",
    hint: 'Notice how you feel now compared to a few minutes ago. You can come back to this any time.'
};

let groundIndex = 0;

function renderGrounding() {
    const isDone = groundIndex >= groundSteps.length;
    const step = isDone ? groundDone : groundSteps[groundIndex];

    groundNumber.textContent = step.number;
    groundSense.textContent = step.sense;
    groundHint.textContent = step.hint;

    groundDots.forEach((dot, index) => {
        dot.classList.toggle('done', index <= groundIndex);
    });

    groundBack.disabled = groundIndex === 0 || isDone;
    groundNext.textContent = isDone ? 'Start again' : (groundIndex === groundSteps.length - 1 ? 'Finish' : 'Next');
}

groundNext.addEventListener('click', () => {
    groundIndex = groundIndex >= groundSteps.length ? 0 : groundIndex + 1;
    renderGrounding();
});

groundBack.addEventListener('click', () => {
    if (groundIndex > 0) {
        groundIndex -= 1;
        renderGrounding();
    }
});

renderGrounding();
