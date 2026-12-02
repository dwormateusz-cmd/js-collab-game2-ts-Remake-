
export type RoomId = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export type Direction = "gora" | "dol" | "lewo" | "prawo";
export type RoomCell = RoomId | 0;

export type GameAction =
    | "take-key"
    | "take-bucket"
    | "take-fuse"
    | "take-tank-key"
    | "take-card"
    | "unlock-office"
    | "start-generator"
    | "fill-bucket"
    | "eat"
    | "escape";

interface Items {
    key: boolean;
    bucket: {
        has: boolean;
        filled: boolean;
    };
    keycard: boolean;
    fuse: boolean;
    tankKey: boolean;
}

interface GameState {
    roomId: RoomId;
    energy: number;
    power: boolean;
    ended: boolean;
    won: boolean;
    officeOpen: boolean;
    tank: boolean;
    tankKeyAvailable: boolean;
    items: Items;
    map: RoomCell[][];
    exits: Record<RoomId, Partial<Record<Direction, RoomId>>>;
    visitedRooms: RoomId[];
}

interface SavedGame {
    RoomID: RoomId;
    Items: {
        Key: boolean;
        Bucket: {
            Has: boolean;
            Filled: boolean;
        };
        Keycard: boolean;
        Fuse: boolean;
        TKey: boolean;
    };
    Power: boolean;
    Energy: number;
    Ended: boolean;
    Won: boolean;
    OfficeOpen: boolean;
    Tank: boolean;
    TankKeyAvailable: boolean;
    Mapa: RoomCell[][];
    Przejscia: Record<RoomId, Partial<Record<Direction, RoomId>>>;
    OdkrytePokoje?: RoomId[];
}

export interface ActionOption {
    id: GameAction;
    label: string;
}

export const roomNames: Record<RoomId, string> = {
    1: "Start",
    2: "Generatory",
    3: "Kantorek",
    4: "Biuro",
    5: "Łazienka",
    6: "Stołówka",
    7: "Pusty pokój",
};

// Kierunki, w których można przejść
const directions: { name: Direction; row: number; column: number }[] = [
    { name: "gora", row: -1, column: 0 },
    { name: "dol", row: 1, column: 0 },
    { name: "lewo", row: 0, column: -1 },
    { name: "prawo", row: 0, column: 1 },
];

// Mieszanie elementów tablicy
function shuffle<T>(list: T[]): void {
    for (let i = 0; i < list.length; i++) {
        let randomNumber = Math.floor(Math.random() * list.length);

        let temp = list[i];
        list[i] = list[randomNumber];
        list[randomNumber] = temp;
    }
}

// Początkowe ustawienia gry
export const game: GameState = {
    roomId: 1,
    energy: 20,
    power: false,
    ended: false,
    won: false,
    officeOpen: false,
    tank: false,
    tankKeyAvailable: false,

    items: {
        key: false,
        bucket: {
            has: false,
            filled: false
        },
        keycard: false,
        fuse: false,
        tankKey: false
    },

    map: [],

    exits: {
        1: {},
        2: {},
        3: {},
        4: {},
        5: {},
        6: {},
        7: {}
    },

    visitedRooms: [1]
};

