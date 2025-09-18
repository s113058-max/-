const canvas = document.getElementById('tetris-board');
const context = canvas.getContext('2d');
const nextCanvas = document.getElementById('next-piece');
const nextContext = nextCanvas.getContext('2d');

const scoreElement = document.getElementById('score');
const linesElement = document.getElementById('lines');
const levelElement = document.getElementById('level');
const startButton = document.getElementById('start-button');
const restartButton = document.getElementById('restart-button');
const gameOverScreen = document.getElementById('game-over');
const finalScoreElement = document.getElementById('final-score');

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;
const NEXT_BLOCK_SIZE = 30;

context.scale(BLOCK_SIZE, BLOCK_SIZE);
nextContext.scale(NEXT_BLOCK_SIZE, NEXT_BLOCK_SIZE);

const COLORS = [
    null,
    '#FF0D72', // T
    '#0DC2FF', // O
    '#0DFF72', // L
    '#F538FF', // J
    '#FF8E0D', // I
    '#FFE138', // S
    '#3877FF'  // Z
];

const SHAPES = [
    [], // 0
    [[1, 1, 1], [0, 1, 0]], // T
    [[2, 2], [2, 2]], // O
    [[0, 0, 3], [3, 3, 3]], // L
    [[4, 0, 0], [4, 4, 4]], // J
    [[0, 0, 0, 0], [5, 5, 5, 5], [0, 0, 0, 0]], // I
    [[0, 6, 6], [6, 6, 0]], // S
    [[7, 7, 0], [0, 7, 7]]  // Z
];

let board = createBoard();
let piece;
let nextPiece;
let score = 0;
let lines = 0;
let level = 0;
let dropCounter = 0;
let dropInterval = 1000;
let lastTime = 0;
let isPaused = true;
let isGameOver = false;

function createBoard() {
    return Array.from({ length: ROWS }, () => Array(COLS).fill(0));
}

function createPiece(matrix, pos) {
    return { matrix, pos };
}

function getNewPiece() {
    const rand = Math.floor(Math.random() * (SHAPES.length - 1)) + 1;
    const matrix = SHAPES[rand];
    const pos = { x: Math.floor(COLS / 2) - Math.floor(matrix[0].length / 2), y: 0 };
    return createPiece(matrix, pos);
}

function draw() {
    context.fillStyle = '#000';
    context.fillRect(0, 0, canvas.width, canvas.height);
    drawMatrix(board, { x: 0, y: 0 });
    drawMatrix(piece.matrix, piece.pos);
}

function drawMatrix(matrix, offset) {
    matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                context.fillStyle = COLORS[value];
                context.fillRect(x + offset.x, y + offset.y, 1, 1);
            }
        });
    });
}

function drawNextPiece() {
    nextContext.fillStyle = '#000';
    nextContext.fillRect(0, 0, nextCanvas.width, nextCanvas.height);
    const matrix = nextPiece.matrix;
    const x = (nextCanvas.width / NEXT_BLOCK_SIZE) / 2 - matrix[0].length / 2;
    const y = (nextCanvas.height / NEXT_BLOCK_SIZE) / 2 - matrix.length / 2;
    nextPiece.matrix.forEach((row, rowIdx) => {
        row.forEach((value, colIdx) => {
            if (value !== 0) {
                nextContext.fillStyle = COLORS[value];
                nextContext.fillRect(x + colIdx, y + rowIdx, 1, 1);
            }
        });
    });
}

function merge(board, piece) {
    piece.matrix.forEach((row, y) => {
        row.forEach((value, x) => {
            if (value !== 0) {
                board[y + piece.pos.y][x + piece.pos.x] = value;
            }
        });
    });
}

function collide(board, piece) {
    const [m, o] = [piece.matrix, piece.pos];
    for (let y = 0; y < m.length; ++y) {
        for (let x = 0; x < m[y].length; ++x) {
            if (m[y][x] !== 0 &&
                (board[y + o.y] && board[y + o.y][x + o.x]) !== 0) {
                return true;
            }
        }
    }
    return false;
}

