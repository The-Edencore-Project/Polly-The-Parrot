const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('statusText');
const phraseInput = document.getElementById('phraseInput');
const sayButton = document.getElementById('sayButton');
const feedButton = document.getElementById('feedButton');

// --- 1. SYMBOLIC SAFETY FILTER ---
const forbiddenWords = ["badword1", "badword2", "harmfulphrase"];
function containsForbiddenPhrase(text) {
    const lowerText = text.toLowerCase();
    return forbiddenWords.some(word => lowerText.includes(word));
}

// --- 2. THE COUNCIL OF CELLS (Edencell Architecture) ---
// Language: 4 inputs (chars), 4 hidden, 1 output (preference)
const brainLanguage = new Edencell(4, 4, 1, 0.5); 
// Mood: 2 inputs (hunger, time), 3 hidden, 1 output (comfort)
const brainMood = new Edencell(2, 3, 1, 0.3); 
// Tempo: 1 input (typing speed), 3 hidden, 1 output (excitement)
const brainTempo = new Edencell(1, 3, 1, 0.4); 
// Conductor: 3 inputs (outputs of the above), 4 hidden, 1 output (energy level)
const brainConductor = new Edencell(3, 4, 1, 0.4); 

// --- 3. THE DIGITAL ORGANISM STATE ---
let parrot = {
    x: 0, y: 0, baseY: 0,
    scale: 1.5,
    facing: 'front',
    poseTimer: 5000,
    mood: "HAPPY",
    hunger: 70,
    learnedPhrases: ["Hello there!", "You are wonderful!"],
    currentSpeechBubble: "",
    bubbleTimer: 0,
    isBlinking: false,
    blinkTimer: 3000,
    breathingPhase: 0,
    beakOpen: 0,
    typingTempo: 0.5, 
    lastKeyTime: 0,
    keyIntervals: [],
    energyLevel: 0.5 // Decided by the Conductor
};

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 100;
    parrot.x = canvas.width / 2;
    parrot.baseY = canvas.height / 2 - 40;
    parrot.y = parrot.baseY;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- SENSES: Typing Tempo ---
phraseInput.addEventListener('input', () => {
    const now = performance.now();
    if (parrot.lastKeyTime > 0) {
        const interval = now - parrot.lastKeyTime;
        parrot.keyIntervals.push(interval);
        if (parrot.keyIntervals.length > 5) parrot.keyIntervals.shift();
        const avg = parrot.keyIntervals.reduce((a,b) => a+b, 0) / parrot.keyIntervals.length;
        parrot.typingTempo = Math.max(0, Math.min(1, 1 - (avg - 50) / 450));
    }
    parrot.lastKeyTime = now;
});

// --- DATA MAPPING FOR THE CELLS ---
function getLanguageInputs(phrase) {
    const clean = phrase.replace(/\s/g, '');
    let c = [0, 0, 0, 0];
    for (let i = 0; i < Math.min(clean.length, 4); i++) {
        c[i] = clean.charCodeAt(i) / 255;
    }
    return c;
}

function getMoodInputs() {
    const hour = new Date().getHours();
    const isDay = (hour >= 6 && hour < 18) ? 1 : 0;
    return [parrot.hunger / 100, isDay];
}

function getTempoInputs() {
    return [parrot.typingTempo];
}

// --- 🧠 THE COGNITION LOOP ---
function think() {
    // 1. Each cell makes its prediction
    const langOut = brainLanguage.predict(getLanguageInputs("sample")); // Just a proxy
    const moodOut = brainMood.predict(getMoodInputs());
    const tempoOut = brainTempo.predict(getTempoInputs());
    
    // 2. The Conductor reads the council and decides energy
    parrot.energyLevel = brainConductor.predict([langOut, moodOut, tempoOut]);
}

function saveGame() {
    localStorage.setItem("parrotSave", JSON.stringify({
        hunger: parrot.hunger,
        learnedPhrases: parrot.learnedPhrases
    }));
    // Save all four brains
    const saveBrain = (b) => ({ W1: b.W1, B1: b.B1, W2: b.W2, B2: b.B2, epoch: b.epoch });
    localStorage.setItem("pollyCouncil", JSON.stringify({
        lang: saveBrain(brainLanguage),
        mood: saveBrain(brainMood),
        tempo: saveBrain(brainTempo),
        cond: saveBrain(brainConductor)
    }));
}

