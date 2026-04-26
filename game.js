class FlappyBirdGame {
    constructor() {
        // UI Elements
        this.gameContainer = document.getElementById('game-container');
        this.startScreen = document.getElementById('start-screen');
        this.gameOverScreen = document.getElementById('game-over-screen');
        this.gameUI = document.getElementById('game-ui');
        this.restartButton = document.getElementById('restart-button');
        
        // Game Elements
        this.bird = document.getElementById('bird');
        this.scoreElement = document.getElementById('score-value');
        this.finalScoreElement = document.getElementById('final-score');

        // Parallax background elements
        this.bgFar = document.getElementById('bg-far');
        this.bgMid = document.getElementById('bg-mid');
        this.bgNear = document.getElementById('bg-near');

        // Game State
        this.resetGameState();
        this.bindEvents();

        // Add touch support for start and game over screens
        this.startScreen.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this.initGame();
        }, { passive: false });

        // Remove touch events from game over screen that automatically restart
        this.gameOverScreen.removeEventListener('touchstart', this.autoRestartHandler);
        this.gameOverScreen.removeEventListener('click', this.autoRestartHandler);

        // Specifically add a mobile-friendly restart event listener
        this.restartButton.addEventListener('click', this.restartGame.bind(this));
        this.restartButton.addEventListener('touchstart', (e) => {
            e.preventDefault(); // Prevent default touch behavior
            this.restartGame();
        }, { passive: false });
    }

    resetGameState() {
        this.score = 0;
        this.birdY = 400;
        this.birdVelocity = 0;
        this.gravity = 0.5;
        this.jumpStrength = 8;
        this.pipes = [];
        this.isGameRunning = false;
        this.gameHeight = 800;
        this.frameCounter = 0;

        // Reset parallax background position
        this.bgFar.style.backgroundPositionX = '0px';
        this.bgMid.style.backgroundPositionX = '0px';
        this.bgNear.style.backgroundPositionX = '0px';
    }

    bindEvents() {
        // Start screen events
        this.startScreen.addEventListener('click', (e) => {
            e.preventDefault();
            this.initGame();
        });

        // Ensure restart button is the only way to restart
        // Removed existing event listener for restart button click

        // Game Control Events
        document.addEventListener('keydown', (e) => {
            if (this.isGameRunning) {
                if (e.code === 'Space') {
                    this.birdVelocity = -this.jumpStrength;
                }
            }
        });

        // Add click event for PC to make bird jump
        this.gameContainer.addEventListener('click', (e) => {
            // Only allow jumping when game is running
            if (this.isGameRunning) {
                // Prevent text selection or other click behaviors
                e.preventDefault();
                
                // Make the bird jump
                this.birdVelocity = -this.jumpStrength;
            }
        });

        // Touch and Mobile Support
        this.gameContainer.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (this.isGameRunning) {
                this.birdVelocity = -this.jumpStrength;
            }
        }, { passive: false });

        // Remove any click/touch events that might auto-restart from game over screen
        this.gameOverScreen.addEventListener('click', (e) => {
            e.preventDefault(); // Prevent any automatic actions
        });

        this.gameOverScreen.addEventListener('touchstart', (e) => {
            e.preventDefault(); // Prevent any automatic actions
        }, { passive: false });
    }

    initGame() {
        // Ensure start screen is hidden
        this.startScreen.classList.add('hidden');
        
        // Show game UI
        this.gameUI.classList.remove('hidden');
        
        // Reset game state
        this.resetGameState();
        
        // Position bird
        this.bird.style.top = `${this.birdY}px`;
        this.scoreElement.textContent = '0';

        // Start game loop
        this.isGameRunning = true;
        this.gameLoop = setInterval(() => {
            this.updateGameState();
        }, 16);
        
        this.createBuildings();
    }

    restartGame() {
        // Hide game over screen
        this.gameOverScreen.classList.add('hidden');
        
        // Reinitialize game
        this.initGame();
    }

    updateGameState() {
        // Apply gravity
        this.birdVelocity += this.gravity;
        this.birdY += this.birdVelocity;

        // Constrain bird position
        this.birdY = Math.max(0, Math.min(this.birdY, 760));
        this.bird.style.top = `${this.birdY}px`;

        // Check for ground collision
        if (this.birdY >= 760) {
            this.endGame();
        }

        // Parallax background scrolling
        if (this.isGameRunning) {
            this.updateParallaxBackground();
        }

        // Pipe generation and movement
        this.managePipes();
    }

    updateParallaxBackground() {
        // Different scroll speeds for different layers
        const scrollSpeeds = [0.4, 0.7, 1.0];
        const layers = [this.bgFar, this.bgMid, this.bgNear];

        layers.forEach((layer, index) => {
            const currentPos = parseFloat(layer.style.backgroundPositionX || 0);
            layer.style.backgroundPositionX = `${(currentPos - scrollSpeeds[index]) % 800}px`;
        });
    }

    managePipes() {
        // Pipe generation logic
        this.frameCounter++;
        if (this.frameCounter % 120 === 0) {
            this.createPipe();
        }

        // Update and check pipes
        this.pipes.forEach((pipeSet, index) => {
            pipeSet.x += 3;
            pipeSet.topPipe.style.right = `${pipeSet.x}px`;
            pipeSet.bottomPipe.style.right = `${pipeSet.x}px`;

            // Improved scoring logic: only score when bird is fully between pipes
            const birdRect = this.bird.getBoundingClientRect();
            const topPipeRect = pipeSet.topPipe.getBoundingClientRect();
            
            if (!pipeSet.scored && 
                birdRect.left > topPipeRect.right && 
                birdRect.right < topPipeRect.right + 100) {
                this.score++;
                this.scoreElement.textContent = this.score;
                pipeSet.scored = true;
            }

            // Check collision
            if (this.checkCollision(pipeSet)) {
                this.endGame();
            }

            // Remove off-screen pipes
            if (pipeSet.x > 460) {
                this.gameContainer.removeChild(pipeSet.topPipe);
                this.gameContainer.removeChild(pipeSet.bottomPipe);
                this.pipes.splice(index, 1);
            }
        });

        // Move buildings
        const layers = [this.bgFar, this.bgMid, this.bgNear];
        const scrollSpeeds = [0.4, 0.7, 1.0];

        layers.forEach((layer, index) => {
            const buildings = layer.querySelectorAll('.dynamic-building');
            buildings.forEach(building => {
                const currentLeft = parseFloat(building.style.left || 0);
                const newLeft = currentLeft - scrollSpeeds[index];
                
                // Reset building position if it's off-screen
                building.style.left = newLeft < -150 ? `${800 + Math.random() * 200}px` : `${newLeft}px`;
            });
        });
    }

    createPipe() {
        const pipeWidth = 60;
        const gameHeight = this.gameContainer.clientHeight; 
        const gapHeight = gameHeight * 0.30;  // Increased gap height from 0.25 to 0.30
        
        const topPipeHeight = Math.random() * (gameHeight - gapHeight) + 60; // Increased variability of gap placement
        
        const topPipe = document.createElement('div');
        topPipe.classList.add('pipe', 'top-pipe');
        topPipe.style.height = `${topPipeHeight}px`;
        topPipe.style.right = '-60px';
        topPipe.style.width = `${pipeWidth}px`;

        const bottomPipe = document.createElement('div');
        bottomPipe.classList.add('pipe', 'bottom-pipe');
        bottomPipe.style.height = `${gameHeight - topPipeHeight - gapHeight}px`;
        bottomPipe.style.bottom = '0';
        bottomPipe.style.right = '-60px';
        bottomPipe.style.width = `${pipeWidth}px`;

        this.gameContainer.appendChild(topPipe);
        this.gameContainer.appendChild(bottomPipe);

        this.pipes.push({
            topPipe,
            bottomPipe,
            x: -60,
            scored: false  
        });
    }

    createBuildings() {
        const layers = [this.bgFar, this.bgMid, this.bgNear];
        const containerWidth = this.gameContainer.clientWidth;
        const layerHeights = [250, 350, 650];
        const buildingColors = [
            'rgba(180, 180, 230, .5)',   
            'rgba(160, 160, 200, 1)',   
            'rgba(140, 140, 170, 1)'      
        ];
        const buildCount = [4, 4, 4];
        
        layers.forEach((layer, index) => {
            // More controlled building generation
            const buildingCount = buildCount[index];
            const minWidth = 100;
            const maxWidth = 180;
            const minHeight = 30;
            const maxHeight = layerHeights[index];
            let minLeft = 0;
            for (let i = 0; i < buildingCount; i++) {
                const building = document.createElement('div');
                building.classList.add('dynamic-building');
                
                // More consistent sizing with controlled randomness
                const buildingWidth = minWidth + Math.random() * (maxWidth - minWidth);
                const buildingHeight = minHeight + Math.random() * (maxHeight - minHeight);

                building.style.width = `${buildingWidth}px`;
                building.style.height = `${buildingHeight}px`;
                building.style.backgroundColor = buildingColors[index];
                
                // More evenly distributed initial placement
                const minSpacing = 30;
                const maxSpacing = 60;
                building.style.position = 'absolute';
                building.style.left = `${minLeft}px`;
              
                minLeft += buildingWidth + minSpacing + Math.random() * (maxSpacing - minSpacing);
                building.style.bottom = '0';
                
                // Slight scale variation based on layer
                const scale = 1 - (index * 0.15);
                building.style.transform = `scale(${scale})`;
                
                layer.appendChild(building);
            }
        });
    }

    checkCollision(pipeSet) {
        const birdRect = this.bird.getBoundingClientRect();
        const topPipeRect = pipeSet.topPipe.getBoundingClientRect();
        const bottomPipeRect = pipeSet.bottomPipe.getBoundingClientRect();

        return (
            birdRect.right > topPipeRect.left &&
            birdRect.left < topPipeRect.right &&
            (birdRect.top < topPipeRect.bottom || birdRect.bottom > bottomPipeRect.top)
        );
    }

    endGame() {
        // Stop game loop
        clearInterval(this.gameLoop);
        this.isGameRunning = false;

        // Update final score
        this.finalScoreElement.textContent = this.score;

        // Remove existing pipes
        this.pipes.forEach(pipeSet => {
            this.gameContainer.removeChild(pipeSet.topPipe);
            this.gameContainer.removeChild(pipeSet.bottomPipe);
        });
        this.pipes = [];

        // Clear dynamic buildings
        const layers = [this.bgFar, this.bgMid, this.bgNear];
        layers.forEach(layer => {
            const buildings = layer.querySelectorAll('.dynamic-building');
            buildings.forEach(building => layer.removeChild(building));
        });

        // Show game over screen
        this.gameOverScreen.classList.remove('hidden');
        this.gameUI.classList.add('hidden');
    }
}

new FlappyBirdGame();