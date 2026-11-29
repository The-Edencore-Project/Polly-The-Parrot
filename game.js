const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('statusText');
const phraseInput = document.getElementById('phraseInput');
const sayButton = document.getElementById('sayButton');
const feedButton = document.getElementById('feedButton');

// SYMBOLIC SAFETY FILTER — EDENFLOW HARD RULE!
const forbiddenWords = ["badword1","badword2","harmfulphrase"];

let parrot = {
    x: 400,
    y: 260,
    mood: "HAPPY",
    hunger: 70,
    learnedPhrases: ["Hello there!","You are wonderful!"],
    currentSpeechBubble: "",
    bubbleTimer: 0
};

function containsForbiddenPhrase(text){
    const lowerText = text.toLowerCase();
    for(const word of forbiddenWords){
        if(lowerText.includes(word)) return true;
    }
    return false;
}

function saveGame(){
    localStorage.setItem("parrotSave", JSON.stringify(parrot));
}
function loadGame(){
    const saved = localStorage.getItem("parrotSave");
    if(saved) parrot = JSON.parse(saved);
}

function draw(){
    ctx.clearRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = "#7fb0d8";
    ctx.fillRect(0,0,canvas.width,canvas.height);

    // Cage
    ctx.strokeStyle="#555555";
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.arc(400,300,240,0,Math.PI*2);
    ctx.stroke();

    // Parrot emoji
    ctx.font = "110px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("🦜", parrot.x, parrot.y);

    // Speech bubble
    if(parrot.currentSpeechBubble !== ""){
        ctx.font="24px Arial";
        const bubbleW = Math.min(ctx.measureText(parrot.currentSpeechBubble).width + 30,420);
        ctx.fillStyle="#ffffff";
        ctx.fillRect(parrot.x - bubbleW/2, parrot.y - 170, bubbleW,50);
        ctx.fillStyle="#222222";
        ctx.fillText(parrot.currentSpeechBubble, parrot.x, parrot.y - 145);
    }
}

function update(dt){
    parrot.hunger -= dt * 0.003;
    if(parrot.hunger <= 20) parrot.mood = "HUNGRY";
    else parrot.mood = "HAPPY";

    if(parrot.bubbleTimer > 0){
        parrot.bubbleTimer -= dt;
        if(parrot.bubbleTimer <=0) parrot.currentSpeechBubble = "";
    }

    statusText.innerText = `Mood: ${parrot.mood} | Hunger: ${Math.round(parrot.hunger)}`;
    saveGame();
}

sayButton.addEventListener("click", ()=>{
    const inputText = phraseInput.value.trim();
    phraseInput.value = "";
    if(!inputText) return;

    if(containsForbiddenPhrase(inputText)){
        parrot.currentSpeechBubble = "I cannot say that!";
        parrot.bubbleTimer = 3000;
        return;
    }

    if(!parrot.learnedPhrases.includes(inputText)){
        parrot.learnedPhrases.push(inputText);
    }
    const chosenPhrase = parrot.learnedPhrases[Math.floor(Math.random() * parrot.learnedPhrases.length)];
    parrot.currentSpeechBubble = chosenPhrase;
    parrot.bubbleTimer = 3500;
});

feedButton.addEventListener("click", ()=>{
    parrot.hunger = Math.min(100, parrot.hunger + 35);
});

let lastTime = performance.now();
function gameLoop(time){
    const deltaTime = time - lastTime;
    lastTime = time;
    update(deltaTime);
    draw();
    requestAnimationFrame(gameLoop);
}

loadGame();
requestAnimationFrame(gameLoop);