// Tworzenie losowej mapy
function createMap(): void {

    while (true) {

        let rooms: RoomId[] = [1, 2, 3, 4, 5, 6, 7];

        let cells = [
            [0, 0], [0, 1], [0, 2],
            [1, 0], [1, 1], [1, 2],
            [2, 0], [2, 1], [2, 2]
        ];

        shuffle(rooms);
        shuffle(cells);

        let map: RoomCell[][] = [
            [0, 0, 0],
            [0, 0, 0],
            [0, 0, 0]
        ];

        // Umieszczanie pokoi na mapie
        for (let i = 0; i < rooms.length; i++) {
            let row = cells[i][0];
            let column = cells[i][1];

            map[row][column] = rooms[i];
        }

        // Biuro nie może znajdować się na środku
        if (map[1][1] === 4) {
            continue;
        }

        let edges: [RoomId, RoomId][] = [];

        // Sprawdzanie sąsiadujących pokoi
        for (let row = 0; row < 3; row++) {

            for (let column = 0; column < 3; column++) {

                let room = map[row][column];

                if (room === 0) {
                    continue;
                }

                // Sprawdzanie pokoju po prawej stronie
                if (column < 2) {
                    let nextRoom = map[row][column + 1];

                    if (nextRoom !== 0) {
                        edges.push([room, nextRoom as RoomId]);
                    }
                }

                // Sprawdzanie pokoju na dole
                if (row < 2) {
                    let nextRoom = map[row + 1][column];

                    if (nextRoom !== 0) {
                        edges.push([room, nextRoom as RoomId]);
                    }
                }
            }
        }

        let visited = new Set<RoomId>();
        visited.add(1);

        let connections: [RoomId, RoomId][] = [];

        // Łączenie pokoi ze sobą
        while (visited.size < 6) {

            let choices: [RoomId, RoomId][] = [];

            for (let i = 0; i < edges.length; i++) {

                let roomA = edges[i][0];
                let roomB = edges[i][1];

                if (
                    visited.has(roomA) !== visited.has(roomB) &&
                    roomA !== 4 &&
                    roomB !== 4
                ) {
                    choices.push(edges[i]);
                }
            }

            if (choices.length === 0) {
                break;
            }

            let randomIndex = Math.floor(Math.random() * choices.length);
            let selectedEdge = choices[randomIndex];

            connections.push(selectedEdge);

            visited.add(selectedEdge[0]);
            visited.add(selectedEdge[1]);

            let edgeIndex = edges.indexOf(selectedEdge);

            if (edgeIndex !== -1) {
                edges.splice(edgeIndex, 1);
            }
        }

        if (visited.size !== 6) {
            continue;
        }

        // Dodawanie połączenia do biura
        let officeEdge: [RoomId, RoomId] | undefined;

        for (let i = 0; i < edges.length; i++) {

            if (edges[i][0] === 4 || edges[i][1] === 4) {
                officeEdge = edges[i];
                break;
            }
        }

        if (officeEdge === undefined) {
            continue;
        }

        connections.push(officeEdge);

        let officeIndex = edges.indexOf(officeEdge);
        edges.splice(officeIndex, 1);

        // Dodawanie kilku dodatkowych przejść
        for (let i = 0; i < edges.length; i++) {

            if (Math.random() < 0.3) {
                connections.push(edges[i]);
            }
        }

        let exits = {
            1: {},
            2: {},
            3: {},
            4: {},
            5: {},
            6: {},
            7: {}
        } as Record<RoomId, Partial<Record<Direction, RoomId>>>;

        // Ustawianie kierunków przejść
        for (let i = 0; i < connections.length; i++) {

            let roomA = connections[i][0];
            let roomB = connections[i][1];

            let indexA = rooms.indexOf(roomA);
            let indexB = rooms.indexOf(roomB);

            let cellA = cells[indexA];
            let cellB = cells[indexB];

            let direction: Direction | undefined;

            for (let j = 0; j < directions.length; j++) {

                let newRow = cellA[0] + directions[j].row;
                let newColumn = cellA[1] + directions[j].column;

                if (
                    newRow === cellB[0] &&
                    newColumn === cellB[1]
                ) {
                    direction = directions[j].name;
                    break;
                }
            }

            if (direction === undefined) {
                continue;
            }

            exits[roomA][direction] = roomB;

            // Dodawanie przejścia w drugą stronę
            if (direction === "gora") {
                exits[roomB]["dol"] = roomA;
            }

            if (direction === "dol") {
                exits[roomB]["gora"] = roomA;
            }

            if (direction === "lewo") {
                exits[roomB]["prawo"] = roomA;
            }

            if (direction === "prawo") {
                exits[roomB]["lewo"] = roomA;
            }
        }

        game.map = map;
        game.exits = exits;

        return;
    }
}

