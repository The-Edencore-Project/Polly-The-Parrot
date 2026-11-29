const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('statusText');
const phraseInput = document.getElementById('phraseInput');
const sayButton = document.getElementById('sayButton');
const feedButton = document.getElementById('feedButton');

// --- 1. SYMBOLIC SAFETY FILTER (The Garden Wall) ---
const forbiddenWords = ["badword1", "badword2", "harmfulphrase"];
function containsForbiddenPhrase(text) {
    const lowerText = text.toLowerCase();
    return forbiddenWords.some(word => lowerText.includes(word));
}

// --- 2. EDENCELL NEURO LAYER (The Growing Vine) ---
// 4 Inputs (char codes of the phrase), 3 Hidden, 1 Output (preference score)
const brain = new Edencell(4, 3, 1, 0.5);
let trainingHistory = []; // Array of { text, score }

function stringToVector(str) {
    // Convert up to first 4 chars into normalized inputs (0.0 to 1.0)
    let vec = [0, 0, 0, 0];
    const clean = str.replace(/\s/g, ''); 
    for (let i = 0; i < Math.min(clean.length, 4); i++) {
        vec[i] = clean.charCodeAt(i) / 255;
    }
    return vec;
}

// --- GAME STATE ---
let parrot = {
    x: 0, y: 0,
    mood: "HAPPY",
    hunger: 70,
    learnedPhrases: ["Hello there!", "You are wonderful!"],
    currentSpeechBubble: "",
    bubbleTimer: 0
};

function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 100;
    parrot.x = canvas.width / 2;
    parrot.y = canvas.height / 2 - 40;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function saveGame() {
    localStorage.setItem("parrotSave", JSON.stringify(parrot));
    // Save Edencell weights
    localStorage.setItem("pollyBrain", JSON.stringify({
        W1: brain.W1, B1: brain.B1, W2: brain.W2, B2: brain.B2,
        epoch: brain.epoch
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
        statusText.innerText = `Edencell Restored (${brain.epoch} epochs)`;
    } else {
        statusText.innerText = "Edencell Ready. Teach me a phrase!";
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#7fb0d8');
    grad.addColorStop(1, '#4a7a9f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(parrot.x, parrot.y, 180, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = "100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🦜", parrot.x, parrot.y);

    if (parrot.currentSpeechBubble !== "") {
        ctx.font = "20px Arial";
        const bubbleW = Math.min(ctx.measureText(parrot.currentSpeechBubble).width + 40, canvas.width - 40);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        if (ctx.roundRect) {
            ctx.roundRect(parrot.x - bubbleW / 2, parrot.y - 160, bubbleW, 50, 10);
        } else {
            ctx.rect(parrot.x - bubbleW / 2, parrot.y - 160, bubbleW, 50);
        }
        ctx.fill();
        ctx.fillStyle = "#222222";
        ctx.fillText(parrot.currentSpeechBubble, parrot.x, parrot.y - 135);
    }
}

function update(dt) {
    parrot.hunger -= dt * 0.001;
    if (parrot.hunger <= 20) parrot.mood = "HUNGRY";
    else parrot.mood = "HAPPY";

    if (parrot.bubbleTimer > 0) {
        parrot.bubbleTimer -= dt;
        if (parrot.bubbleTimer <= 0) parrot.currentSpeechBubble = "";
    }

    // Display Edencell status
    const acc = brain.getAccuracy().toFixed(0);
    statusText.innerText = `Mood: ${parrot.mood} | Edencell: ${brain.epoch} epochs | Acc: ${acc}%`;
}

// --- INTERACTIONS ---
sayButton.addEventListener("click", () => {
    const inputText = phraseInput.value.trim();
    phraseInput.value = "";
    if (!inputText) return;

    // 1. SYMBOLIC CHECK (Safety First)
    if (containsForbiddenPhrase(inputText)) {
        parrot.currentSpeechBubble = "I cannot say that!";
        parrot.bubbleTimer = 3000;
        return;
    }

    // 2. NEURO: Train the Edencell on this new phrase!
    // We run 20 training epochs instantly so it learns before speaking.
    const vec = stringToVector(inputText);
    for (let i = 0; i < 20; i++) {
        brain.train(vec, 1.0); 
    }

    // 3. DECISION: Choose the highest-scoring learned phrase
    let bestPhrase = inputText;
    let highestScore = -1;
    
    if (!parrot.learnedPhrases.includes(inputText)) {
        parrot.learnedPhrases.push(inputText);
    }

    for (const phrase of parrot.learnedPhrases) {
        const score = brain.predict(stringToVector(phrase));
        if (score > highestScore) {
            highestScore = score;
            bestPhrase = phrase;
        }
    }

    parrot.currentSpeechBubble = bestPhrase;
    parrot.bubbleTimer = 3500;
    saveGame();
});

feedButton.addEventListener("click", () => {
    parrot.hunger = Math.min(100, parrot.hunger + 35);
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