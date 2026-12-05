const defaultData = {
    coins: 100,
    exp: 0,
    level: 1,
    lastReward: "",
    quests: [],
    collection: [],
    journal: [],
    visited: [],
    stats: {
        gamesPlayed: 0,
        quizzesCompleted: 0,
        itemsCollected: 0,
        locationsVisited: 0
    },
    character: {
        hair: "#ffadd1",
        outfit: "#a9d9ef",
        skirt: "#cbb5f1"
    }
};

let gameData;

function loadGame() {
    try {
        const saved = JSON.parse(localStorage.getItem("mochilandSave"));
        gameData = {
            ...defaultData,
            ...(saved || {}),
            stats: { ...defaultData.stats, ...(saved?.stats || {}) },
            character: { ...defaultData.character, ...(saved?.character || {}) }
        };
    } catch {
        gameData = structuredClone(defaultData);
    }

    saveGame();
}

function saveGame() {
    localStorage.setItem("mochilandSave", JSON.stringify(gameData));
}

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function updateHeader() {
    document.querySelectorAll("#coinCount").forEach(el => {
        el.textContent = gameData.coins;
    });

    document.querySelectorAll("#levelCount").forEach(el => {
        el.textContent = gameData.level;
    });
}

function reward(coins, exp, message = "") {
    gameData.coins += coins;
    gameData.exp += exp;

    while (gameData.exp >= 100) {
        gameData.exp -= 100;
        gameData.level++;
        gameData.coins += 20;
    }

    if (message) addActivity(message);

    saveGame();
    updateHome();
}

function spendCoins(amount) {
    if (amount <= 0 || gameData.coins < amount) return false;

    gameData.coins -= amount;
    saveGame();
    updateHome();

    return true;
}

function addActivity(message) {
    gameData.activity ||= [];

    gameData.activity.unshift({
        message,
        date: new Date().toLocaleString()
    });

    gameData.activity = gameData.activity.slice(0, 12);
    saveGame();
    renderActivity();
}

function renderActivity() {
    const list = document.getElementById("recentActivity");
    if (!list) return;

    list.innerHTML = gameData.activity?.length
        ? gameData.activity.map(item => `
            <div class="activity-entry">
                <span>✧</span>
                <div>
                    ${escapeHTML(item.message)}
                    <small>${escapeHTML(item.date)}</small>
                </div>
            </div>
        `).join("")
        : "<p>Your adventure log is still empty!</p>";
}

function updateHome() {
    updateHeader();

    const level = document.getElementById("homeLevel");
    const expText = document.getElementById("expText");
    const expBar = document.getElementById("expBar");
    const date = document.getElementById("todayDate");

    if (level) level.textContent = `Level ${gameData.level}`;
    if (expText) expText.textContent = `${gameData.exp} / 100 EXP`;
    if (expBar) expBar.style.width = `${gameData.exp}%`;

    if (date) {
        date.textContent = new Date().toLocaleDateString("en-US", {
            day: "numeric",
            month: "short",
            year: "numeric"
        });
    }

    renderActivity();
}

function setupMenu() {
    const toggle = document.getElementById("menuToggle");
    const menu = document.getElementById("dropdownMenu");

    if (!toggle || !menu) return;

    toggle.addEventListener("click", () => {
        menu.classList.toggle("open");
    });
}

function setupDailyReward() {
    const button = document.getElementById("dailyReward");
    const message = document.getElementById("rewardMessage");

    if (!button) return;

    const today = new Date().toLocaleDateString("en-CA");

    if (gameData.lastReward === today) {
        button.disabled = true;
        button.textContent = "Claimed";
        if (message) message.textContent = "Come back tomorrow!";
    }

    button.addEventListener("click", () => {
        if (gameData.lastReward === today) return;

        gameData.lastReward = today;
        reward(25, 15, "Collected daily reward!");

        button.disabled = true;
        button.textContent = "Claimed";

        if (message) {
            message.textContent = "You received 25 coins and 15 EXP!";
        }
    });
}

const worldPlaces = {
    "Mochi Meadow": "A peaceful green meadow!",
    "Sakura Garden": "Pink petals are floating everywhere!",
    "Starry Lake": "The water reflects a thousand stars.",
    "Mochi Market": "A cozy market full of treasures."
};

