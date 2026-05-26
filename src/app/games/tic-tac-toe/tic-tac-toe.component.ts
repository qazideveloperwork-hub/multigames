import { Component, EventEmitter, Output } from '@angular/core';

type Mark = 'X' | 'O';
type Cell = Mark | '';
type Difficulty = 'easy' | 'medium' | 'hard';
type TicMode = 'pvp' | 'ai';

@Component({
  selector: 'app-tic-tac-toe',
  templateUrl: './tic-tac-toe.component.html'
})
export class TicTacToeComponent {
  @Output() back = new EventEmitter<void>();
  @Output() coinsEarned = new EventEmitter<number>();

  ticBoard: Cell[] = Array(9).fill('');
  ticTurn: Mark = 'X';
  ticWinner: Mark | 'Draw' | '' = '';
  ticMode: TicMode = 'ai';
  ticDifficulty: Difficulty = 'medium';
  ticScores = { x: 0, o: 0, draws: 0 };

  readonly winLines = [
    [0, 1, 2],
    [3, 4, 5],
    [6, 7, 8],
    [0, 3, 6],
    [1, 4, 7],
    [2, 5, 8],
    [0, 4, 8],
    [2, 4, 6]
  ];

  resetTic(keepTurn = false): void {
    this.ticBoard = Array(9).fill('');
    this.ticWinner = '';
    this.ticTurn = keepTurn ? this.ticTurn : 'X';
  }

  playTic(index: number): void {
    if (this.ticWinner || this.ticBoard[index]) {
      return;
    }

    this.ticBoard[index] = this.ticTurn;
    this.playBoxTune(this.ticTurn);
    this.finishTicTurn();

    if (!this.ticWinner && this.ticMode === 'ai' && this.ticTurn === 'O') {
      window.setTimeout(() => this.playAiMove(), 260);
    }
  }

  finishTicTurn(): void {
    const result = this.getTicResult(this.ticBoard);

    if (result) {
      this.ticWinner = result;
      if (result === 'X') {
        this.ticScores.x += 1;
        this.coinsEarned.emit(10);
      } else if (result === 'O') {
        this.ticScores.o += 1;
      } else {
        this.ticScores.draws += 1;
        this.coinsEarned.emit(3);
      }
      return;
    }

    this.ticTurn = this.ticTurn === 'X' ? 'O' : 'X';
  }

  setTicMode(mode: TicMode): void {
    this.ticMode = mode;
    this.resetTic();
  }

  setDifficulty(difficulty: Difficulty): void {
    this.ticDifficulty = difficulty;
    this.resetTic();
  }

  getTicResult(board: Cell[]): Mark | 'Draw' | '' {
    for (const line of this.winLines) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return board[a];
      }
    }

    return board.every(Boolean) ? 'Draw' : '';
  }

  playAiMove(): void {
    if (this.ticWinner) {
      return;
    }

    const move = this.chooseAiMove();
    if (move >= 0) {
      this.ticBoard[move] = 'O';
      this.playBoxTune('O');
      this.finishTicTurn();
    }
  }

  chooseAiMove(): number {
    const available = this.emptyTicCells(this.ticBoard);

    if (!available.length) {
      return -1;
    }

    if (this.ticDifficulty === 'easy') {
      return this.randomFrom(available);
    }

    const tactical = this.findTacticalMove('O') ?? this.findTacticalMove('X');
    if (tactical !== undefined) {
      return tactical;
    }

    if (this.ticDifficulty === 'medium') {
      return available.includes(4) ? 4 : this.randomFrom(available);
    }

    let bestScore = -Infinity;
    let bestMove = available[0];

    for (const move of available) {
      const clone = [...this.ticBoard];
      clone[move] = 'O';
      const score = this.minimax(clone, false);
      if (score > bestScore) {
        bestScore = score;
        bestMove = move;
      }
    }

    return bestMove;
  }

  findTacticalMove(mark: Mark): number | undefined {
    for (const move of this.emptyTicCells(this.ticBoard)) {
      const clone = [...this.ticBoard];
      clone[move] = mark;
      if (this.getTicResult(clone) === mark) {
        return move;
      }
    }

    return undefined;
  }

  minimax(board: Cell[], isMaximizing: boolean): number {
    const result = this.getTicResult(board);
    if (result === 'O') {
      return 10;
    }
    if (result === 'X') {
      return -10;
    }
    if (result === 'Draw') {
      return 0;
    }

    const scores = this.emptyTicCells(board).map(move => {
      const clone = [...board];
      clone[move] = isMaximizing ? 'O' : 'X';
      return this.minimax(clone, !isMaximizing);
    });

    return isMaximizing ? Math.max(...scores) : Math.min(...scores);
  }

  emptyTicCells(board: Cell[]): number[] {
    return board.map((cell, index) => (cell ? -1 : index)).filter(index => index >= 0);
  }

  randomFrom(values: number[]): number {
    return values[Math.floor(Math.random() * values.length)];
  }

  playBoxTune(mark: Mark): void {
    const audioWindow = window as typeof window & { webkitAudioContext?: typeof AudioContext };
    const AudioContextCtor = window.AudioContext || audioWindow.webkitAudioContext;
    if (!AudioContextCtor) {
      return;
    }

    const context = new AudioContextCtor();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const now = context.currentTime;

    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(mark === 'X' ? 620 : 430, now);
    oscillator.frequency.exponentialRampToValueAtTime(mark === 'X' ? 880 : 540, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.17);
  }
}
