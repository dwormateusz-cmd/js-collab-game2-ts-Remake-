
import {
    exportSave,
    game,
    getAvailableActions,
    getInventory,
    getRoomDescription,
    importSave,
    move,
    performAction,
    roomNames,
    startGame,
    type Direction,
} from "./engine";

function getElement(selector: string): any {
    return document.querySelector(selector);
}

const roomTitle = getElement("#room-title");
const roomDescription = getElement("#room-description");
const mapElement = getElement("#map");
const inventoryElement = getElement("#inventory");
const actionElement = getElement("#actions");
const logElement = getElement("#event-log");
const energyElement = getElement("#energy-value");
const energyTrack = getElement(".energy-track");
const energyBar = getElement("#energy-bar");
const saveText = getElement("#save-data");
const gameResult = getElement("#game-result");

const directionButtons = document.querySelectorAll("[data-direction]");

function addLog(message: string) {
    const li = document.createElement("li");
    li.textContent = message;

    logElement.prepend(li);

    if (logElement.children.length > 12) {
        logElement.lastElementChild.remove();
    }
}

function renderMap() {
    mapElement.innerHTML = "";

    game.map.forEach((row: number[]) => {
        row.forEach((roomId: number) => {
            const cell = document.createElement("div");
            cell.className = "map-room";

            if (roomId === 0) {
                cell.classList.add("is-empty");
            }
            else if (!game.visitedRooms.includes(roomId)) {
                cell.textContent = "?";
                cell.classList.add("is-unknown");
                cell.setAttribute("aria-label", "Nieodkryte pomieszczenie");
            }
            else {
                cell.textContent = roomNames[roomId];
                cell.setAttribute("aria-label", roomNames[roomId]);

                if (roomId === game.roomId) {
                    cell.classList.add("is-current");
                    cell.setAttribute("aria-current", "location");
                }
            }

            if (roomId !== 0) {
                const directions = ["gora", "dol", "lewo", "prawo"];

                for (let i = 0; i < directions.length; i++) {
                    const direction = directions[i] as Direction;
                    const destination = game.exits[roomId][direction];

                    if (destination) {
                        const passage = document.createElement("span");
                        passage.className = "map-passage";

                        if (direction === "gora") {
                            passage.classList.add("passage-up");
                        }
                        if (direction === "dol") {
                            passage.classList.add("passage-down");
                        }
                        if (direction === "lewo") {
                            passage.classList.add("passage-left");
                        }
                        if (direction === "prawo") {
                            passage.classList.add("passage-right");
                        }

                        if (destination === 4 && !game.officeOpen) {
                            passage.classList.add("is-locked");
                            passage.title = "Zamknięte drzwi do biura";
                        }

                        cell.append(passage);
                    }
                }
            }

            mapElement.append(cell);
        });
    });
}

function renderInventory() {
    inventoryElement.innerHTML = "";

    const items = getInventory();

    if (items.length === 0) {
        const li = document.createElement("li");
        li.textContent = "Pusto — jeszcze nic nie masz.";
        li.className = "empty-inventory";
        inventoryElement.append(li);
    }
    else {
        for (let i = 0; i < items.length; i++) {
            const li = document.createElement("li");
            li.textContent = items[i];
            inventoryElement.append(li);
        }
    }
}

function renderActions() {
    actionElement.innerHTML = "";

    const actions = getAvailableActions();

    if (actions.length === 0) {
        const p = document.createElement("p");

        if (game.ended) {
            p.textContent = "Nie możesz już wykonywać akcji.";
        }
        else {
            p.textContent = "Nie ma tu nic do zrobienia.";
        }

        p.className = "quiet";
        actionElement.append(p);
    }
    else {
        for (let i = 0; i < actions.length; i++) {
            const action = actions[i];

            const button = document.createElement("button");
            button.textContent = action.label;
            button.type = "button";
            button.className = "button";

            if (action.id === "escape") {
                button.className = "button button-primary";
            }

            button.addEventListener("click", function() {
                const result = performAction(action.id);
                addLog(result);
                render();
            });

            actionElement.append(button);
        }
    }
}

function renderResult() {
    if (game.ended) {
        if (game.won) {
            gameResult.textContent = "Udało Ci się uciec!";
        }
        else {
            gameResult.textContent = "Koniec gry — zabrakło energii.";
        }

        gameResult.classList.add("is-visible");
    }
    else {
        gameResult.textContent = "";
        gameResult.classList.remove("is-visible");
    }

    if (game.ended && game.won) {
        gameResult.classList.add("is-victory");
    }
    else {
        gameResult.classList.remove("is-victory");
    }
}

function render() {
    roomTitle.textContent = roomNames[game.roomId];
    roomDescription.textContent = getRoomDescription();

    energyElement.textContent = game.energy + "/20";
    energyBar.style.width = (game.energy / 20) * 100 + "%";

    if (game.energy <= 5) {
        energyBar.classList.add("is-low");
    }
    else {
        energyBar.classList.remove("is-low");
    }

    energyTrack.setAttribute("aria-valuenow", String(game.energy));

    directionButtons.forEach((button: HTMLButtonElement) => {
        const direction = button.dataset.direction as Direction;
        const destination = game.exits[game.roomId][direction];

        if (game.ended || !destination) {
            button.disabled = true;
        }
        else if (destination === 4 && !game.officeOpen) {
            button.disabled = true;
        }
        else {
            button.disabled = false;
        }
    });

    renderMap();
    renderInventory();
    renderActions();
    renderResult();
}

function handleMove(direction: Direction) {
    const result = move(direction);
    addLog(result);
    render();
}

// Poruszanie się po pokojach

directionButtons.forEach((button: HTMLButtonElement) => {
    button.addEventListener("click", function() {
        const direction = button.dataset.direction;

        if (
            direction === "gora" ||
            direction === "dol" ||
            direction === "lewo" ||
            direction === "prawo"
        ) {
            handleMove(direction);
        }
    });
});

// Nowa gra

getElement("#new-game").addEventListener("click", function() {
    logElement.innerHTML = "";

    const result = startGame();
    addLog(result);

    saveText.value = "";

    render();
});

// Zapisywanie gry

getElement("#export-save").addEventListener("click", function() {
    saveText.value = exportSave();

    saveText.focus();
    saveText.select();

    addLog("Zapis gotowy. Skopiuj tekst i zachowaj go na później.");
});

// Wczytywanie gry

getElement("#import-save").addEventListener("click", function() {
    const result = importSave(saveText.value);

    addLog(result);
    render();
});

// Uruchomienie gry

const result = startGame();
addLog(result);

render();