function setupWorld() {
    document.querySelectorAll("[data-visit]").forEach(button => {
        button.addEventListener("click", () => {
            const place = button.dataset.visit;
            const message = document.getElementById("worldMessage");

            if (!worldPlaces[place]) return;
            if (message) message.textContent = worldPlaces[place];

            if (!gameData.visited.includes(place)) {
                gameData.visited.push(place);
                gameData.stats.locationsVisited++;
                reward(5, 5, `Discovered ${place}!`);
            }
        });
    });
}

const questData = [
    { id: "visit", name: "Little Explorer", coins: 15, exp: 10 },
    { id: "journal", name: "Memory Keeper", coins: 15, exp: 10 },
    { id: "game", name: "Play Time", coins: 15, exp: 10 },
    { id: "quiz", name: "Little Thinker", coins: 20, exp: 15 }
];

function completeQuest(id) {
    const today = new Date().toLocaleDateString("en-CA");
    const key = `${today}-${id}`;

    if (gameData.quests.includes(key)) return false;

    const quest = questData.find(item => item.id === id);
    if (!quest) return false;

    gameData.quests.push(key);
    reward(quest.coins, quest.exp, `Completed ${quest.name}!`);

    return true;
}

function setupQuests() {
    const list = document.getElementById("questList");
    if (!list) return;

    const today = new Date().toLocaleDateString("en-CA");

    function render() {
        list.innerHTML = questData.map(quest => {
            const done = gameData.quests.includes(`${today}-${quest.id}`);

            return `
                <article class="quest-item ${done ? "completed" : ""}">
                    <strong>${quest.name}</strong>
                    <span>+${quest.coins} coins · +${quest.exp} EXP</span>
                    <button data-quest="${quest.id}" ${done ? "disabled" : ""}>
                        ${done ? "Done ✓" : "Claim"}
                    </button>
                </article>
            `;
        }).join("");

        list.querySelectorAll("[data-quest]").forEach(button => {
            button.addEventListener("click", () => {
                completeQuest(button.dataset.quest);
                render();
            });
        });
    }

    render();
}

function setupCollection() {
    const list = document.getElementById("collectionList");
    if (!list) return;

    list.innerHTML = gameData.collection.length
        ? gameData.collection.map(item => `
            <article class="collection-item">
                <span>${escapeHTML(item.icon)}</span>
                <strong>${escapeHTML(item.name)}</strong>
                <small>${escapeHTML(item.description)}</small>
            </article>
        `).join("")
        : "<p>Your collection is waiting for treasures!</p>";
}

function addCollection(id, name, icon, description = "A little treasure from MochiLand.") {
    if (gameData.collection.some(item => item.id === id)) return false;

    gameData.collection.push({ id, name, icon, description });
    gameData.stats.itemsCollected++;

    saveGame();
    setupCollection();

    return true;
}

function setupJournal() {
    const input = document.getElementById("journalInput");
    const button = document.getElementById("saveJournal");
    const list = document.getElementById("journalList");
    const message = document.getElementById("journalMessage");

    if (!input || !button || !list) return;

    function render() {
        list.innerHTML = gameData.journal.map(entry => `
            <article class="journal-entry">
                <small>${escapeHTML(entry.date)}</small>
                <p>${escapeHTML(entry.text)}</p>
            </article>
        `).reverse().join("");
    }

    button.addEventListener("click", () => {
        const text = input.value.trim();

        if (!text) {
            if (message) message.textContent = "Write something first!";
            return;
        }

        gameData.journal.push({
            text,
            date: new Date().toLocaleString()
        });

        input.value = "";
        reward(0, 5, "Saved a journal memory!");
        completeQuest("journal");

        if (message) message.textContent = "Memory saved!";
        render();
    });

    render();
}

function setupCharacter() {
    const preview = document.getElementById("characterPreview");
    if (!preview) return;

    const hair = document.getElementById("hairColor");
    const outfit = document.getElementById("outfitColor");
    const skirt = document.getElementById("skirtColor");
    const save = document.getElementById("saveCharacter");

    if (!hair || !outfit || !skirt || !save) return;

    hair.value = gameData.character.hair;
    outfit.value = gameData.character.outfit;
    skirt.value = gameData.character.skirt;

    function update() {
        preview.querySelector(".studio-hair").style.background = hair.value;
        preview.querySelector(".studio-outfit").style.background = outfit.value;
        preview.querySelector(".studio-skirt").style.background = skirt.value;
    }

    [hair, outfit, skirt].forEach(input => {
        input.addEventListener("input", update);
    });

    save.addEventListener("click", () => {
        gameData.character = {
            hair: hair.value,
            outfit: outfit.value,
            skirt: skirt.value
        };

        reward(0, 5, "Saved a new character style!");
    });

    update();
}


