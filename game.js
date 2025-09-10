// DOM Elements
const output = document.getElementById('game-output');
const inputArea = document.getElementById('input-area');
const input = document.getElementById('game-input');
const timerDisplay = document.getElementById('timer');
const vaultOverlay = document.getElementById('vault-overlay');
const gameHeader = document.getElementById('header'); // ADDED: For easier access to the header

// --- Game State ---
let gameState = {
    currentRoom: null,
    currentPuzzle: null,
    inventory: [],
    codes: { 1: 0, 2: 0, 3: 0, 4: 0 },
    tries: {},
    difficulty: 1,
    timeLeft: 300,
    timerId: null,
    gameRunning: false,
    music: null,
};

const musicFiles = ['background.wav', 'longnight.wav', 'alone.wav', 'ambient.wav', 'calm.wav', 'silence.wav'];

const achievementList = {
    "BRAINSTORMER_1": { text: "Brainstormer 1: Solved Chamber of Light without hints.", unlocked: false },
    "SHARD_SEEKER":   { text: "Shard Seeker: Acquired the Shard of Light.", unlocked: false },
    "BEACON_OF_LIGHT":{ text: "Beacon of Light: Solved Chamber of Light.", unlocked: false },
    "BRAINSTORMER_2": { text: "Brainstormer 2: Solved Echo Library without hints.", unlocked: false },
    "WHISPERS":       { text: "Whispers of the Forgotten: Solved Echo Library.", unlocked: false },
    "BRAINSTORMER_3": { text: "Brainstormer 3: Solved Machine Core without hints.", unlocked: false },
    "CORE_FINDER":    { text: "Core Finder: Acquired the Motherboard.", unlocked: false },
    "HEART_OF_VAULT": { text: "Heart of the Vault: Solved Machine Core.", unlocked: false },
    "BRAINSTORMER_4": { text: "Brainstormer 4: Solved The Eye of Silence without hints.", unlocked: false },
    "CODEBREAKER":    { text: "Codebreaker: Solved The Eye of Silence.", unlocked: false },
    "EXPLORER":       { text: "Explorer: Escaped the Vault.", unlocked: false },
};


// --- Utility Functions ---
function print(text) {
    const p = document.createElement('p');
    p.innerHTML = text.replace(/\n/g, '<br>');
    output.appendChild(p);
    output.scrollTop = output.scrollHeight;
}

function printChoices(choices) {
    const container = document.createElement('div');
    container.className = 'choices-container';
    choices.forEach(choice => {
        const a = document.createElement('a');
        a.className = 'choice-link';
        a.textContent = choice.text;
        a.href = '#';
        a.dataset.command = choice.command;
        container.appendChild(a);
    });
    output.appendChild(container);
    output.scrollTop = output.scrollHeight;
}

function showInput() { inputArea.classList.remove('hidden'); input.focus(); }
function hideInput() { inputArea.classList.add('hidden'); input.value = ''; }
function clearScreen() { output.innerHTML = ''; }

function playSound(file, loop = false) {
    if (gameState.music) gameState.music.pause();
    if (file === null) return;
    gameState.music = new Audio(file);
    gameState.music.loop = loop;
    gameState.music.play().catch(e => console.error("Audio play failed.", e));
}

