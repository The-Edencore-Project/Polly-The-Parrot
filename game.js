const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('statusText');
const phraseInput = document.getElementById('phraseInput');
const sayButton = document.getElementById('sayButton');
const feedButton = document.getElementById('feedButton');

// SYMBOLIC SAFETY FILTER — EDENFLOW HARD RULE!
const forbiddenWords = ["badword1", "badword2", "harmfulphrase"];

let parrot = {
    x: 0, // Set in resize
    y: 0, // Set in resize
    mood: "HAPPY",
    hunger: 70,
    learnedPhrases: ["Hello there!", "You are wonderful!"],
    currentSpeechBubble: "",
    bubbleTimer: 0
};

// --- Responsive Canvas ---
function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight - 100; // Leave room for UI panel
    parrot.x = canvas.width / 2;
    parrot.y = canvas.height / 2 - 40;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function containsForbiddenPhrase(text) {
    const lowerText = text.toLowerCase();
    for (const word of forbiddenWords) {
        if (lowerText.includes(word)) return true;
    }
    return false;
}

function saveGame() {
    localStorage.setItem("parrotSave", JSON.stringify(parrot));
}

function loadGame() {
    const saved = localStorage.getItem("parrotSave");
    if (saved) {
        const parsed = JSON.parse(saved);
        // Ensure we don't overwrite the responsive x/y with old saved values
        parrot.hunger = parsed.hunger;
        parrot.learnedPhrases = parsed.learnedPhrases;
    }
}

function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background gradient
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, '#7fb0d8');
    grad.addColorStop(1, '#4a7a9f');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Cage
    ctx.strokeStyle = "rgba(255, 255, 255, 0.4)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(parrot.x, parrot.y, 180, 0, Math.PI * 2);
    ctx.stroke();

    // Parrot emoji
    ctx.font = "100px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🦜", parrot.x, parrot.y);

    // Speech bubble
    if (parrot.currentSpeechBubble !== "") {
        ctx.font = "20px Arial";
        const bubbleW = Math.min(ctx.measureText(parrot.currentSpeechBubble).width + 40, canvas.width - 40);
        ctx.fillStyle = "#ffffff";
        ctx.beginPath();
        ctx.roundRect(parrot.x - bubbleW / 2, parrot.y - 160, bubbleW, 50, 10);
        ctx.fill();
        ctx.fillStyle = "#222222";
        ctx.fillText(parrot.currentSpeechBubble, parrot.x, parrot.y - 135);
    }
}

function update(dt) {
    parrot.hunger -= dt * 0.001; // Slower hunger drop
    if (parrot.hunger <= 20) parrot.mood = "HUNGRY";
    else parrot.mood = "HAPPY";

    if (parrot.bubbleTimer > 0) {
        parrot.bubbleTimer -= dt;
        if (parrot.bubbleTimer <= 0) parrot.currentSpeechBubble = "";
    }

    statusText.innerText = `Mood: ${parrot.mood} | Hunger: ${Math.round(parrot.hunger)}`;
}

// --- Event Listeners ---
sayButton.addEventListener("click", () => {
    const inputText = phraseInput.value.trim();
    phraseInput.value = "";
    if (!inputText) return;

    if (containsForbiddenPhrase(inputText)) {
        parrot.currentSpeechBubble = "I cannot say that!";
        parrot.bubbleTimer = 3000;
        return;
    }

    if (!parrot.learnedPhrases.includes(inputText)) {
        parrot.learnedPhrases.push(inputText);
    }
    const chosenPhrase = parrot.learnedPhrases[Math.floor(Math.random() * parrot.learnedPhrases.length)];
    parrot.currentSpeechBubble = chosenPhrase;
    parrot.bubbleTimer = 3500;
    
    saveGame(); // Only save on action
});

feedButton.addEventListener("click", () => {
    parrot.hunger = Math.min(100, parrot.hunger + 35);
    saveGame(); // Only save on action
});

let lastTime = performance.now();
function gameLoop(time) {
    const deltaTime = time - lastTime;
    lastTime = time;
    update(deltaTime);
    draw();
    requestAnimationFrame(gameLoop);
}

loadGame();
requestAnimationFrame(gameLoop);