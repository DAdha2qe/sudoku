const boardEl = document.getElementById('board');
const timerEl = document.getElementById('timer');
const mistakesEl = document.getElementById('mistakes');
const newGameBtn = document.getElementById('newGameBtn');
const diffButtons = document.querySelectorAll('.diff-btn');
const numButtons = document.querySelectorAll('.num-btn');
const checkBtn = document.getElementById('checkBtn');
const hintBtn = document.getElementById('hintBtn');
const solveBtn = document.getElementById('solveBtn');
const winMessage = document.getElementById('winMessage');
const winStats = document.getElementById('winStats');
const playAgain = document.getElementById('playAgain');

let solution = [];
let puzzle = [];
let given = [];
let selectedCell = null;
let mistakes = 0;
let seconds = 0;
let timer = null;
let currentDifficulty = 'easy';
let gameOver = false;

const DIFFICULTY = {
    easy: 40,
    medium: 50,
    hard: 58
};

function isValid(grid, row, col, num) {
    for (let c = 0; c < 9; c++) {
        if (grid[row][c] === num) return false;
    }
    for (let r = 0; r < 9; r++) {
        if (grid[r][col] === num) return false;
    }
    const startRow = Math.floor(row / 3) * 3;
    const startCol = Math.floor(col / 3) * 3;
    for (let r = startRow; r < startRow + 3; r++) {
        for (let c = startCol; c < startCol + 3; c++) {
            if (grid[r][c] === num) return false;
        }
    }
    return true;
}

function solve(grid) {
    for (let row = 0; row < 9; row++) {
        for (let col = 0; col < 9; col++) {
            if (grid[row][col] === 0) {
                const nums = shuffleArray([1, 2, 3, 4, 5, 6, 7, 8, 9]);
                for (const num of nums) {
                    if (isValid(grid, row, col, num)) {
                        grid[row][col] = num;
                        if (solve(grid)) return true;
                        grid[row][col] = 0;
                    }
                }
                return false;
            }
        }
    }
    return true;
}

function shuffleArray(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function generateSolvedGrid() {
    const grid = Array.from({ length: 9 }, () => Array(9).fill(0));
    solve(grid);
    return grid;
}

function countSolutions(grid, limit = 2) {
    let count = 0;
    function helper() {
        if (count >= limit) return;
        for (let row = 0; row < 9; row++) {
            for (let col = 0; col < 9; col++) {
                if (grid[row][col] === 0) {
                    for (let num = 1; num <= 9; num++) {
                        if (isValid(grid, row, col, num)) {
                            grid[row][col] = num;
                            helper();
                            grid[row][col] = 0;
                            if (count >= limit) return;
                        }
                    }
                    return;
                }
            }
        }
        count++;
    }
    helper();
    return count;
}

function generatePuzzle(difficulty) {
    const solved = generateSolvedGrid();
    const p = solved.map(row => [...row]);
    const cellsToRemove = DIFFICULTY[difficulty] || 40;

    const positions = [];
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            positions.push([r, c]);
        }
    }
    shuffleArray(positions);

    let removed = 0;
    for (const [r, c] of positions) {
        if (removed >= cellsToRemove) break;
        const backup = p[r][c];
        p[r][c] = 0;

        const copy = p.map(row => [...row]);
        if (countSolutions(copy, 2) !== 1) {
            p[r][c] = backup;
        } else {
            removed++;
        }
    }

    return { solved, puzzle: p };
}

function renderBoard() {
    boardEl.innerHTML = '';
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            cell.dataset.row = r;
            cell.dataset.col = c;

            const val = puzzle[r][c];
            if (val !== 0) {
                cell.textContent = val;
            }

            if (given[r][c]) {
                cell.classList.add('given');
            }

            cell.addEventListener('click', () => selectCell(r, c));
            boardEl.appendChild(cell);
        }
    }
    updateHighlights();
}

function selectCell(row, col) {
    if (gameOver) return;
    if (given[row][col]) return;
    selectedCell = { row, col };
    updateHighlights();
}

function updateHighlights() {
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.classList.remove('selected', 'highlighted', 'same-number');
    });

    if (!selectedCell) return;

    const { row, col } = selectedCell;
    const selectedValue = puzzle[row][col];

    cells.forEach(cell => {
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);

        const sameBox = Math.floor(r / 3) === Math.floor(row / 3) &&
                        Math.floor(c / 3) === Math.floor(col / 3);
        if (r === row || c === col || sameBox) {
            cell.classList.add('highlighted');
        }

        if (selectedValue !== 0 && puzzle[r][c] === selectedValue) {
            cell.classList.add('same-number');
        }
    });

    const selectedEl = boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
    if (selectedEl) selectedEl.classList.add('selected');
}

