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

// --- 2. EDENCELL NEURO LAYER (6 Inputs) ---
const brain = new Edencell(6, 4, 1, 0.5);

// --- 3. THE DIGITAL ORGANISM STATE ---
let parrot = {
    x: 0, y: 0, baseY: 0,
    scale: 1.5, // Bigger Polly!
    facing: 'right', // 'front', 'back', 'left', 'right'
    poseTimer: 5000, // Time until she changes pose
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
    keyIntervals: []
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

// --- EDENCELL INPUTS ---
function getBrainInputs(phrase) {
    const hour = new Date().getHours();
    const isDay = (hour >= 6 && hour < 18) ? 1 : 0;
    const hungerNorm = parrot.hunger / 100;
    const clean = phrase.replace(/\s/g, '');
    let c1 = 0, c2 = 0, c3 = 0;
    if (clean.length > 0) c1 = clean.charCodeAt(0) / 255;
    if (clean.length > 1) c2 = clean.charCodeAt(1) / 255;
    if (clean.length > 2) c3 = clean.charCodeAt(2) / 255;
    return [hungerNorm, isDay, parrot.typingTempo, c1, c2, c3];
}

function saveGame() {
    localStorage.setItem("parrotSave", JSON.stringify({
        hunger: parrot.hunger,
        learnedPhrases: parrot.learnedPhrases
    }));
    localStorage.setItem("pollyBrain", JSON.stringify({
        W1: brain.W1, B1: brain.B1, W2: brain.W2, B2: brain.B2, epoch: brain.epoch
    }));
}

function loadGame() {
    const saved = localStorage.getItem("parrotSave");
    if (saved) {
        const parsed = JSON.parse(saved);
        parrot.hunger = parsed.hunger;
        parrot.learnedPhrases = parsed.learnedPhrases;
    }
    const savedBrain = localStorage.getItem("pollyBrain");
    if (savedBrain) {
        const b = JSON.parse(savedBrain);
        brain.W1 = b.W1; brain.B1 = b.B1; brain.W2 = b.W2; brain.B2 = b.B2;
        brain.epoch = b.epoch;
    }
}

// --- 🎨 THE DRAWING ENGINE ---
function drawParrot(now) {
    parrot.breathingPhase += 0.002;
    const bob = Math.sin(parrot.breathingPhase) * 3;
    parrot.y = parrot.baseY + bob;

    ctx.save();
    ctx.translate(parrot.x, parrot.y);
    ctx.scale(parrot.scale, parrot.scale); // Apply the 1.5x scale

    // Handle Facing Direction
    if (parrot.facing === 'left') {
        ctx.scale(-1, 1);
    } else if (parrot.facing === 'back') {
        // Drawn differently (see below)
    }

    if (parrot.facing === 'front') {
        // --- FRONT VIEW ---
        // Tail
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath();
        ctx.moveTo(-10, 20);
        ctx.lineTo(-20, 40);
        ctx.lineTo(0, 25);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(10, 20);
        ctx.lineTo(20, 40);
        ctx.lineTo(0, 25);
        ctx.fill();

        // Body
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings
        ctx.fillStyle = '#0055aa';
        ctx.beginPath();
        ctx.ellipse(-22, 5, 10, 20, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(22, 5, 10, 20, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath();
        ctx.arc(0, -40, 22, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath();
        ctx.moveTo(-8, -38);
        ctx.lineTo(8, -38);
        ctx.lineTo(0, -20 + (parrot.beakOpen * 5));
        ctx.fill();

        // Eyes
        if (parrot.isBlinking) {
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-8, -45, 3, 0, Math.PI);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(8, -45, 3, 0, Math.PI);
            ctx.stroke();
        } else {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-8, -45, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(8, -45, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(-8, -45, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(8, -45, 2, 0, Math.PI * 2);
            ctx.fill();
        }
    } else if (parrot.facing === 'back') {
        // --- BACK VIEW ---
        // Tail
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath();
        ctx.moveTo(-15, 20);
        ctx.lineTo(0, 50);
        ctx.lineTo(15, 20);
        ctx.fill();

        // Body
        ctx.fillStyle = '#b30000';
        ctx.beginPath();
        ctx.ellipse(0, 0, 30, 40, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wings (Back)
        ctx.fillStyle = '#004488';
        ctx.beginPath();
        ctx.ellipse(-22, 5, 10, 20, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(22, 5, 10, 20, -0.2, 0, Math.PI * 2);
        ctx.fill();

        // Head (Back)
        ctx.fillStyle = '#b30000';
        ctx.beginPath();
        ctx.arc(0, -40, 22, 0, Math.PI * 2);
        ctx.fill();

        // No face visible!
    } else {
        // --- SIDE VIEW (Left/Right) ---
        // Tail
        ctx.fillStyle = '#1a5fb4';
        ctx.beginPath();
        ctx.moveTo(-20, 10);
        ctx.lineTo(-40, 30);
        ctx.lineTo(-15, 20);
        ctx.fill();

        // Body
        const bodyGrad = ctx.createRadialGradient(0, 0, 5, 0, 0, 30);
        bodyGrad.addColorStop(0, '#ff4d4d');
        bodyGrad.addColorStop(1, '#b30000');
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.ellipse(0, 0, 25, 35, 0, 0, Math.PI * 2);
        ctx.fill();

        // Wing
        ctx.fillStyle = '#0055aa';
        ctx.beginPath();
        ctx.ellipse(-10, 5, 12, 20, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffcc00';
        ctx.beginPath();
        ctx.ellipse(-10, 15, 8, 10, -0.3, 0, Math.PI * 2);
        ctx.fill();

        // Head
        ctx.fillStyle = '#ff4d4d';
        ctx.beginPath();
        ctx.arc(10, -35, 18, 0, Math.PI * 2);
        ctx.fill();

        // Beak
        ctx.fillStyle = '#e0e0e0';
        ctx.beginPath();
        ctx.moveTo(25, -35);
        ctx.lineTo(40, -30 + (parrot.beakOpen * 5));
        ctx.lineTo(25, -25);
        ctx.fill();

        // Eye
        if (parrot.isBlinking) {
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(15, -40, 4, 0, Math.PI);
            ctx.stroke();
        } else {
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(15, -40, 5, 0, Math.PI * 2);
            ctx.fill();
            const pupilSize = 1.5 + (parrot.typingTempo * 2);
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(16, -40, pupilSize, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    ctx.restore();
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const hour = new Date().getHours();
    const isDay = (hour >= 6 && hour < 18);
    
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    if (isDay) {
        grad.addColorStop(0, '#7fb0d8');
        grad.addColorStop(1, '#4a7a9f');
    } else {
        grad.addColorStop(0, '#1a1a2e');
        grad.addColorStop(1, '#0f0f1a');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = isDay ? "rgba(255, 255, 255, 0.3)" : "rgba(255, 255, 255, 0.1)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(parrot.x, parrot.y + 10, 200, 0, Math.PI * 2);
    ctx.stroke();

    drawParrot();

    if (parrot.currentSpeechBubble !== "") {
        ctx.font = "20px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const bubbleW = Math.min(ctx.measureText(parrot.currentSpeechBubble).width + 40, canvas.width - 40);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(parrot.x - bubbleW / 2, parrot.y - 200, bubbleW, 50, 10);
        } else {
            ctx.rect(parrot.x - bubbleW / 2, parrot.y - 200, bubbleW, 50);
        }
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

    // Blinking
    parrot.blinkTimer -= dt;
    if (parrot.blinkTimer <= 0) {
        parrot.isBlinking = true;
        parrot.blinkTimer = 3000 + Math.random() * 4000;
        setTimeout(() => { parrot.isBlinking = false; }, 150);
    }

    // Beak Animation
    if (parrot.bubbleTimer > 0) {
        parrot.bubbleTimer -= dt;
        parrot.beakOpen = Math.abs(Math.sin(performance.now() / 100));
        if (parrot.bubbleTimer <= 0) {
            parrot.currentSpeechBubble = "";
            parrot.beakOpen = 0;
        }
    }

    // POSE ENGINE: Randomly look around
    parrot.poseTimer -= dt;
    if (parrot.poseTimer <= 0) {
        const poses = ['left', 'right', 'front', 'back'];
        parrot.facing = poses[Math.floor(Math.random() * poses.length)];
        parrot.poseTimer = 4000 + Math.random() * 6000; // Change every 4-10s
    }

    // Update UI
    const acc = brain.getAccuracy().toFixed(0);
    const timeOfDay = new Date().getHours() >= 6 && new Date().getHours() < 18 ? "☀️ Day" : "🌙 Night";
    statusText.innerText = `${timeOfDay} | Mood: ${parrot.mood} | Edencell: ${brain.epoch} epochs | Acc: ${acc}%`;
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

    // Force her to look at you when you speak
    parrot.facing = 'front';
    parrot.poseTimer = 5000;

    const vec = getBrainInputs(inputText);
    for (let i = 0; i < 20; i++) {
        brain.train(vec, 1.0); 
    }

    let bestPhrase = inputText;
    let highestScore = -1;
    
    if (!parrot.learnedPhrases.includes(inputText)) {
        parrot.learnedPhrases.push(inputText);
    }

    for (const phrase of parrot.learnedPhrases) {
        const score = brain.predict(getBrainInputs(phrase));
        if (score > highestScore) {
            highestScore = score;
            bestPhrase = phrase;
        }
    }

    parrot.currentSpeechBubble = bestPhrase;
    parrot.bubbleTimer = 3000;
    saveGame();
});

feedButton.addEventListener("click", () => {
    parrot.hunger = Math.min(100, parrot.hunger + 35);
    parrot.facing = 'front'; // Look at you when fed
    parrot.poseTimer = 3000;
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