// Rozpoczynanie nowej gry
export function startGame(): string {

    game.roomId = 1;
    game.energy = 20;
    game.power = false;
    game.ended = false;
    game.won = false;
    game.officeOpen = false;

    if (Math.random() < 0.05) {
        game.tank = true;
    } else {
        game.tank = false;
    }

    if (Math.random() < 0.1) {
        game.tankKeyAvailable = true;
    } else {
        game.tankKeyAvailable = false;
    }

    game.items = {
        key: false,
        bucket: {
            has: false,
            filled: false
        },
        keycard: false,
        fuse: false,
        tankKey: false
    };

    game.visitedRooms = [1];

    createMap();

    return "Nowa gra rozpoczęta. Rozejrzyj się i zaplanuj drogę ucieczki.";
}

// Opis aktualnego pokoju
export function getRoomDescription(): string {

    if (game.roomId === 1) {
        return "Znajdź kartę dostępu i przywróć zasilanie, aby uciec.";
    }

    if (game.roomId === 2) {

        if (game.power === true) {
            return "Generator działa. Budynek znów ma zasilanie.";
        } else {
            return "Zabierz bezpiecznik z kantorka i napełnij wiadro wodą, żeby ugasić generator.";
        }
    }

    if (game.roomId === 3) {
        return "W kantorku znajdziesz klucz, wiadro i bezpiecznik.";
    }

    if (game.roomId === 4) {
        return "Biuro jest otwarte. Rozejrzyj się za kartą dostępu.";
    }

    if (game.roomId === 5) {
        return "Jest tu kran z wodą. Możesz napełnić puste wiadro.";
    }

    if (game.roomId === 6) {
        return "W stołówce zostało coś do jedzenia. Może dodać energii.";
    }

    if (game.roomId === 7) {

        if (game.tank === true) {
            return "W pokoju stoi czołg. Kluczyki mogą przydać się do ucieczki.";
        } else {
            return "Pusty, cichy pokój.";
        }
    }

    return "";
}

// Przechodzenie między pokojami
export function move(direction: Direction): string {

    if (game.ended === true) {
        return "Gra jest zakończona. Rozpocznij nową grę.";
    }

    let nextRoom = game.exits[game.roomId][direction];

    if (nextRoom === undefined) {
        return "W tym kierunku nie ma przejścia.";
    }

    if (nextRoom === 4 && game.officeOpen === false) {
        return "Biuro jest zamknięte. Najpierw otwórz drzwi kluczem.";
    }

    game.roomId = nextRoom;

    // Zapisywanie odwiedzonych pokoi
    if (game.visitedRooms.includes(nextRoom) === false) {
        game.visitedRooms.push(nextRoom);
    }

    useEnergy();

    return "Przechodzisz do pokoju: " + roomNames[nextRoom] + ".";
}

