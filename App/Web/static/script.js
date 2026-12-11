let customQuestions = [];
try {
    const saved = JSON.parse(localStorage.getItem("risk-custom-questions") || "[]");
    if (Array.isArray(saved)) customQuestions = saved.filter(q => q && typeof q.text === "string" && ["green", "amber", "red"].includes(q.category));
} catch (error) {}
let players = [];
let turnIndex = 0;
let phase = "green";
let greenPool = [];
let amberPool = [];
let redPool = [];
let isSpinning = false;

const setupScreen = document.getElementById("setup-screen");
const gameScreen = document.getElementById("game-screen");
const playerInput = document.getElementById("player-input");
const addPlayerBtn = document.getElementById("add-player-btn");
const playersList = document.getElementById("players-list");
const startGameBtn = document.getElementById("start-game-btn");
const phaseBadge = document.getElementById("phase-badge");
const currentPlayerBadge = document.getElementById("current-player-badge");
const questionCategoryEl = document.getElementById("question-category");
const questionTextEl = document.getElementById("question-text");
const targetTextEl = document.getElementById("target-text");
const nextQuestionBtn = document.getElementById("next-question-btn");
const skipQuestionBtn = document.getElementById("skip-question-btn");
const remainingTextEl = document.getElementById("remaining-text");
const spinOverlay = document.getElementById("spin-overlay");
const spinnerWheel = document.getElementById("spinner-wheel");
const spinResult = document.getElementById("spin-result");

function renderPlayers() {
    playersList.innerHTML = "";
    players.forEach((name, index) => {
        const pill = document.createElement("div");
        pill.className = "player-pill";
        const number = document.createElement("span");
        number.textContent = `#${index + 1}`;
        pill.append(number, document.createTextNode(name));
        playersList.appendChild(pill);
    });
}

addPlayerBtn.addEventListener("click", () => {
    const name = playerInput.value.trim();
    if (!name) return;
    players.push(name);
    playerInput.value = "";
    renderPlayers();
});

playerInput.addEventListener("keyup", e => {
    if (e.key === "Enter") {
        addPlayerBtn.click();
    }
});

startGameBtn.addEventListener("click", () => {
    if (players.length === 0) {
        alert("Add at least one player, you menace.");
        return;
    }
    init();
    setupScreen.classList.remove("active");
    gameScreen.classList.add("active");
    turnIndex = 0;
    phase = "green";
    updatePhaseBadge();
    updateCurrentPlayerBadge();
});

nextQuestionBtn.addEventListener("click", () => {
    if (isSpinning) return;
    showNextQuestion();
});

skipQuestionBtn.addEventListener("click", () => {
    if (isSpinning) return;
    showNextQuestion();
});

function updatePhaseBadge() {
    if (phase === "green") {
        phaseBadge.textContent = "Phase: Green Warmup";
    } else {
        phaseBadge.textContent = "Phase: Spicy";
    }
}

function updateCurrentPlayerBadge() {
    const name = players[turnIndex] || "-";
    currentPlayerBadge.textContent = "Current: " + name;
}

function setCategoryTag(category) {
    questionCategoryEl.className = "question-tag";
    if (category === "green") {
        questionCategoryEl.classList.add("tag-green");
        questionCategoryEl.textContent = "Green";
    } else if (category === "amber") {
        questionCategoryEl.classList.add("tag-amber");
        questionCategoryEl.textContent = "Amber (Kai-safe)";
    } else if (category === "red") {
        questionCategoryEl.classList.add("tag-red");
        questionCategoryEl.textContent = "Red";
    } else {
        questionCategoryEl.textContent = "Unknown";
    }
}

function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        const tmp = array[i];
        array[i] = array[j];
        array[j] = tmp;
    }
    return array;
}

function getRemainingText() {
    const total = greenPool.length + amberPool.length + redPool.length;
    return total > 0 ? total + " questions remaining" : "No questions left. You broke the game.";
}

function showNextQuestion() {
    if (players.length === 0) return;

    targetTextEl.textContent = "";
    spinOverlay.classList.add("hidden");

    const currentPlayer = players[turnIndex] || "";
    const isKai = currentPlayer.trim().toLowerCase() === "kai";

    let question = null;
    let category = null;

    if (phase === "green" && greenPool.length > 0) {
        question = greenPool.pop();
        category = "green";
    } else {
        if (phase === "green") {
            phase = "spicy";
            updatePhaseBadge();
        }

        if (isKai) {
            if (amberPool.length > 0) {
                question = amberPool.pop();
                category = "amber";
            } else if (redPool.length > 0) {
                question = redPool.pop();
                category = "red";
            } else if (greenPool.length > 0) {
                question = greenPool.pop();
                category = "green";
            }
        } else {
            if (redPool.length > 0) {
                question = redPool.pop();
                category = "red";
            } else if (amberPool.length > 0) {
                question = amberPool.pop();
                category = "amber";
            } else if (greenPool.length > 0) {
                question = greenPool.pop();
                category = "green";
            }
        }
    }

    if (!question) {
        questionTextEl.textContent = "You’ve exhausted all questions. If you’re still sober, that’s on you.";
        questionCategoryEl.textContent = "Done";
        questionCategoryEl.className = "question-tag";
        remainingTextEl.textContent = getRemainingText();
        return;
    }

    questionTextEl.textContent = question.text;
    setCategoryTag(category);
    setBackground(category);
    remainingTextEl.textContent = getRemainingText();
    updateCurrentPlayerBadge();

    if (question.random_target) {
        startSpinForRandomTarget(turnIndex);
    }

    turnIndex = (turnIndex + 1) % players.length;
}

