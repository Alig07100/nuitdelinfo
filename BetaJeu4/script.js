const gameArea = document.querySelector("#game-area");
const character = document.querySelector("#character");
const bridgeBtn = document.querySelector("#bridge-btn");
const bridge = document.querySelector("#bridge");
const unlockCheckbox = document.querySelector("#unlock-cage");
const goalCage = document.querySelector("#goal-cage");
const statusText = document.querySelector("#status");
const resetBtn = document.querySelector("#reset-btn");

const pressedKeys = new Set();

// Physique de Pingu
const physics = {
    x: 60,
    y: 300,
    vx: 0,
    vy: 0,
    speed: 250,
    jumpForce: -430,
    gravity: 1100,
    onGround: false,
    onLadder: false
};

let previousTime = 0;
let hasWon = false;

// Gestion des touches
window.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if (["arrowleft", "arrowright", "arrowup", "arrowdown", "q", "d", "z", "s", " "].includes(key)) {
        event.preventDefault();
        pressedKeys.add(key);
    }
});

window.addEventListener("keyup", (event) => {
    pressedKeys.delete(event.key.toLowerCase());
});

window.addEventListener("blur", () => pressedKeys.clear());

// Activation du pont via le bouton HTML (clic ou saut de Pingu dessous)
function activateBridge() {
    bridge.classList.remove("hidden");
    bridge.setAttribute("data-platform", "");
    bridgeBtn.classList.add("active");
    bridgeBtn.textContent = "<button> Pont actif ! </button>";
    statusText.textContent = "Statut : Pont déployé !";
}

bridgeBtn.addEventListener("click", activateBridge);

// Déverrouillage de la cage via la checkbox HTML
unlockCheckbox.addEventListener("change", () => {
    if (unlockCheckbox.checked) {
        goalCage.classList.add("unlocked");
        statusText.textContent = "Statut : Cage ouverte ! Rejoins le phoque !";
    } else {
        goalCage.classList.remove("unlocked");
    }
});

// Réinitialisation
function resetGame() {
    physics.x = 60;
    physics.y = 300;
    physics.vx = 0;
    physics.vy = 0;
    hasWon = false;

    bridge.classList.add("hidden");
    bridge.removeAttribute("data-platform");
    bridgeBtn.classList.remove("active");
    bridgeBtn.textContent = "<button> Activer le pont </button>";

    unlockCheckbox.checked = false;
    goalCage.classList.remove("unlocked");
    statusText.textContent = "Statut : En route...";
}

resetBtn.addEventListener("click", resetGame);

// Utilitaire de collision AABB
function isColliding(rectA, rectB) {
    return (
        rectA.left < rectB.right &&
        rectA.right > rectB.left &&
        rectA.top < rectB.bottom &&
        rectA.bottom > rectB.top
    );
}

function getRelativeRect(el) {
    return {
        left: el.offsetLeft,
        top: el.offsetTop,
        right: el.offsetLeft + el.offsetWidth,
        bottom: el.offsetTop + el.offsetHeight,
        width: el.offsetWidth,
        height: el.offsetHeight
    };
}

function update(time) {
    const dt = previousTime ? Math.min((time - previousTime) / 1000, 0.05) : 0;
    previousTime = time;

    const moveLeft = pressedKeys.has("arrowleft") || pressedKeys.has("q");
    const moveRight = pressedKeys.has("arrowright") || pressedKeys.has("d");
    const moveUp = pressedKeys.has("arrowup") || pressedKeys.has("z") || pressedKeys.has(" ");
    const moveDown = pressedKeys.has("arrowdown") || pressedKeys.has("s");

    // Direction horizontale
    const dirX = Number(moveRight) - Number(moveLeft);
    physics.vx = dirX * physics.speed;

    if (dirX < 0) character.classList.add("facing-left");
    if (dirX > 0) character.classList.remove("facing-left");

    // Déplacement X
    physics.x += physics.vx * dt;
    const maxX = gameArea.clientWidth - character.offsetWidth;
    physics.x = Math.max(0, Math.min(maxX, physics.x));

    // Vérification échelle (<ul data-ladder>)
    const charBox = {
        left: physics.x,
        top: physics.y,
        right: physics.x + character.offsetWidth,
        bottom: physics.y + character.offsetHeight
    };

    const ladders = document.querySelectorAll("[data-ladder]");
    physics.onLadder = false;
    ladders.forEach((ladder) => {
        if (isColliding(charBox, getRelativeRect(ladder))) {
            physics.onLadder = true;
        }
    });

    // Gravité ou montée d'échelle
    if (physics.onLadder) {
        physics.vy = 0;
        if (moveUp) physics.y -= 180 * dt;
        if (moveDown) physics.y += 180 * dt;
    } else {
        if (moveUp && physics.onGround) {
            physics.vy = physics.jumpForce;
            physics.onGround = false;
        }
        physics.vy += physics.gravity * dt;
        physics.y += physics.vy * dt;
    }

    // Collisions avec les plateformes HTML ([data-platform])
    physics.onGround = false;
    const updatedCharBox = {
        left: physics.x,
        top: physics.y,
        right: physics.x + character.offsetWidth,
        bottom: physics.y + character.offsetHeight
    };

    const platforms = document.querySelectorAll("[data-platform]");
    platforms.forEach((plat) => {
        const platBox = getRelativeRect(plat);

        if (isColliding(updatedCharBox, platBox)) {
            // Atterrissage par le dessus
            if (physics.vy >= 0 && updatedCharBox.bottom - physics.vy * dt <= platBox.top + 12) {
                physics.y = platBox.top - character.offsetHeight;
                physics.vy = 0;
                physics.onGround = true;
            }
            // Pingu tape le bouton par dessous avec sa tête (façon Mario)
            else if (physics.vy < 0 && plat === bridgeBtn) {
                physics.y = platBox.bottom;
                physics.vy = 0;
                activateBridge();
            }
        }
    });

    // Vérification des obstacles (<code data-hazard>)
    const hazards = document.querySelectorAll("[data-hazard]");
    hazards.forEach((hazard) => {
        if (isColliding(updatedCharBox, getRelativeRect(hazard))) {
            statusText.textContent = "Statut : Oups ! Pingu est tombé dans l'erreur HTML !";
            setTimeout(resetGame, 400);
        }
    });

    // Vérification de la victoire (<fieldset id="goal-cage">)
    if (!hasWon && unlockCheckbox.checked && isColliding(updatedCharBox, getRelativeRect(goalCage))) {
        hasWon = true;
        statusText.textContent = "🎉 VICTOIRE ! Pingu a sauvé le bébé phoque !";
    }

    // Application de la position visuelle
    character.style.left = `${physics.x}px`;
    character.style.top = `${physics.y}px`;

    requestAnimationFrame(update);
}

requestAnimationFrame(update);