// Sprawdzanie dostępnych akcji
export function getAvailableActions(): ActionOption[] {

    if (game.ended === true) {
        return [];
    }

    let actions: ActionOption[] = [];
    let items = game.items;

    if (game.roomId === 3) {

        if (items.key === false) {
            actions.push({
                id: "take-key",
                label: "Podnieś klucz"
            });
        }

        if (items.bucket.has === false) {
            actions.push({
                id: "take-bucket",
                label: "Weź wiadro"
            });
        }

        if (items.fuse === false && game.power === false) {
            actions.push({
                id: "take-fuse",
                label: "Podnieś bezpiecznik"
            });
        }

        if (game.tankKeyAvailable === true && items.tankKey === false) {
            actions.push({
                id: "take-tank-key",
                label: "Weź kluczyki do czołgu"
            });
        }
    }

    if (game.roomId === 4 && items.keycard === false) {
        actions.push({
            id: "take-card",
            label: "Podnieś kartę dostępu"
        });
    }

    if (
        game.officeOpen === false &&
        items.key === true &&
        Object.values(game.exits[game.roomId]).includes(4)
    ) {
        actions.push({
            id: "unlock-office",
            label: "Otwórz biuro"
        });
    }

    if (game.roomId === 2 && game.power === false) {
        actions.push({
            id: "start-generator",
            label: "Uruchom generator"
        });
    }

    if (
        game.roomId === 5 &&
        items.bucket.has === true &&
        items.bucket.filled === false
    ) {
        actions.push({
            id: "fill-bucket",
            label: "Napełnij wiadro"
        });
    }

    if (game.roomId === 6) {
        actions.push({
            id: "eat",
            label: "Zjedz coś"
        });
    }

    if (
        (game.roomId === 1 && items.keycard === true && game.power === true) ||
        (game.roomId === 7 && game.tank === true && items.tankKey === true)
    ) {
        actions.push({
            id: "escape",
            label: "Ucieknij"
        });
    }

    return actions;
}

// Wykonywanie wybranej akcji
export function performAction(action: GameAction): string {

    if (game.ended === true) {
        return "Gra jest zakończona. Rozpocznij nową grę.";
    }

    let message = "";

    // Podnoszenie klucza
    if (action === "take-key") {

        game.items.key = true;
        message = "Podnosisz klucz do biura.";
    }

    // Podnoszenie wiadra
    else if (action === "take-bucket") {

        game.items.bucket.has = true;
        message = "Bierzesz wiadro.";
    }

    // Podnoszenie bezpiecznika
    else if (action === "take-fuse") {

        game.items.fuse = true;
        message = "Podnosisz bezpiecznik.";
    }

    // Podnoszenie kluczyków do czołgu
    else if (action === "take-tank-key") {

        game.items.tankKey = true;
        message = "Bierzesz kluczyki do czołgu.";
    }

    // Podnoszenie karty dostępu
    else if (action === "take-card") {

        game.items.keycard = true;
        message = "Podnosisz kartę dostępu.";
    }

    // Otwieranie biura
    else if (action === "unlock-office") {

        if (game.items.key === false) {
            return "Potrzebujesz klucza z kantorka.";
        }

        game.officeOpen = true;
        message = "Otwierasz drzwi biura.";
    }

    // Uruchamianie generatora
    else if (action === "start-generator") {

        if (game.roomId !== 2) {
            return "Generator znajduje się w innym pomieszczeniu.";
        }

        if (game.items.fuse === false) {
            return "Do uruchomienia generatora potrzebujesz bezpiecznika.";
        }

        if (game.items.bucket.filled === false) {
            return "Najpierw napełnij wiadro wodą, aby ugasić generator.";
        }

        game.items.fuse = false;
        game.items.bucket.filled = false;
        game.power = true;

        message = "Gaszisz generator wodą i instalujesz bezpiecznik. W budynku zapalają się światła.";
    }

    // Napełnianie wiadra wodą
    else if (action === "fill-bucket") {

        if (game.items.bucket.has === false || game.items.bucket.filled === true) {
            return "Potrzebujesz pustego wiadra.";
        }

        game.items.bucket.filled = true;
        message = "Napełniasz wiadro wodą.";
    }

    // Jedzenie w stołówce
    else if (action === "eat") {

        let meal = Math.floor(Math.random() * 3);
        let energyChange = 0;
        let mealName = "";

        if (meal === 0) {

            mealName = "napój energetyczny";
            energyChange = Math.floor(Math.random() * 5);

        } else if (meal === 1) {

            mealName = "ser pleśniowy";
            energyChange = Math.floor(Math.random() * 3);

        } else {

            mealName = "starą kajzerkę";
            energyChange = Math.floor(Math.random() * 2);
        }

        game.energy = game.energy + energyChange;

        if (game.energy > 20) {
            game.energy = 20;
        }

        message = "Jesz " + mealName + ". Zmiana energii: ";

        if (energyChange > 0) {
            message = message + "+";
        }

        message = message + energyChange + ".";
    }

    // Ucieczka z budynku
    else if (action === "escape") {

        game.ended = true;
        game.won = true;

        if (game.roomId === 7) {
            message = "Odpalasz czołg i przebijasz się przez ścianę. Udało Ci się uciec!";
        } else {
            message = "Drzwi otwierają się. Udało Ci się uciec!";
        }
    }

    // Zmniejszanie energii po wykonaniu akcji
    if (action !== "eat") {
        useEnergy();
    }

    return message;
}


