// Obstacle Course 3D 4.0 - COM CRONÔMETRO

let scene, camera, renderer, playerCar;
let obstaclePool = [], trackPool = [], powerUpPool = [];
let shieldParticles = null;

let selectedKM = 50;
let highScore = localStorage.getItem("highScore") || 0;

let gameStarted = false;
let gameOver = false;
let lap = 0;
let hasShield = false;
let shieldTime = 0;

let carLane = 1;
let lanes = [-4, 0, 4];

let gameTime = 0;
let gameTimer = 0; // NOVO: Cronômetro total
let timerEl;       // NOVO: Elemento HTML
let lastObstacleTime = 0;
let lastPowerUpTime = 0;

let gameStartTime = 0;
let currentPeriod = 'day';

let currentCarColor = 0xff0040;
let skinMenu = null;

let rainbowMode = false;
let rainbowHue = 0;

let scoreEl = document.getElementById('lap');
let speedEl = document.getElementById('speedVal');
let highScoreEl;

let startScreen = document.getElementById('startScreen');
let gameOverScreen = document.getElementById('gameOverScreen');
let finalScoreEl = document.getElementById('finalScore');

let leftBtn = document.getElementById('leftBtn');
let rightBtn = document.getElementById('rightBtn');

let nickInput = document.getElementById('nickInput');
let playerNickEl = document.getElementById('playerNick');

/* =====================
   SISTEMA DE NICK E RECORDE
===================== */

let savedNick = localStorage.getItem("playerNick");
if (savedNick) {
    nickInput.value = savedNick;
    playerNickEl.textContent = savedNick;
}

function updateHighScoreDisplay() {
    highScoreEl = document.getElementById('highScore');
    if (highScoreEl) highScoreEl.textContent = highScore;
}

/* =====================
   VELOCIDADE (1 A 450)
===================== */

speedEl.textContent = selectedKM;

speedEl.addEventListener("click", () => {
        let value = prompt("Escolha a velocidade (1 a 450 KM):", selectedKM);
    if (value !== null) {
        value = parseInt(value);
        if (!isNaN(value)) {
            value = Math.max(1, Math.min(450, value));
            selectedKM = value;
            speedEl.textContent = selectedKM;
        }
    }
});

/* =====================
   SISTEMA DIA/TARDE/NOITE
===================== */

function updateSkyColor() {
    const timeElapsed = gameTime - gameStartTime;
    
    if (gameStarted && timeElapsed > 0) {
        const dayNightCycle = 15 * 60;
        const dayNightPos = (timeElapsed % dayNightCycle) / dayNightCycle;
        
        if (dayNightPos < 1/3) {
            currentPeriod = 'day';
        } else if (dayNightPos < 2/3) {
            currentPeriod = 'afternoon';
        } else {
            currentPeriod = 'night';
        }
        
        let skyProgress = 0;
        if (dayNightPos < 1/3) {
            skyProgress = (dayNightPos / (1/3));
        } else if (dayNightPos < 2/3) {
            skyProgress = ((dayNightPos - 1/3) / (1/3));
        } else {
            skyProgress = ((dayNightPos - 2/3) / (1/3));
        }
        
        let skyColor;
        if (currentPeriod === 'day') {
            skyColor = new THREE.Color(0x87CEEB);
        } else if (currentPeriod === 'afternoon') {
            skyColor = new THREE.Color(0xFF8C00);
        } else if (currentPeriod === 'night') {
            skyColor = new THREE.Color(0x191970);
        }
        
        if (skyProgress > 0.8) {
            const transitionProgress = (skyProgress - 0.8) / 0.2;
            if (currentPeriod === 'day') {
                skyColor.lerp(new THREE.Color(0xFF8C00), transitionProgress);
            } else if (currentPeriod === 'afternoon') {
                skyColor.lerp(new THREE.Color(0x191970), transitionProgress);
            } else if (currentPeriod === 'night') {
                skyColor.lerp(new THREE.Color(0x87CEEB), transitionProgress);
            }
        }
        
        scene.background = skyColor;
        scene.fog.color.copy(skyColor);
    }
}

/* =====================
   CRONÔMETRO
===================== */