function setupNumberGame() {
    const start = document.getElementById("numberStart");
    const input = document.getElementById("numberInput");
    const guess = document.getElementById("numberGuess");
    const result = document.getElementById("numberResult");
    const attempts = document.getElementById("numberAttempts");

    if (!start || !input || !guess || !result) return;

    let secret = 0;
    let count = 0;
    let active = false;

    function makeGuess() {
        if (!active) {
            result.textContent = "Press Start Game first!";
            return;
        }

        const value = Number(input.value);

        if (!Number.isInteger(value) || value < 1 || value > 20) {
            result.textContent = "Enter a number from 1 to 20!";
            return;
        }

        count++;
        if (attempts) attempts.textContent = `Attempts: ${count}`;

        if (value === secret) {
            result.textContent = `Correct! The number was ${secret}! 🎉`;
            active = false;
            gameData.stats.gamesPlayed++;
            reward(15, 10, "Won Number Guessing!");
            completeQuest("game");
        } else {
            result.textContent = value < secret ? "Too low! Try higher ↑" : "Too high! Try lower ↓";
        }

        input.value = "";
        input.focus();
    }

    start.addEventListener("click", () => {
        secret = Math.floor(Math.random() * 20) + 1;
        count = 0;
        active = true;
        input.value = "";
        result.textContent = "Guess a number from 1 to 20!";
        if (attempts) attempts.textContent = "Attempts: 0";
        input.focus();
    });

    guess.addEventListener("click", makeGuess);
    input.addEventListener("keydown", event => {
        if (event.key === "Enter") makeGuess();
    });
}

function setupRPS() {
    const result = document.getElementById("rpsResult");
    const buttons = document.querySelectorAll("[data-rps]");
    if (!result || !buttons.length) return;

    const choices = ["rock", "paper", "scissors"];

    buttons.forEach(button => {
        button.addEventListener("click", () => {
            const player = button.dataset.rps;
            if (!choices.includes(player)) return;

            const computer = choices[Math.floor(Math.random() * 3)];

            if (player === computer) {
                result.textContent = `It's a tie! Mochi chose ${computer}.`;
                return;
            }

            const won =
                (player === "rock" && computer === "scissors") ||
                (player === "paper" && computer === "rock") ||
                (player === "scissors" && computer === "paper");

            result.textContent = won
                ? `You won! Mochi chose ${computer}!`
                : `Mochi won! Mochi chose ${computer}.`;

            if (won) {
                gameData.stats.gamesPlayed++;
                reward(10, 5, "Won Rock Paper Scissors!");
                completeQuest("game");
            }
        });
    });
}

function setupMemory() {
    const start = document.getElementById("memoryStart");
    const grid = document.getElementById("memoryGrid");
    const result = document.getElementById("memoryResult");

    if (!start || !grid || !result) return;

    const symbols = ["🌸", "🍓", "🧸", "⭐", "🍡", "🌷"];
    let cards = [];
    let opened = [];
    let matched = 0;
    let locked = false;

    start.addEventListener("click", () => {
        cards = [...symbols, ...symbols].sort(() => Math.random() - 0.5);
        opened = [];
        matched = 0;
        locked = false;

        result.textContent = "Find all matching pairs!";

        grid.innerHTML = cards.map((symbol, index) =>
            `<button type="button" class="memory-card" data-memory="${index}">?</button>`
        ).join("");

        grid.querySelectorAll("[data-memory]").forEach(card => {
            card.addEventListener("click", () => {
                if (locked || card.classList.contains("matched") || card.classList.contains("flipped")) return;

                const index = Number(card.dataset.memory);
                card.textContent = cards[index];
                card.classList.add("flipped");
                opened.push(card);

                if (opened.length !== 2) return;

                locked = true;
                const [first, second] = opened;
                const firstValue = cards[Number(first.dataset.memory)];
                const secondValue = cards[Number(second.dataset.memory)];

                if (firstValue === secondValue) {
                    first.classList.add("matched");
                    second.classList.add("matched");
                    matched++;
                    opened = [];
                    locked = false;

                    result.textContent = `Matches: ${matched}/6`;

                    if (matched === 6) {
                        result.textContent = "Amazing! You found every pair! 🎉";
                        gameData.stats.gamesPlayed++;
                        reward(20, 15, "Completed Memory Cards!");
                        completeQuest("game");
                    }
                } else {
                    result.textContent = "Not a match! Try again.";

                    setTimeout(() => {
                        first.textContent = "?";
                        second.textContent = "?";
                        first.classList.remove("flipped");
                        second.classList.remove("flipped");
                        opened = [];
                        locked = false;
                    }, 750);
                }
            });
        });
    });
}