function loadGame() {
    const saved = localStorage.getItem("parrotSave");
    if (saved) {
        const parsed = JSON.parse(saved);
        parrot.hunger = parsed.hunger;
        parrot.learnedPhrases = parsed.learnedPhrases;
    }
    const savedCouncil = localStorage.getItem("pollyCouncil");
    if (savedCouncil) {
        const c = JSON.parse(savedCouncil);
        const loadBrain = (b, data) => { b.W1 = data.W1; b.B1 = data.B1; b.W2 = data.W2; b.B2 = data.B2; b.epoch = data.epoch; };
        loadBrain(brainLanguage, c.lang);
        loadBrain(brainMood, c.mood);
        loadBrain(brainTempo, c.tempo);
        loadBrain(brainConductor, c.cond);
    }
}

// --- 🎨 THE DRAWING ENGINE ---
function drawParrot(now) {
    // Breathing speed is driven by the Conductor's energy level!
    const breathSpeed = 0.001 + (parrot.energyLevel * 0.003);
    parrot.breathingPhase += breathSpeed;
    const bob = Math.sin(parrot.breathingPhase) * (2 + parrot.energyLevel * 4);
    parrot.y = parrot.baseY + bob;

    ctx.save();
    ctx.translate(parrot.x, parrot.y);
    ctx.scale(parrot.scale, parrot.scale);

    if (parrot.facing === 'left') ctx.scale(-1, 1);

    if (parrot.facing === 'front') {
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath(); ctx.moveTo(-10, 20); ctx.lineTo(-20, 40); ctx.lineTo(0, 25); ctx.fill();
        ctx.beginPath(); ctx.moveTo(10, 20); ctx.lineTo(20, 40); ctx.lineTo(0, 25); ctx.fill();
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0055aa';
        ctx.beginPath(); ctx.ellipse(-22, 5, 10, 20, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(22, 5, 10, 20, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath(); ctx.arc(0, -40, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath(); ctx.moveTo(-8, -38); ctx.lineTo(8, -38); ctx.lineTo(0, -20 + (parrot.beakOpen * 5)); ctx.fill();
        
        if (parrot.isBlinking) {
            ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(-8, -45, 3, 0, Math.PI); ctx.stroke();
            ctx.beginPath(); ctx.arc(8, -45, 3, 0, Math.PI); ctx.stroke();
        } else {
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(-8, -45, 4, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(8, -45, 4, 0, Math.PI * 2); ctx.fill();
            // Pupil size reacts to Conductor Energy
            const pupilSize = 1.5 + (parrot.energyLevel * 3);
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(-8, -45, pupilSize, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(8, -45, pupilSize, 0, Math.PI * 2); ctx.fill();
        }
    } else if (parrot.facing === 'back') {
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath(); ctx.moveTo(-15, 20); ctx.lineTo(0, 50); ctx.lineTo(15, 20); ctx.fill();
        ctx.fillStyle = '#b30000';
        ctx.beginPath(); ctx.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#004488';
        ctx.beginPath(); ctx.ellipse(-22, 5, 10, 20, 0.2, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(22, 5, 10, 20, -0.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#b30000';
        ctx.beginPath(); ctx.arc(0, -40, 22, 0, Math.PI * 2); ctx.fill();
    } else {
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath(); ctx.moveTo(-20, 10); ctx.lineTo(-40, 30); ctx.lineTo(-15, 20); ctx.fill();
        const bodyGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 30);
        bodyGrad.addColorStop(0, '#ff4d4d'); bodyGrad.addColorStop(1, '#b30000');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath(); ctx.ellipse(0, 0, 25, 35, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0055aa';
        ctx.beginPath(); ctx.ellipse(-10, 5, 12, 20, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath(); ctx.ellipse(-10, 15, 8, 10, -0.3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath(); ctx.arc(10, -35, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath(); ctx.moveTo(25, -35); ctx.lineTo(40, -30 + (parrot.beakOpen * 5)); ctx.lineTo(25, -25); ctx.fill();
        
        if (parrot.isBlinking) {
            ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.arc(15, -40, 4, 0, Math.PI); ctx.stroke();
        } else {
            ctx.fillStyle = '#fff';
            ctx.beginPath(); ctx.arc(15, -40, 5, 0, Math.PI * 2); ctx.fill();
            const pupilSize = 1.5 + (parrot.energyLevel * 3);
            ctx.fillStyle = '#000';
            ctx.beginPath(); ctx.arc(16, -40, pupilSize, 0, Math.PI * 2); ctx.fill();
        }
    }
    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const hour = new Date().getHours();
    const isDay = (hour >= 6 && hour < 18);
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (isDay) { grad.addColorStop(0, '#7fb0d8'); grad.addColorStop(1, '#4a7a9f'); }
    else { grad.addColorStop(0, '#1a1a2e'); grad.addColorStop(1, '#0f0f1a'); }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = isDay ? "rgba(255, 255, 255, 0.3)" : "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(parrot.x, parrot.y + 10, 200, 0, Math.PI * 2);
    ctx.stroke();

    drawParrot();

    if (parrot.currentSpeechBubble !== "") {
        ctx.font = "20px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
        const bubbleW = Math.min(ctx.measureText(parrot.currentSpeechBubble).width + 40, canvas.width - 40);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(parrot.x - bubbleW / 2, parrot.y - 200, bubbleW, 50, 10);
        else ctx.rect(parrot.x - bubbleW / 2, parrot.y - 200, bubbleW, 50);
        ctx.fill();
        ctx.fillStyle = "#222222";
        ctx.fillText(parrot.currentSpeechBubble, parrot.x, parrot.y - 175);
    }
}

function update(dt) {
    parrot.hunger -= dt * 0.0002;
    parrot.hunger = Math.max(0, parrot.hunger);
    if (parrot.hunger <= 20) parrot.mood = "HUNGRY";
    else parrot.mood = "HAPPY";

    // The Council thinks every frame
    think();

    // Blinking
    parrot.blinkTimer -= dt;
    if (parrot.blinkTimer <= 0) {
        parrot.isBlinking = true;
        // If she's highly energetic, she blinks less. If calm, she blinks more.
        parrot.blinkTimer = 2000 + (parrot.energyLevel * 4000) + Math.random() * 2000;
        setTimeout(() => { parrot.isBlinking = false; }, 150);
    }

    // Beak
    if (parrot.bubbleTimer > 0) {
        parrot.bubbleTimer -= dt;
        parrot.beakOpen = Math.abs(Math.sin(performance.now() / 100));
        if (parrot.bubbleTimer <= 0) { parrot.currentSpeechBubble = ""; parrot.beakOpen = 0; }
    }

    // Pose Engine
    parrot.poseTimer -= dt;
    if (parrot.poseTimer <= 0) {
        const poses = ['left', 'right', 'front', 'back'];
        parrot.facing = poses[Math.floor(Math.random() * poses.length)];
        // If energetic, she changes poses more often!
        parrot.poseTimer = 6000 - (parrot.energyLevel * 4000);
    }

    // UI Status
    const acc = brainLanguage.getAccuracy().toFixed(0);
    const energyPercent = (parrot.energyLevel * 100).toFixed(0);
    const timeOfDay = isDay() ? "☀️ Day" : "🌙 Night";
    statusText.innerText = `${timeOfDay} | Energy: ${energyPercent}% | Lang Acc: ${acc}%`;
}

function isDay() {
    const h = new Date().getHours();
    return h >= 6 && h < 18;
}

// --- INTERACTIONS ---
sayButton.addEventListener("click", () => {
    const inputText = phraseInput.value.trim();
    phraseInput.value = "";
    if (!inputText) return;

    if (containsForbiddenPhrase(inputText)) {
        parrot.currentSpeechBubble = "I cannot say that!";
        parrot.bubbleTimer = 3000;
        return;
    }

    parrot.facing = 'front';
    parrot.poseTimer = 5000;

    // Train the Language Cell
    const langVec = getLanguageInputs(inputText);
    for (let i = 0; i < 20; i++) brainLanguage.train(langVec, 1.0);

    // Train the Conductor to associate this phrase with high energy
    const moodOut = brainMood.predict(getMoodInputs());
    const tempoOut = brainTempo.predict(getTempoInputs());
    const langOut = brainLanguage.predict(langVec);
    for (let i = 0; i < 10; i++) brainConductor.train([langOut, moodOut, tempoOut], 1.0);

    // Also train the Mood and Tempo cells on the current state
    brainMood.train(getMoodInputs(), 1.0);
    brainTempo.train(getTempoInputs(), 1.0);

    // Decision
    let bestPhrase = inputText;
    let highestScore = -1;
    if (!parrot.learnedPhrases.includes(inputText)) parrot.learnedPhrases.push(inputText);

    for (const phrase of parrot.learnedPhrases) {
        const score = brainLanguage.predict(getLanguageInputs(phrase));
        if (score > highestScore) { highestScore = score; bestPhrase = phrase; }
    }

    parrot.currentSpeechBubble = bestPhrase;
    parrot.bubbleTimer = 3000;
    saveGame();
});

feedButton.addEventListener("click", () => {
    parrot.hunger = Math.min(100, parrot.hunger + 35);
    parrot.facing = 'front'; 
    parrot.poseTimer = 3000;
    // Train the Mood Cell that being fed = good
    brainMood.train(getMoodInputs(), 1.0);
    saveGame();
});

// --- BOOT ---
function start() {
    loadGame();
    requestAnimationFrame(gameLoop);
}

let lastTime = performance.now();
function gameLoop(time) {
    const deltaTime = time - lastTime;
    lastTime = time;
    update(deltaTime);
    draw();
    requestAnimationFrame(gameLoop);
}

start();