function pieceDrop() {
    piece.pos.y++;
    if (collide(board, piece)) {
        piece.pos.y--;
        merge(board, piece);
        resetPiece();
        sweepLines();
        updateScoreAndLevel();
    }
    dropCounter = 0;
}

function pieceMove(dir) {
    piece.pos.x += dir;
    if (collide(board, piece)) {
        piece.pos.x -= dir;
    }
}

function pieceRotate(dir) {
    const originalMatrix = piece.matrix;
    piece.matrix = rotate(piece.matrix, dir);
    if (collide(board, piece)) {
        piece.matrix = originalMatrix;
    }
}

function rotate(matrix, dir) {
    const newMatrix = [];
    const rows = matrix.length;
    const cols = matrix[0].length;

    // Initialize new matrix with inverted dimensions
    for (let i = 0; i < cols; i++) {
        newMatrix[i] = Array(rows).fill(0);
    }

    // Copy rotated values
    for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
            if (dir > 0) { // Clockwise
                newMatrix[x][rows - 1 - y] = matrix[y][x];
            } else { // Counter-clockwise
                newMatrix[cols - 1 - x][y] = matrix[y][x];
            }
        }
    }
    return newMatrix;
}

function hardDrop() {
    while (!collide(board, piece)) {
        piece.pos.y++;
    }
    piece.pos.y--;
    merge(board, piece);
    resetPiece();
    sweepLines();
    updateScoreAndLevel();
    dropCounter = 0;
}

function resetPiece() {
    piece = nextPiece;
    nextPiece = getNewPiece();
    drawNextPiece();
    if (collide(board, piece)) {
        isGameOver = true;
        isPaused = true;
        gameOverScreen.classList.remove('hidden');
        finalScoreElement.innerText = score;
    }
}

function sweepLines() {
    let clearedLines = 0;
    outer: for (let y = board.length - 1; y > 0; --y) {
        for (let x = 0; x < board[y].length; ++x) {
            if (board[y][x] === 0) {
                continue outer;
            }
        }
        const row = board.splice(y, 1)[0].fill(0);
        board.unshift(row);
        ++y;
        clearedLines++;
    }
    if (clearedLines > 0) {
        lines += clearedLines;
        score += [0, 40, 100, 300, 1200][clearedLines] * (level + 1);
    }
}

function updateScoreAndLevel() {
    scoreElement.innerText = score;
    linesElement.innerText = lines;
    const newLevel = Math.floor(lines / 10);
    if (newLevel > level) {
        level = newLevel;
        levelElement.innerText = level;
        dropInterval = 1000 * Math.pow(0.8, level);
    }
}

function update(time = 0) {
    if (isPaused || isGameOver) return;

    const deltaTime = time - lastTime;
    lastTime = time;
    dropCounter += deltaTime;

    if (dropCounter > dropInterval) {
        pieceDrop();
    }

    draw();
    requestAnimationFrame(update);
}

document.addEventListener('keydown', event => {
    if (isPaused) return;

    if (event.key === 'ArrowLeft') {
        pieceMove(-1);
    } else if (event.key === 'ArrowRight') {
        pieceMove(1);
    } else if (event.key === 'ArrowDown') {
        pieceDrop();
    } else if (event.key === 'ArrowUp') {
        pieceRotate(1);
    } else if (event.key === ' ') {
        event.preventDefault(); // Prevent page scroll
        hardDrop();
    }
});

function startGame() {
    isPaused = false;
    isGameOver = false;
    board = createBoard();
    score = 0;
    lines = 0;
    level = 0;
    dropInterval = 1000;
    piece = getNewPiece();
    nextPiece = getNewPiece();
    updateScoreAndLevel();
    drawNextPiece();
    gameOverScreen.classList.add('hidden');
    startButton.style.display = 'none';
    update();
}

startButton.addEventListener('click', () => {
    startGame();
});

restartButton.addEventListener('click', () => {
    startGame();
});

// Initial setup
levelElement.innerText = level;
updateScoreAndLevel();