function updateTimerDisplay() {
    const days = Math.floor(gameTimer / 86400);
    const hours = Math.floor((gameTimer % 86400) / 3600);
    const minutes = Math.floor((gameTimer % 3600) / 60);
    const seconds = Math.floor(gameTimer % 60);
    timerEl.textContent = `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

/* =====================
   START
===================== */

document.getElementById('startBtn').addEventListener('click', () => {
    let nick = nickInput.value.trim();
    if (nick === "") nick = "Player";

    localStorage.setItem("playerNick", nick);
    playerNickEl.textContent = nick;

    startScreen.style.display = 'none';
    leftBtn.style.display = 'flex';
    rightBtn.style.display = 'flex'
    
    lap = 0;
    gameTime = 0;
    gameTimer = 0; // RESET CRONÔMETRO
    lastObstacleTime = 0;
    lastPowerUpTime = 0;
    hasShield = false;
    shieldTime = 0;
    playerCar.position.z = 0;
    gameStartTime = gameTime;

    for (let i = 0; i < trackPool.length; i++) {
        trackPool[i].position.z = (i - 5) * -50;
    }

    obstaclePool.forEach(obj => obj.visible = false);
    powerUpPool.forEach(pup => pup.visible = false);

    if (shieldParticles) {
        shieldParticles.visible = false;
    }

    gameStarted = true;
    gameOver = false;
    updateHighScoreDisplay();
});

/* RESTART */
document.getElementById('restartBtn').addEventListener('click', () => {
    gameTimer = 0; // RESET CRONÔMETRO
    location.reload();
});

/* CONTROLES */
leftBtn.addEventListener('touchstart', e => { e.preventDefault(); moveLeft(); });
rightBtn.addEventListener('touchstart', e => { e.preventDefault(); moveRight(); });
leftBtn.addEventListener('click', moveLeft);
rightBtn.addEventListener('click', moveRight);

function moveLeft() { if (gameStarted && !gameOver) carLane = Math.max(0, carLane - 1); }
function moveRight() { if (gameStarted && !gameOver) carLane = Math.min(2, carLane + 1); }

/* =====================
   INIT 3D
===================== */

function init() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87CEEB);
    scene.fog = new THREE.Fog(0x87CEEB, 80, 300);

    camera = new THREE.PerspectiveCamera(115, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 8, 6);

    renderer = new THREE.WebGLRenderer({ antialias: false });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setClearColor(0x87CEEB);
    document.body.appendChild(renderer.domElement);

    const ambient = new THREE.AmbientLight(0x404040, 0.4);
    scene.add(ambient);

    const neon = new THREE.DirectionalLight(0x00ff41, 1);
    neon.position.set(0, 50, 0);
    scene.add(neon);

    // CRONÔMETRO HTML
    timerEl = document.createElement('div');
    timerEl.id = 'gameTimer';
    timerEl.style.cssText = `
    position: absolute; top: 120px; left: 15px; 
    color: black; font-size: 14px; font-weight: normal;
    background: transparent; padding: 6px 10px;
    border-radius: 4px; z-index: 50; font-family: Arial;
`;
    timerEl.textContent = '0d 0h 0m 0s';
    document.body.appendChild(timerEl);

    for (let i = 0; i < 100; i++) {
        const track = createTrackSegment();
        track.position.z = (i - 5) * -50;
        trackPool.push(track);
        scene.add(track);
    }

    playerCar = createRaceCar(currentCarColor);
    playerCar.position.set(0, 0.5, 0);
    scene.add(playerCar);

    shieldParticles = createShieldParticles();
    scene.add(shieldParticles);

    createSkinButton();

    for (let i = 0; i < 10; i++) {
        const box = createWoodenBox();
        box.visible = false;
        box.userData = { type: 'box' };
        obstaclePool.push(box);
        scene.add(box);
    }
    for (let i = 0; i < 10; i++) {
        const cone = createTrafficCone();
        cone.visible = false;
        cone.userData = { type: 'cone' };
        obstaclePool.push(cone);
        scene.add(cone);
    }

    for (let i = 0; i < 5; i++) {
        const shield = createShieldPowerUp();
        shield.visible = false;
        powerUpPool.push(shield);
        scene.add(shield);
    }

    updateHighScoreDisplay();
    window.addEventListener('resize', onResize);
    gameLoop();
}

/* =====================
   LOOP PRINCIPAL
===================== */

function gameLoop() {
    requestAnimationFrame(gameLoop);

    if (!gameStarted || gameOver) {
        renderer.render(scene, camera);
        return;
    }

    if (gameStarted && !gameOver) {
        updateSkyColor();
    }

    gameTime += 2/60;
    gameTimer += 1/60; // ATUALIZA CRONÔMETRO
    updateTimerDisplay();

    if (hasShield && shieldParticles) {
        shieldParticles.visible = true;
        shieldParticles.rotation.y += 0.08;
        shieldParticles.position.copy(playerCar.position);
        shieldParticles.position.y += 0.5;
    } else if (shieldParticles) {
        shieldParticles.visible = false;
    }

    if (rainbowMode) {
        rainbowHue += 0.01;
        if (rainbowHue > 1) rainbowHue = 0;
        const rainbowColor = new THREE.Color();
        rainbowColor.setHSL(rainbowHue, 1, 0.5);
        playerCar.userData.body.material.color.copy(rainbowColor);
    } else if (!hasShield) {
        playerCar.userData.body.material.color.setHex(currentCarColor);
    }

    let currentSpeed = selectedKM / 400;
    playerCar.position.x = THREE.MathUtils.lerp(playerCar.position.x, lanes[carLane], 0.15);
    playerCar.position.z -= currentSpeed;

    if (hasShield) {
        shieldTime += 1/60;
        if (shieldTime > 8) hasShield = false;
    }

    const carZ = playerCar.position.z;
    trackPool.forEach(segment => {
        segment.position.z += currentSpeed;
        if (segment.position.z > carZ + 200) {
            segment.position.z = carZ - 300;
        }
    });

    lap = Math.max(lap, Math.floor(Math.abs(playerCar.position.z) / 50));
    if (lap > highScore) {
        highScore = lap;
        localStorage.setItem("highScore", highScore);
        updateHighScoreDisplay();
    }

    if (gameTime > 3 && (gameTime - lastObstacleTime > 2.5)) {
        spawnObstacle();
        lastObstacleTime = gameTime;
    }

    if (gameTime - lastPowerUpTime > 60) {
        spawnPowerUp();
        lastPowerUpTime = gameTime;
    }

    obstaclePool.forEach(obstacle => {
        if (obstacle.visible) {
            obstacle.position.z += currentSpeed * 1.5;
            obstacle.rotation.y += 0.05;
            
            if (obstacle.position.z > playerCar.position.z + 10) {
                obstacle.visible = false;
            }
            
            const dx = playerCar.position.x - obstacle.position.x;
            const dz = Math.abs(playerCar.position.z - obstacle.position.z);
            if (Math.abs(dx) < 2 && dz < 3) {
                obstacle.visible = false;
                if (hasShield) {
                    hasShield = false;
                } else {
                    gameOver = true;
                    gameOverScreen.style.display = 'flex';
                    finalScoreEl.textContent = lap;
                }
            }
        }
    });

    powerUpPool.forEach(powerUp => {
        if (powerUp.visible) {
            powerUp.position.z += currentSpeed * 1.2;
            powerUp.rotation.y += 0.1;
            if (powerUp.children[0]) powerUp.children[0].rotation.z += 0.15;
            
            if (powerUp.position.z > playerCar.position.z + 10) {
                powerUp.visible = false;
            }
            
            const dx = playerCar.position.x - powerUp.position.x;
            const dz = Math.abs(playerCar.position.z - powerUp.position.z);
            if (Math.abs(dx) < 2 && dz < 3) {
                hasShield = true;
                shieldTime = 0;
                powerUp.visible = false;
            }
        }
    });

    scoreEl.textContent = lap;

    camera.position.x += (playerCar.position.x * 0.3 - camera.position.x) * 0.1;
    camera.position.y = 7;
    camera.position.z = playerCar.position.z + 10;
    camera.lookAt(playerCar.position);

    renderer.render(scene, camera);
}

function spawnObstacle() {
    const available = obstaclePool.filter(obj => !obj.visible);
    if (available.length > 0) {
        const obstacle = available[Math.floor(Math.random() * available.length)];
        obstacle.visible = true;
        obstacle.position.x = lanes[Math.floor(Math.random() * 3)];
        obstacle.position.z = playerCar.position.z - 45;
        obstacle.position.y = obstacle.userData.type === 'cone' ? 0 : 1.25;
        if (obstacle.userData.type === 'cone') obstacle.rotation.y = 0;
    }
}

function spawnPowerUp() {
    const available = powerUpPool.filter(pup => !pup.visible);
    if (available.length > 0) {
        const powerUp = available[Math.floor(Math.random() * available.length)];
        powerUp.visible = true;
        powerUp.position.x = lanes[Math.floor(Math.random() * 3)];
        powerUp.position.z = playerCar.position.z - 60;
        powerUp.position.y = 0;
    }
}

/* =====================
   FUNÇÕES CRIADAS
===================== */

function createShieldParticles() {
    const particleCount = 24;
    const particles = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
        const angle = (i / particleCount) * Math.PI * 2;
        const radius = 4.2;
        positions[i * 3] = Math.cos(angle) * radius;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = Math.sin(angle) * radius;
    }

    particles.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const material = new THREE.PointsMaterial({
        color: 0x00ff00,
        size: 0.3,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending
    });

    const particleSystem = new THREE.Points(particles, material);
    particleSystem.visible = false;
    return particleSystem;
}

function createTrackSegment() {
    const segment = new THREE.Group();
    const roadGeo = new THREE.PlaneGeometry(16, 50);
    const roadMat = new THREE.MeshBasicMaterial({ color: 0x222222 });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.rotation.x = -Math.PI / 2;
    segment.add(road);

    for (let i = -22; i < 25; i += 6) {
        const lineGeo = new THREE.PlaneGeometry(0.5, 3);
        const lineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
        const line = new THREE.Mesh(lineGeo, lineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(0, 0.01, i);
        segment.add(line);
    }
    return segment;
}

function createWoodenBox() {
    const box = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 2.5, 2.5),
        new THREE.MeshBasicMaterial({ color: 0xFFFF00 })
    );
    box.position.y = 1.25;
    return box;
}

function createTrafficCone() {
    const coneGroup = new THREE.Group();
    const coneGeo = new THREE.ConeGeometry(1.2, 3, 8);
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xff4400 });
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.y = 1.5;
    coneGroup.add(cone);
    
    const baseGeo = new THREE.CylinderGeometry(0.8, 1.2, 0.3, 8);
    const baseMat = new THREE.MeshBasicMaterial({ color: 0x000000 });
    const base = new THREE.Mesh(baseGeo, baseMat);
    coneGroup.add(base);
    return coneGroup;
}

function createShieldPowerUp() {
    const shieldGroup = new THREE.Group();
    const shieldGeo = new THREE.TorusGeometry(1.8, 0.3, 8, 32);
    const shieldMat = new THREE.MeshBasicMaterial({ 
        color: 0x00ff00, transparent: true, opacity: 0.8 
    });
    const shield = new THREE.Mesh(shieldGeo, shieldMat);
    shield.position.y = 1.2;
    shield.rotation.x = Math.PI / 2;
    shieldGroup.add(shield);
    
    const centerGeo = new THREE.OctahedronGeometry(0.4);
    const centerMat = new THREE.MeshBasicMaterial({ color: 0x00cc00 });
    const center = new THREE.Mesh(centerGeo, centerMat);
    center.position.y = 1.2;
    shieldGroup.add(center);
    return shieldGroup;
}

function createRaceCar(color) {
    const car = new THREE.Group();
    const bodyGeo = new THREE.BoxGeometry(3, 0.8, 6);
    const bodyMat = new THREE.MeshBasicMaterial({ color: color });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.9;
    car.add(body);

    const topGeo = new THREE.BoxGeometry(2.2, 0.4, 2.5);
    const topMat = new THREE.MeshBasicMaterial({ color: 0x0088ff });
    const top = new THREE.Mesh(topGeo, topMat);
    top.position.set(0, 1.3, -0.5);
    car.add(top);

    car.userData = { body: body, originalColor: color };
    return car;
}

function createSkinButton() {
    const btn = document.createElement("div");
    btn.innerHTML = "🎨";
    btn.style.cssText = `
        position: absolute; top: 15px; right: 15px; width: 45px; height: 45px;
        background: rgba(0,0,0,0.6); color: white; display: flex; align-items: center;
        justify-content: center; border-radius: 8px; cursor: pointer; z-index: 50;
        font-size: 22px;
    `;
    document.body.appendChild(btn);
    btn.addEventListener("click", toggleSkinMenu);
}

function toggleSkinMenu() {
    if (skinMenu) {
        skinMenu.remove();
        skinMenu = null;
        return;
    }

    skinMenu = document.createElement("div");
    skinMenu.style.cssText = `
        position: absolute; top: 70px; right: 15px; background: rgba(0,0,0,0.9);
        padding: 10px; border-radius: 8px; display: flex; flex-direction: column;
        gap: 8px; z-index: 50;
    `;

    const skins = [
        { name: "Vermelho", color: 0xff0040 },
        { name: "Azul", color: 0x0066ff },
        { name: "Laranja", color: 0xff6600 },
        { name: "Verde", color: 0x00ff00 },
        { name: "Preto", color: 0x000000 },
        { name: "Cinza", color: 0x888888 },
        { name: "Rosa", color: 0xff69b4 },
        { name: "Roxo", color: 0x8000ff },
        { name: "Amarelo", color: 0xffff00 },
        { name: "Branco", color: 0xffffff },
        { name: "Rainbow 🌈", color: "rainbow" }
    ];

    skins.forEach(skin => {
        const btn = document.createElement("button");
        btn.textContent = skin.name;
        btn.style
        /* FINAL DA PARTE 3 - COMPLETANDO TUDO */

        btn.textContent = skin.name;
        btn.style.cssText = "padding: 6px; cursor: pointer;";
        btn.onclick = () => {
            currentCarColor = skin.color;
            rainbowMode = skin.color === "rainbow";
            playerCar.userData.body.material.color.setHex(skin.color);
            if (skinMenu) {
                skinMenu.remove();
                skinMenu = null;
            }
        };
        skinMenu.appendChild(btn);
    });

    document.body.appendChild(skinMenu);
}

function onResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

// INICIAR O JOGO
init();