function updateTimerDisplay() {
    const minutes = Math.floor(gameState.timeLeft / 60);
    const seconds = gameState.timeLeft % 60;
    timerDisplay.textContent = `Time Left: ${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function startTimer() {
    if (gameState.timerId) clearInterval(gameState.timerId);
    gameState.timerId = setInterval(() => {
        if (gameState.gameRunning && gameState.timeLeft > 0) {
            gameState.timeLeft--;
            updateTimerDisplay();
        } else if (gameState.timeLeft <= 0) {
            gameOver("Time's up! The vault claims another victim.");
        }
    }, 1000);
}

function stopTimer() { if (gameState.timerId) clearInterval(gameState.timerId); }

function changeTime(seconds) {
    gameState.timeLeft = Math.max(0, gameState.timeLeft + seconds);
    if (seconds > 0) print(`\n<p style="color: #33FFDD;">[Bonus! ${seconds} seconds added.]</p>`);
    if (seconds < 0) print(`\n<p style="color: #FF69B4;">[Penalty! ${-seconds} seconds lost.]</p>`);
    updateTimerDisplay();
}

function addToInventory(item) {
    if (!gameState.inventory.includes(item)) {
        gameState.inventory.push(item);
        print(`\n<p style="color: #33FFDD;">[${item} has been added to your inventory.]</p>`);
        if (item === 'Shard') unlockAchievement('SHARD_SEEKER');
        if (item === 'Motherboard') unlockAchievement('CORE_FINDER');
    }
}

function showInventory(fromWinScreen = false) {
    clearScreen();
    print("--- Inventory ---");
    if (gameState.inventory.length === 0) print("Your inventory is empty.");
    else gameState.inventory.forEach((item, index) => print(`${index + 1}. ${item}`));
    print("-----------------");

    if (fromWinScreen) {
        printChoices([{ text: "« Back to Win Screen", command: "back_to_win_screen" }]);
    } else {
        printChoices([{ text: "« Back to Main Hall", command: "back_to_main" }]);
    }
}


function hasItem(item) { return gameState.inventory.includes(item); }

function unlockAchievement(key) {
    if (achievementList[key] && !achievementList[key].unlocked) {
        achievementList[key].unlocked = true;
        print(`<p style="color: #FFD700;">[Achievement Unlocked: ${achievementList[key].text}]</p>`);
    }
}

function showAchievements(fromWinScreen = false) {
    clearScreen();
    print("--- Achievements ---");
    for (const key in achievementList) {
        const ach = achievementList[key];
        const status = ach.unlocked ? '<span style="color: #50fa7b;">Unlocked</span>' : '<span style="color: #ff5555;">Locked</span>';
        print(`${ach.text} [${status}]`);
    }
    print("--------------------");
    if (fromWinScreen) {
        printChoices([{ text: "« Back to Win Screen", command: "back_to_win_screen" }]);
    } else {
        printChoices([{ text: "« Back to Main Hall", command: "back_to_main" }]);
    }
}

function resetGame() {
    stopTimer();
    hideInput();
    vaultOverlay.classList.add('hidden');
    vaultOverlay.classList.remove('open');
    gameHeader.classList.remove('hidden'); // ADDED: Ensure header is visible on restart

    Object.keys(achievementList).forEach(key => achievementList[key].unlocked = false);
    gameState = {
        ...gameState,
        currentRoom: null,
        currentPuzzle: 'start_prompt',
        inventory: [],
        codes: { 1: 0, 2: 0, 3: 0, 4: 0 },
        tries: {},
        timeLeft: 300,
        gameRunning: false,
    };
    playSound(null);
}

// --- Main Game Logic ---
function startGame() {
    resetGame();
    clearScreen();
    document.body.style.animation = 'blindingLight 2s forwards';
    playSound('crash.wav');
    setTimeout(() => {
        document.body.style.animation = '';
        print("=====================================================================================\n                                 THE VAULT OF ECHOES\n=====================================================================================");
        print("\nA deafening crash. A blinding white light. Then nothing.");
        print("\nYou awaken alone in a vast, stone-carved labyrinth where every footstep echoes like a heartbeat in the dark. The air is thick with silence until a voice, cold and disembodied, slithers through the gloom:");
        print("\n\"<i>Your memories lie shattered across four sealed chambers... Solve their riddles. Reclaim the fragments... Unlock the final code... before the Vaults gates close forever.</i>\"");
        print("\nChoose your Difficulty Mode:");
        gameState.currentPuzzle = 'difficulty_select';
        printChoices([
            { text: "0 - Easy (7 min, Free Hints, No Penalty)", command: "0" },
            { text: "1 - Normal (5 min, Hints Cost Time)", command: "1" },
            { text: "2 - Hard (3 min, No Hints, High Penalties)", command: "2" }
        ]);
    }, 2000);
}

function startPrompt() {
    clearScreen();
    print("\nWill you escape or will the Vault of Echoes become your tomb?");
    gameState.currentPuzzle = 'start_prompt';
    printChoices([{ text: "Start Game", command: "start" }, { text: "Exit", command: "exit" }]);
}

function mainMenu(message = null) {
    clearScreen();
    if (message) print(message);
    gameState.currentRoom = 'main_hall';
    gameState.currentPuzzle = 'main_hall_choice';
    hideInput();
    print("\nYou are in the main hall. Four doors stand before you. What would you like to do?");
    printChoices([
        { text: "1. Enter Chamber of Light", command: "1" },
        { text: "2. Enter Echo Library", command: "2" },
        { text: "3. Enter Machine Core", command: "3" },
        { text: "4. Enter The Eye of Silence", command: "4" },
        { text: "5. Check Inventory", command: "5" },
        { text: "6. View Achievements", command: "6" },
        { text: "7. Try to escape", command: "7" },
        { text: "8. Exit Game", command: "8" }
    ]);
}

function enterRoom(roomNumber) {
    clearScreen();
    gameState.currentRoom = `room${roomNumber}`;
    hideInput();
    switch (roomNumber) {
        case 1:
            print("<b>You have entered The Chamber of Light.</b>");
            print("You step into a room bathed in radiant brilliance so pure it blurs the edges of reality... The air hums with silent tension, and every reflection feels like it's watching, waiting.");
            print("A soft chime rings out, and words appear etched in glowing script:\n<i>Truth lies only where light cannot reach...</i>");
            break;
        case 2:
            print("<b>You step into the Echo Library.</b>");
            print("Dust floats like memory in the air. Towering shelves stretch into shadows above... A disembodied whisper loops faintly: \"<i>Only truth can read what was hidden...</i>\"");
            break;
        case 3:
            print("<b>The door hisses open... You step into the Machine Core.</b>");
            print("You step into a chamber of grinding gears, flickering lights, and pulsing conduits... The air smells of oil and ozone.");
            print("A metallic voice loops a distorted phrase:\n<i>Cycle.... interrupted. Error: Consciousness unresolved.</i>");
            break;
        case 4:
            print("<b>You cross the threshold into The Eye of Silence.</b>");
            print("You step into stillness true and absolute... High above, suspended in darkness, a single stone eye gazes down, unblinking.");
            print("Words, etched into the floor beneath you, fade into view:\n<i>The past remembers. The Eye sees...</i>");
            break;
    }
    showRoomOptions(roomNumber);
}

function showRoomOptions(roomNumber) {
    gameState.currentPuzzle = 'room_choice';
    hideInput();
    print("\nWhich area would you like to search?");
    let choices = [];
    switch (roomNumber) {
        case 1: choices = [ { text: "1. Inspect the shelf", command: "1" }, { text: "2. Peer into the black hole", command: "2" }, { text: "3. Approach the mirror", command: "3" }, { text: "4. Exit to Main Hall", command: "4" }]; break;
        case 2: choices = [ { text: "1. Approach the Riddle Pedestal", command: "1" }, { text: "2. Inspect the Cipher Cabinet", command: "2" }, { text: "3. Listen to the Whispering Walls", command: "3" }, { text: "4. Exit to Main Hall", command: "4" }]; break;
        case 3: choices = [ { text: "1. Solve The Binary Lock", command: "1" }, { text: "2. Inspect The CPU chamber", command: "2" }, { text: "3. Enter the void box", command: "3" }, { text: "4. Exit to Main Hall", command: "4" }]; break;
        case 4: choices = [ { text: "1. Examine the stone eye", command: "1" }, { text: "2. Search among the scattered fragments", command: "2" }, { text: "3. Study the floor inscriptions", command: "3" }, { text: "4. Exit to Main Hall", command: "4" }]; break;
    }
    printChoices(choices);
}

function askPuzzleOrOfferHint(puzzleKey, question, hintText, cost, prompt) {
    gameState.tries[puzzleKey] = (gameState.tries[puzzleKey] || 0) + 1;
    print(question);
    if (gameState.difficulty === 2 && gameState.tries[puzzleKey] > 1) { print("You have chosen the hard mode. No hints are available."); }
    
    if (gameState.difficulty < 2 && (gameState.difficulty === 0 || gameState.tries[puzzleKey] > 1)) {
        print(`\nDo you want a hint?`);
        if (gameState.difficulty === 1) print(`It will cost you ${cost} seconds.`);
        gameState.currentPuzzle = { type: 'hint_confirm', puzzleKey, question, hintText, cost, prompt };
        hideInput();
        printChoices([{ text: "Yes", command: "yes" }, { text: "No", command: "no" }]);
    } else {
        askPuzzleQuestion(puzzleKey, prompt);
    }
}

function askPuzzleQuestion(puzzleKey, promptText) {
     gameState.currentPuzzle = puzzleKey;
     print(`\n${promptText}`);
     showInput();
}

function processCommand(command) {
    const cmd = command.toLowerCase();
    const puzzle = gameState.currentPuzzle;

    if (cmd === 'back_to_win_screen') {
        showWinScreen(true);
        return;
    }

    if (typeof puzzle === 'object' && puzzle.type) {
        switch (puzzle.type) {
            case 'hint_confirm':
                clearScreen(); print(puzzle.question);
                if (cmd === 'yes') {
                    print(`<br><b>Hint:</b> <i>${puzzle.hintText}</i>`);
                    if (gameState.difficulty === 1) changeTime(-puzzle.cost);
                }
                askPuzzleQuestion(puzzle.puzzleKey, puzzle.prompt);
                return;
            case 'pickup_confirm':
                 clearScreen();
                 if (cmd === 'yes') addToInventory(puzzle.item);
                 else print(`You chose not to pick up the ${puzzle.item}.`);
                 enterRoom(puzzle.roomNumber);
                 return;
        }
    }

    switch (puzzle) {
        case 'difficulty_select':
            const choice = parseInt(cmd);
            if ([0, 1, 2].includes(choice)) {
                gameState.difficulty = choice;
                if (choice === 0) gameState.timeLeft = 7 * 60;
                if (choice === 1) gameState.timeLeft = 5 * 60;
                if (choice === 2) gameState.timeLeft = 3 * 60;
                updateTimerDisplay();
                startPrompt();
            }
            break;
        case 'start_prompt':
            if (cmd === 'start') { gameState.gameRunning = true; startTimer(); playSound(musicFiles[0], true); mainMenu(); }
            else if (cmd === 'exit') gameOver("You have quit before even beginning.");
            break;
        case 'main_hall_choice': handleMainHall(cmd); break;
        case 'room_choice':
            const roomNum = parseInt(gameState.currentRoom.replace('room', ''));
            handleRoomChoice(roomNum, cmd);
            break;
        case 'room1_shelf': case 'room1_mirror': case 'room2_pedestal': case 'room2_cabinet':
        case 'room3_binary': case 'room3_cpu': case 'room4_eye': case 'room4_fragments':
            handlePuzzleAnswer(cmd); break;
        case 'game_over': if (cmd === 'restart') startGame(); break;
        case 'win_screen': handleWinScreenChoice(cmd); break;
    }
}

function handleMainHall(cmd) {
    switch (cmd) {
        case '1': enterRoom(1); break;
        case '2':
             if (hasItem("Shard") && hasItem("Motherboard")) enterRoom(2);
             else mainMenu("<b>[Door Sealed]</b> You need items from both the Chamber of Light and the Machine Core to enter.");
            break;
        case '3': enterRoom(3); break;
        case '4': enterRoom(4); break;
        case '5': showInventory(); break;
        case '6': showAchievements(); break;
        case '7':
            const codeArray = Object.values(gameState.codes);
            const codeStr = codeArray.join('');
            if (codeStr === '3694') gameWin();
            else {
                const displayCode = codeArray.map(c => c === 0 ? '_' : c).join('');
                changeTime(-15);
                mainMenu(`<b>[Access Denied]</b> Code entered: [${displayCode}]. The lock remains sealed.`);
            }
            break;
        case '8': gameOver("You have chosen to exit the vault. The echoes fall silent."); break;
        case 'back_to_main': mainMenu(); break;
    }
}

function handleRoomChoice(roomNumber, choice) {
    clearScreen();
    switch (roomNumber) {
        case 1:
            if (choice === '4') {
                if(gameState.codes[1] > 0) unlockAchievement('BEACON_OF_LIGHT');
                if(gameState.tries['room1_shelf'] === 1 && gameState.tries['room1_mirror'] === 1) unlockAchievement('BRAINSTORMER_1');
                mainMenu();
            } else {
                if (choice === '1') askPuzzleOrOfferHint('room1_shelf', 'In optics, how many primary colors appear in the visible spectrum?', "Not the seven colors of the rainbow, but the core colors.", 30, 'Enter the answer (as a number):');
                else if (choice === '2') { print("You peer into the black hole; a cold breeze pushes you back. Too dangerous!"); showRoomOptions(1); }
                else if (choice === '3') askPuzzleOrOfferHint('room1_mirror', 'I can fill a room but take up no space. What am I?', "It is related to the theme of this room. It's not air.", 30, 'Enter your answer:');
            }
            break;
        case 2:
            if (choice === '4') {
                if(gameState.codes[2] > 0) unlockAchievement('WHISPERS');
                if(gameState.tries['room2_pedestal'] === 1 && gameState.tries['room2_cabinet'] === 1) unlockAchievement('BRAINSTORMER_2');
                mainMenu();
            } else {
                if (choice === '1') askPuzzleOrOfferHint('room2_pedestal', 'I speak without a mouth and hear without ears. I have no body, but I come alive with wind. What am I?', "What repeats your words in a canyon?", 30, 'Enter your answer:');
                else if (choice === '2') askPuzzleOrOfferHint('room2_cabinet', 'Born of ink but speak I may, I hold the minds of those far away. What am I?', "It holds knowledge, yet it cannot think.", 30, 'Enter your answer:');
                else if (choice === '3') { print("The whispers are maddening and indistinct..."); showRoomOptions(2); }
            }
            break;
        case 3:
            if (choice === '4') {
                if(gameState.codes[3] > 0) unlockAchievement('HEART_OF_VAULT');
                if(gameState.tries['room3_binary'] === 1 && gameState.tries['room3_cpu'] === 1) unlockAchievement('BRAINSTORMER_3');
                mainMenu();
            } else {
                if (choice === '1') askPuzzleOrOfferHint('room3_binary', 'A panel displays "00001001". What is this in decimal form?', "This is a binary number. Each position is a power of 2.", 45, 'Enter the answer (as a number):');
                else if (choice === '2') askPuzzleOrOfferHint('room3_cpu', 'I am the brain inside the box... Without me, the machine does nothing. What am I?', "My name sounds like a parent who holds things together.", 30, 'Enter your answer:');
                else if (choice === '3') { print("It's a teleportation device of some kind, but it seems broken."); showRoomOptions(3); }
            }
            break;
        case 4:
            if (choice === '4') {
                if(gameState.codes[4] > 0) unlockAchievement('CODEBREAKER');
                if(gameState.tries['room4_eye'] === 1 && gameState.tries['room4_fragments'] === 1) unlockAchievement('BRAINSTORMER_4');
                mainMenu();
            } else {
                if (choice === '1') askPuzzleOrOfferHint('room4_eye', 'When one reflects on silence, what number holds the weight of all that remains unsaid?', "Think about the sense that is never used in complete silence.", 45, 'Enter your answer (as a number):');
                else if (choice === '2') askPuzzleOrOfferHint('room4_fragments', 'A sequence is carved on the fragments: 8, 27, 64... What is the next number?', "Think about cubic numbers. 2³, 3³, 4³...", 30, 'Enter the answer (as a number):');
                else if (choice === '3') { print("The inscriptions are in a language long dead."); showRoomOptions(4); }
            }
            break;
    }
}

function handlePuzzleAnswer(answer) {
    clearScreen();
    let correct = false;
    const puzzle = gameState.currentPuzzle;
    const roomNumber = parseInt(gameState.currentRoom.replace('room', ''));
    hideInput();

    switch (puzzle) {
        case 'room1_shelf': if (answer === '3') { correct = true; print("Correct! First digit of the escape code acquired!"); gameState.codes[1] = 3; changeTime(30); playSound(musicFiles[1], true); } break;
        case 'room1_mirror': if (answer.toLowerCase() === 'light') { correct = true; print("\nThe mirror shimmers and drops a Glowing Shard!"); changeTime(20); gameState.currentPuzzle = { type: 'pickup_confirm', item: 'Shard', roomNumber }; print("Do you want to pick it up?"); printChoices([{text: "Yes, take the Shard", command: "yes"}, {text: "No, leave it", command: "no"}]); return; } break;
        case 'room2_pedestal': if (answer.toLowerCase() === 'echo') { correct = true; print("\nThe book glows. A whisper forms into a note: 'The key is trapped in silence.'"); changeTime(30); playSound(musicFiles[2], true); } break;
        case 'room2_cabinet': if (answer.toLowerCase().includes('book')) { correct = true; print("\nThe cabinet clicks open. The second code digit is revealed: 6"); gameState.codes[2] = 6; changeTime(20); } break;
        case 'room3_binary': if (answer === '9') { correct = true; print("\nCorrect! Third digit of the escape code acquired!"); gameState.codes[3] = 9; changeTime(30); playSound(musicFiles[3], true); } break;
        case 'room3_cpu': if (answer.toLowerCase() === 'motherboard') { correct = true; print("\nCorrect! You see a Motherboard inside the chamber."); changeTime(20); gameState.currentPuzzle = { type: 'pickup_confirm', item: 'Motherboard', roomNumber }; print("Do you want to pick it up?"); printChoices([{text: "Yes, take the Motherboard", command: "yes"}, {text: "No, leave it", command: "no"}]); return; } break;
        case 'room4_eye': if (answer === '2') { correct = true; print("\nThe eye blinks slowly in approval. You realize the final code digit is 4."); gameState.codes[4] = 4; changeTime(30); playSound(musicFiles[4], true); } break;
        case 'room4_fragments': if (answer === '125') { correct = true; print("\nThe fragments pulse and crystallize into a strange key!"); changeTime(20); gameState.currentPuzzle = { type: 'pickup_confirm', item: 'Symbol Key', roomNumber }; print("Do you want to pick it up?"); printChoices([{text: "Yes, take the Key", command: "yes"}, {text: "No, leave it", command: "no"}]); return; } break;
    }

    if (!correct) { print("\nWrong answer. Keep exploring."); if (gameState.difficulty > 0) changeTime(-10); }
    showRoomOptions(roomNumber);
}

function gameOver(message) {
    clearScreen(); stopTimer(); playSound(null); hideInput();
    gameState.gameRunning = false;
    print(`======================================\n            GAME OVER\n======================================`);
    print(message);
    printChoices([{text: "Restart", command: "restart"}]);
    gameState.currentPuzzle = 'game_over';
}

function showWinScreen(isReturning = false) {
    clearScreen();
    gameState.currentPuzzle = 'win_screen';
    if (!isReturning) {
        print("**************************************************************************\n       Congratulations! You've escaped The Vault of Echoes!              \n**************************************************************************");
        print(`<br>Final Time: <b>${timerDisplay.textContent.replace('Time Left: ', '')}</b>`);
    }
    
    print("\nWhat would you like to do next?");
    printChoices([
        {text: "View Final Inventory", command: "inventory"},
        {text: "View Achievements", command: "achievements"}, 
        {text: "View Credits", command: "credits"},
        {text: "Restart Game", command: "restart"},
        {text: "Exit Game", command: "exit"} // ADDED: Exit option
    ]);
}

function handleWinScreenChoice(command) {
    switch(command) {
        case 'inventory':
            showInventory(true);
            break;
        case 'achievements':
            showAchievements(true);
            break;
        case 'credits':
            animatedCredits();
            break;
        case 'restart':
            startGame();
            break;
        case 'exit': // ADDED: Handler for the exit command
            exitGame();
            break;
    }
}

function gameWin() {
    clearScreen(); stopTimer(); hideInput();
    gameState.gameRunning = false;
    unlockAchievement('EXPLORER');
    
    vaultOverlay.classList.remove('hidden');
    setTimeout(() => vaultOverlay.classList.add('open'), 100);
    playSound('openvault.wav');

    // FIX: Hide the overlay after the animation so buttons can be clicked.
    // The animation takes 2 seconds (2000ms), so we wait slightly longer.
    setTimeout(() => {
        vaultOverlay.classList.add('hidden');
    }, 2200);

    setTimeout(() => {
        playSound('bright.wav', true);
        showWinScreen();
    }, 2500);
}

// ADDED: Function to cleanly exit the game from the win screen
function exitGame() {
    clearScreen();
    stopTimer();
    playSound(null);
    hideInput();
    gameHeader.classList.add('hidden'); // Hide the header for a cleaner look
    print("<h2>Thank you for playing The Vault of Echoes!</h2>");
}

function animatedCredits() {
    clearScreen();
    const creditsContainer = document.createElement('div');
    creditsContainer.id = 'credits-container';
    creditsContainer.innerHTML = `
        <h2>THE VAULT OF ECHOES</h2><br>
        <p>A Text-Based Puzzle Adventure Game</p><br><br>
        <p><b>Designed and Programmed By:</b></p>
        <p>Arin Singh</p><br><br>
        <p><b>Background Music:</b></p>
        <p>Bensounds & Pixabay</p><br><br>
        <p><b>Special Thanks To:</b></p>
        <p>Gemini and ChatGPT</p><br><br><br>
        <h2>Thank you for playing!</h2>`;
    document.body.appendChild(creditsContainer);

    setTimeout(() => {
        if(document.body.contains(creditsContainer)) {
            document.body.removeChild(creditsContainer);
        }
        showWinScreen(true); // Return to win screen after credits
    }, 35000);
}

// --- Event Listeners ---
input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
        const command = input.value.trim();
        if (command) processCommand(command);
        input.value = '';
    }
});

output.addEventListener('click', (event) => {
    event.preventDefault();
    const target = event.target;
    if (target.classList.contains('choice-link')) {
        const command = target.dataset.command;
        if (command) { // Check if command exists before processing
            processCommand(command);
        }
    }
});

// Initial game start
window.onload = startGame;