// Zmniejszanie energii gracza
function useEnergy(): void {

    game.energy = game.energy - 1;

    if (game.energy < 0) {
        game.energy = 0;
    }

    if (game.energy > 20) {
        game.energy = 20;
    }

    // Jeśli energia spadnie do zera, gra się kończy
    if (game.energy === 0 && game.ended === false) {

        game.ended = true;
        game.won = false;
    }
}


// Sprawdzanie przedmiotów w ekwipunku
export function getInventory(): string[] {

    let items: string[] = [];

    if (game.items.key === true) {
        items.push("Klucz do biura");
    }

    if (game.items.keycard === true) {
        items.push("Karta dostępu");
    }

    if (game.items.fuse === true) {
        items.push("Bezpiecznik");
    }

    if (game.items.bucket.has === true) {

        if (game.items.bucket.filled === true) {
            items.push("Wiadro z wodą");
        } else {
            items.push("Puste wiadro");
        }
    }

    if (game.items.tankKey === true) {
        items.push("Kluczyki do czołgu");
    }

    return items;
}


// Zapisywanie gry
export function exportSave(): string {

    let save = {

        RoomID: game.roomId,

        Items: {
            Key: game.items.key,

            Bucket: {
                Has: game.items.bucket.has,
                Filled: game.items.bucket.filled
            },

            Keycard: game.items.keycard,
            Fuse: game.items.fuse,
            TKey: game.items.tankKey
        },

        Power: game.power,
        Energy: game.energy,
        Ended: game.ended,
        Won: game.won,
        OfficeOpen: game.officeOpen,
        Tank: game.tank,
        TankKeyAvailable: game.tankKeyAvailable,

        Mapa: game.map,
        Przejscia: game.exits,
        OdkrytePokoje: game.visitedRooms
    };

    let saveText = JSON.stringify(
        {
            wersja: 2,
            stan: save
        },
        null,
        2
    );

    return saveText;
}


// Wczytywanie zapisu gry
export function importSave(text: string): string {

    let data: unknown;

    // Sprawdzanie, czy zapis jest poprawnym JSON-em
    try {

        data = JSON.parse(text);

    } catch (error) {

        return "Zapis ma nieprawidłowy format.";
    }

    if (typeof data !== "object" || data === null) {
        return "Nie udało się odczytać tego zapisu.";
    }

    let savePackage = data as {
        wersja?: unknown;
        stan?: unknown;
    };

    // Sprawdzanie wersji zapisu
    if (savePackage.wersja !== 2) {
        return "Zapis zawiera nieprawidłowe dane.";
    }

    // Sprawdzanie poprawności danych
    if (isSavedGame(savePackage.stan) === false) {
        return "Zapis zawiera nieprawidłowe dane.";
    }

    let saved = savePackage.stan;

    // Wczytywanie podstawowych informacji
    game.roomId = saved.RoomID;
    game.energy = saved.Energy;
    game.power = saved.Power;
    game.ended = saved.Ended;
    game.won = saved.Won;
    game.officeOpen = saved.OfficeOpen;
    game.tank = saved.Tank;
    game.tankKeyAvailable = saved.TankKeyAvailable;

    // Wczytywanie przedmiotów
    game.items.key = saved.Items.Key;

    game.items.bucket.has = saved.Items.Bucket.Has;
    game.items.bucket.filled = saved.Items.Bucket.Filled;

    game.items.keycard = saved.Items.Keycard;
    game.items.fuse = saved.Items.Fuse;
    game.items.tankKey = saved.Items.TKey;

    // Wczytywanie mapy i przejść
    game.map = saved.Mapa;
    game.exits = saved.Przejscia;

    // Wczytywanie odwiedzonych pokoi
    if (saved.OdkrytePokoje !== undefined) {

        game.visitedRooms = saved.OdkrytePokoje;

    } else {

        game.visitedRooms = [saved.RoomID];
    }

    // Dodawanie aktualnego pokoju do listy odwiedzonych
    if (game.visitedRooms.includes(saved.RoomID) === false) {
        game.visitedRooms.push(saved.RoomID);
    }

    return "Zapis został wczytany.";
}