function setupTicTacToe() {
    const board = document.getElementById("ticBoard");
    const result = document.getElementById("ticResult");
    const start = document.getElementById("ticStart");

    if (!board || !result || !start) return;

    const cells = [...board.querySelectorAll("[data-cell]")];
    if (cells.length !== 9) return;

    const patterns = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8],
        [0, 3, 6], [1, 4, 7], [2, 5, 8],
        [0, 4, 8], [2, 4, 6]
    ];

    let values = Array(9).fill("");
    let active = false;

    function hasWin(symbol) {
        return patterns.some(pattern =>
            pattern.every(index => values[index] === symbol)
        );
    }

    function finish(message, won = false) {
        active = false;
        result.textContent = message;
        cells.forEach(cell => cell.disabled = true);

        if (won) {
            gameData.stats.gamesPlayed++;
            reward(15, 10, "Won Tic Tac Toe!");
            completeQuest("game");
        }
    }

    function computerMove() {
        const empty = values.map((value, index) => value === "" ? index : -1)
            .filter(index => index !== -1);

        if (!empty.length) {
            finish("It's a tie!");
            return;
        }

        let move = empty.find(index => {
            const test = [...values];
            test[index] = "O";
            return patterns.some(pattern => pattern.every(i => test[i] === "O"));
        });

        if (move === undefined) {
            move = empty.find(index => {
                const test = [...values];
                test[index] = "X";
                return patterns.some(pattern => pattern.every(i => test[i] === "X"));
            });
        }

        if (move === undefined && values[4] === "") move = 4;
        if (move === undefined) move = empty[Math.floor(Math.random() * empty.length)];

        values[move] = "O";
        cells[move].textContent = "O";
        cells[move].disabled = true;

        if (hasWin("O")) finish("Mochi won! Try again!");
        else if (values.every(Boolean)) finish("It's a tie!");
        else {
            active = true;
            result.textContent = "Your turn!";
        }
    }

    function reset() {
        values = Array(9).fill("");
        active = true;
        cells.forEach(cell => {
            cell.textContent = "";
            cell.disabled = false;
        });
        result.textContent = "Your turn! You are X.";
    }

    cells.forEach(cell => {
        cell.addEventListener("click", () => {
            const index = Number(cell.dataset.cell);
            if (!active || values[index]) return;

            values[index] = "X";
            cell.textContent = "X";
            cell.disabled = true;

            if (hasWin("X")) {
                finish("You won! Great game! 🎉", true);
            } else if (values.every(Boolean)) {
                finish("It's a tie!");
            } else {
                active = false;
                result.textContent = "Mochi is thinking...";
                setTimeout(computerMove, 350);
            }
        });
    });

    start.addEventListener("click", reset);
    reset();
}

function setupCatchGame() {
    const start = document.getElementById("catchStart");
    const area = document.getElementById("catchArea");
    const status = document.getElementById("catchStatus");

    if (!start || !area || !status) return;

    let score = 0;
    let time = 15;
    let active = false;
    let timer = null;
    let spawner = null;

    function stopGame() {
        active = false;
        clearInterval(timer);
        clearInterval(spawner);

        area.innerHTML = `<p>Time's up! Your score: ${score} 🌸</p>`;
        status.textContent = `Final score: ${score}`;

        if (score >= 5) {
            gameData.stats.gamesPlayed++;
            reward(15, 10, "Completed Catch Sakura!");
            completeQuest("game");
        }
    }

    start.addEventListener("click", () => {
        clearInterval(timer);
        clearInterval(spawner);

        score = 0;
        time = 15;
        active = true;
        area.innerHTML = "";
        status.textContent = "Score: 0 · Time: 15s";

        function spawnPetal() {
            if (!active) return;

            const petal = document.createElement("button");
            petal.type = "button";
            petal.className = "catch-petal";
            petal.textContent = "🌸";
            petal.style.left = `${Math.random() * 85}%`;

            petal.addEventListener("click", () => {
                if (!active) return;
                score++;
                petal.remove();
                status.textContent = `Score: ${score} · Time: ${time}s`;
            });

            area.appendChild(petal);
            setTimeout(() => petal.remove(), 2500);
        }

        spawnPetal();
        spawner = setInterval(spawnPetal, 650);

        timer = setInterval(() => {
            time--;
            status.textContent = `Score: ${score} · Time: ${time}s`;
            if (time <= 0) stopGame();
        }, 1000);
    });
}