function placeNumber(num) {
    if (!selectedCell || gameOver) return;
    const { row, col } = selectedCell;
    if (given[row][col]) return;

    if (num === 0) {
        puzzle[row][col] = 0;
        renderBoard();
        updateHighlights();
        return;
    }

    puzzle[row][col] = num;

    if (num !== solution[row][col]) {
        mistakes++;
        mistakesEl.textContent = mistakes;
        const cell = boardEl.querySelector(`[data-row="${row}"][data-col="${col}"]`);
        if (cell) cell.classList.add('error');
    }

    renderBoard();
    updateHighlights();
    checkWin();
}

function checkBoard() {
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach(cell => {
        cell.classList.remove('error');
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);
        if (puzzle[r][c] !== 0 && puzzle[r][c] !== solution[r][c]) {
            cell.classList.add('error');
        }
    });
}

function giveHint() {
    if (gameOver) return;
    const empty = [];
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (puzzle[r][c] === 0) empty.push([r, c]);
        }
    }
    if (empty.length === 0) return;
    const [r, c] = empty[Math.floor(Math.random() * empty.length)];
    puzzle[r][c] = solution[r][c];
    given[r][c] = true;
    renderBoard();
    const cell = boardEl.querySelector(`[data-row="${r}"][data-col="${c}"]`);
    if (cell) cell.classList.add('hinted');
    checkWin();
}

function solveBoard() {
    if (gameOver) return;
    if (!confirm('Show the full solution?')) return;
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            puzzle[r][c] = solution[r][c];
        }
    }
    gameOver = true;
    clearInterval(timer);
    renderBoard();
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach(cell => {
        const r = parseInt(cell.dataset.row);
        const c = parseInt(cell.dataset.col);
        if (!given[r][c]) cell.classList.add('hinted');
    });
}

function checkWin() {
    for (let r = 0; r < 9; r++) {
        for (let c = 0; c < 9; c++) {
            if (puzzle[r][c] !== solution[r][c]) return;
        }
    }
    gameOver = true;
    clearInterval(timer);
    winStats.textContent = `Time: ${formatTime(seconds)} · Mistakes: ${mistakes}`;
    winMessage.classList.remove('hidden');
}

function formatTime(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
}

function startTimer() {
    clearInterval(timer);
    seconds = 0;
    timerEl.textContent = '00:00';
    timer = setInterval(() => {
        seconds++;
        timerEl.textContent = formatTime(seconds);
    }, 1000);
}

function newGame() {
    winMessage.classList.add('hidden');
    gameOver = false;
    mistakes = 0;
    mistakesEl.textContent = '0';
    selectedCell = null;

    const { solved, puzzle: generated } = generatePuzzle(currentDifficulty);
    solution = solved;
    puzzle = generated;
    given = puzzle.map(row => row.map(v => v !== 0));

    renderBoard();
    startTimer();
}

diffButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        diffButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentDifficulty = btn.dataset.diff;
        newGame();
    });
});

newGameBtn.addEventListener('click', newGame);

numButtons.forEach(btn => {
    btn.addEventListener('click', () => {
        const num = parseInt(btn.dataset.num);
        placeNumber(num);
    });
});

checkBtn.addEventListener('click', checkBoard);
hintBtn.addEventListener('click', giveHint);
solveBtn.addEventListener('click', solveBoard);
playAgain.addEventListener('click', newGame);

document.addEventListener('keydown', (e) => {
    if (gameOver) return;
    if (e.key >= '1' && e.key <= '9') {
        placeNumber(parseInt(e.key));
    } else if (e.key === 'Backspace' || e.key === 'Delete' || e.key === '0') {
        placeNumber(0);
    } else if (e.key === 'ArrowUp' && selectedCell) {
        e.preventDefault();
        selectCell(Math.max(0, selectedCell.row - 1), selectedCell.col);
    } else if (e.key === 'ArrowDown' && selectedCell) {
        e.preventDefault();
        selectCell(Math.min(8, selectedCell.row + 1), selectedCell.col);
    } else if (e.key === 'ArrowLeft' && selectedCell) {
        e.preventDefault();
        selectCell(selectedCell.row, Math.max(0, selectedCell.col - 1));
    } else if (e.key === 'ArrowRight' && selectedCell) {
        e.preventDefault();
        selectCell(selectedCell.row, Math.min(8, selectedCell.col + 1));
    }
});

newGame();