// Sprawdzanie, czy zapis zawiera poprawne dane
function isSavedGame(value: unknown): value is SavedGame {

    if (typeof value !== "object" || value === null) {
        return false;
    }

    let saved = value as Partial<SavedGame>;

    // Sprawdzanie numeru pokoju
    if (
        !Number.isInteger(saved.RoomID) ||
        saved.RoomID! < 1 ||
        saved.RoomID! > 7
    ) {
        return false;
    }

    // Sprawdzanie energii
    if (
        !Number.isInteger(saved.Energy) ||
        saved.Energy! < 0 ||
        saved.Energy! > 20
    ) {
        return false;
    }

    // Sprawdzanie wartości typu true lub false
    if (
        typeof saved.Power !== "boolean" ||
        typeof saved.Ended !== "boolean" ||
        typeof saved.Won !== "boolean" ||
        typeof saved.OfficeOpen !== "boolean" ||
        typeof saved.Tank !== "boolean" ||
        typeof saved.TankKeyAvailable !== "boolean"
    ) {
        return false;
    }

    // Sprawdzanie mapy
    if (
        !Array.isArray(saved.Mapa) ||
        saved.Mapa.length !== 3
    ) {
        return false;
    }

    for (let i = 0; i < saved.Mapa.length; i++) {

        if (
            !Array.isArray(saved.Mapa[i]) ||
            saved.Mapa[i].length !== 3
        ) {
            return false;
        }
    }

    // Sprawdzanie przejść
    if (
        typeof saved.Przejscia !== "object" ||
        saved.Przejscia === null
    ) {
        return false;
    }

    // Sprawdzanie odwiedzonych pokoi
    if (saved.OdkrytePokoje !== undefined) {

        if (Array.isArray(saved.OdkrytePokoje) === false) {
            return false;
        }

        for (let i = 0; i < saved.OdkrytePokoje.length; i++) {

            let room = saved.OdkrytePokoje[i];

            if (
                !Number.isInteger(room) ||
                room < 1 ||
                room > 7
            ) {
                return false;
            }
        }
    }

    // Sprawdzanie ekwipunku
    if (
        typeof saved.Items !== "object" ||
        saved.Items === null
    ) {
        return false;
    }

    let items = saved.Items as Partial<SavedGame["Items"]>;

    if (
        typeof items.Key !== "boolean" ||
        typeof items.Keycard !== "boolean" ||
        typeof items.Fuse !== "boolean" ||
        typeof items.TKey !== "boolean"
    ) {
        return false;
    }

    // Sprawdzanie wiadra
    if (
        typeof items.Bucket !== "object" ||
        items.Bucket === null
    ) {
        return false;
    }

    if (
        typeof items.Bucket.Has !== "boolean" ||
        typeof items.Bucket.Filled !== "boolean"
    ) {
        return false;
    }

    return true;
}


// Uruchomienie gry na początku
startGame();