const dialogueScenes = {
    home: [
        "Welcome to MochiLand! ♡",
        "Ready for a little adventure today?",
        "Don't forget your daily rewards!"
    ],
    world: [
        "Look at all these lovely places!",
        "Where should we explore first?"
    ],
    quests: [
        "There are new quests waiting!",
        "Complete them to earn coins and EXP!"
    ],
    collection: [
        "Your collection looks adorable!",
        "Keep collecting little treasures!"
    ],
    character: [
        "Let's create a cute new outfit!",
        "Make your character look amazing!"
    ],
    journal: [
        "Every adventure deserves a memory.",
        "Write something lovely today!"
    ],
    minigames: [
        "Let's play something!",
        "I believe you can win!"
    ],
    quiz: [
        "Time to test your brain!",
        "Take your time and do your best!"
    ],
    garden: [
        "Your little garden needs some love!",
        "Let's grow something beautiful!"
    ],
    shop: [
        "Welcome to the little shop!",
        "I wonder what treasures we can find!"
    ],
    achievements: [
        "Look how far you've come!",
        "Keep going, little adventurer!"
    ]
};


function setupDialogue() {
    if (document.querySelector(".dialog-character")) return;

    const page = document.body.dataset.page || "home";
    const lines = dialogueScenes[page] || dialogueScenes.home;

    const character = document.createElement("div");
    character.className = "dialog-character";

    character.innerHTML = `
        <div class="dialog-box">
            <div class="dialog-top">
                <strong class="dialog-name">Mochi ♡</strong>
                <span class="dialog-page"></span>
                <button class="dialog-close">×</button>
            </div>

            <div class="dialog-content">
                <div class="dialog-avatar">🐰</div>
                <div class="dialog-message">
                    <p class="dialog-text"></p>
                    <span class="dialog-indicator">▼</span>
                </div>
            </div>

            <div class="dialog-controls">
                <button class="dialog-skip">Skip</button>
                <button class="dialog-next">Next →</button>
            </div>
        </div>
    `;

    document.body.appendChild(character);

    const text = character.querySelector(".dialog-text");
    const avatar = character.querySelector(".dialog-avatar");
    const pageCount = character.querySelector(".dialog-page");
    const next = character.querySelector(".dialog-next");
    const indicator = character.querySelector(".dialog-indicator");

    let index = 0;
    let letter = 0;
    let timer = null;
    let typing = false;
    let finished = false;

    const expressions = ["🐰", "🐰", "🐇", "🐰", "🐰"];

    function showLine() {
        clearInterval(timer);

        if (index >= lines.length) {
            closeDialogue();
            return;
        }

        letter = 0;
        typing = true;

        text.textContent = "";
        avatar.textContent = expressions[index % expressions.length];
        pageCount.textContent = `${index + 1} / ${lines.length}`;
        next.textContent = "Next →";
        indicator.style.opacity = "0";

        const message = lines[index];

        timer = setInterval(() => {
            text.textContent += message[letter];
            letter++;

            if (letter >= message.length) {
                clearInterval(timer);
                typing = false;
                indicator.style.opacity = "1";

                next.textContent =
                    index === lines.length - 1 ? "Finish ✓" : "Next →";
            }
        }, 30);
    }

    function closeDialogue() {
        clearInterval(timer);
        finished = true;
        character.classList.add("dialog-exit");

        setTimeout(() => {
            character.remove();
        }, 350);
    }

    next.addEventListener("click", () => {
        if (finished) return;

        if (typing) {
            clearInterval(timer);
            text.textContent = lines[index];
            typing = false;
            indicator.style.opacity = "1";
            next.textContent =
                index === lines.length - 1 ? "Finish ✓" : "Next →";
            return;
        }

        index++;
        showLine();
    });

    character.querySelector(".dialog-skip").addEventListener("click", closeDialogue);
    character.querySelector(".dialog-close").addEventListener("click", closeDialogue);

    character.classList.add("dialog-enter");
    showLine();
}


function initializeGame() {
    loadGame();

    setupMenu();
    setupDailyReward();
    setupWorld();
    setupQuests();
    setupCollection();
    setupCharacter();
    setupJournal();

    setupNumberGame();
    setupRPS();
    setupMemory();
    setupTicTacToe();
    setupCatchGame();

    setupDialogue();

    updateHome();
}

document.addEventListener("DOMContentLoaded", initializeGame);