function startSpinForRandomTarget(excludedIndex) {
    if (players.length <= 1) {
        targetTextEl.textContent = "Only one player, you're stuck with yourself, mate.";
        return;
    }

    isSpinning = true;
    spinOverlay.classList.remove("hidden");
    spinResult.textContent = "";

    spinnerWheel.classList.add("spinner-spinning");

    const possibleTargets = players
        .map((p, i) => i)
        .filter(i => i !== excludedIndex);

    const targetIndex = possibleTargets[Math.floor(Math.random() * possibleTargets.length)];
    const targetName = players[targetIndex];

    const finalAngle = 360 * 5 + Math.floor(Math.random() * 360);

    setTimeout(() => {
        spinnerWheel.classList.remove("spinner-spinning");
        spinnerWheel.style.transition = "transform 1.2s cubic-bezier(0.2, 0.8, 0.2, 1)";
        spinnerWheel.style.transform = `rotate(${finalAngle}deg)`;

        setTimeout(() => {
            spinResult.textContent = "It lands on: " + targetName;
            targetTextEl.textContent = "Target: " + targetName;

            setTimeout(() => {
                spinOverlay.classList.add("hidden");
                spinnerWheel.style.transition = "none";
                isSpinning = false;
            }, 900);

        }, 1200);

    }, 1000);
}

function init() {
    greenPool = shuffle(bundledQuestions.green.concat(customQuestions.filter(q => q.category === "green")));
    amberPool = shuffle(bundledQuestions.amber.concat(customQuestions.filter(q => q.category === "amber")));
    redPool = shuffle(bundledQuestions.red.concat(customQuestions.filter(q => q.category === "red")));
    remainingTextEl.textContent = getRemainingText();
}

function setBackground(category) {
    document.body.classList.remove("bg-green", "bg-amber", "bg-red");

    if (category === "green") {
        document.body.classList.add("bg-green");
    } else if (category === "amber") {
        document.body.classList.add("bg-amber");
    } else if (category === "red") {
        document.body.classList.add("bg-red");
    }
}

document.getElementById("restart-btn").addEventListener("click", () => { if (!isSpinning && confirm("Start a new game?")) location.reload(); });
init();

const questionsScreen = document.getElementById("questions-screen");
const customForm = document.getElementById("question-form");
const customText = document.getElementById("custom-text");
const customKai = document.getElementById("custom-kai");
const customGreen = document.getElementById("custom-green");
const customTarget = document.getElementById("custom-target");
const customStatus = document.getElementById("custom-status");
const customList = document.getElementById("custom-list");
function saveCustom(next) {
    try {
        localStorage.setItem("risk-custom-questions", JSON.stringify(next));
        customQuestions = next;
        return true;
    } catch (error) {
        customStatus.textContent = "Could not save questions on this device.";
        return false;
    }
}
function renderCustom() {
    customList.replaceChildren();
    if (!customQuestions.length) customList.textContent = "No custom questions yet.";
    customQuestions.forEach((q, index) => {
        const item = document.createElement("div");
        item.className = "custom-item";
        const text = document.createElement("p");
        text.textContent = q.text;
        const meta = document.createElement("small");
        meta.textContent = q.category === "green" ? "Green warmup" : q.category === "amber" ? "Amber · Kai question" : "Red · Not a Kai question";
        if (q.random_target) meta.textContent += " · Spin bottle";
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "secondary";
        remove.textContent = "Delete";
        remove.addEventListener("click", () => {
            if (confirm("Delete this custom question?") && saveCustom(customQuestions.filter((_, i) => i !== index))) {
                renderCustom();
                customStatus.textContent = "Question deleted.";
            }
        });
        item.append(text, meta, remove);
        customList.appendChild(item);
    });
}
customGreen.addEventListener("change", () => {
    customKai.disabled = customGreen.checked;
    if (customGreen.checked) customKai.value = "no";
});
customForm.addEventListener("submit", e => {
    e.preventDefault();
    const text = customText.value.trim();
    if (!text) { customStatus.textContent = "Enter a question first."; return; }
    const category = customGreen.checked ? "green" : customKai.value === "yes" ? "amber" : "red";
    if (saveCustom([...customQuestions, {id: "custom-" + Date.now(), text, category, random_target: customTarget.checked}])) {
        customForm.reset();
        customKai.disabled = false;
        renderCustom();
        customStatus.textContent = "Question saved.";
    }
});
document.getElementById("manage-questions-btn").addEventListener("click", () => {
    setupScreen.classList.remove("active");
    questionsScreen.classList.add("active");
    renderCustom();
});
document.getElementById("questions-back-btn").addEventListener("click", () => {
    questionsScreen.classList.remove("active");
    setupScreen.classList.add("active");
});
