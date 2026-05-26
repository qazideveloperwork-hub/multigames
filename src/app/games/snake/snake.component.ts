import { Component, EventEmitter, HostListener, OnDestroy, OnInit, Output } from '@angular/core';

type Direction = 'up' | 'down' | 'left' | 'right';

interface Point {
  x: number;
  y: number;
}

@Component({
  selector: 'app-snake',
  templateUrl: './snake.component.html'
})
export class SnakeComponent implements OnInit, OnDestroy {
  @Output() back = new EventEmitter<void>();
  @Output() coinsEarned = new EventEmitter<number>();

  snakeSize = 18;
  snake: Point[] = [];
  snakeFood: Point = { x: 12, y: 9 };
  snakeBonus: Point | null = null;
  snakeDirection: Direction = 'right';
  snakeNextDirection: Direction = 'right';
  snakeScore = 0;
  snakeHighScore = Number(localStorage.getItem('snakeHighScore') ?? 0);
  snakeSpeed = 180;
  snakePaused = false;
  snakeGameOver = false;
  snakeLoop?: ReturnType<typeof setInterval>;
  swipeStart?: Point;

  ngOnInit(): void {
    this.resetSnake();
    this.startSnake();
  }

  ngOnDestroy(): void {
    this.stopSnake();
  }

  resetSnake(): void {
    this.stopSnake();
    this.snake = [
      { x: 6, y: 9 },
      { x: 5, y: 9 },
      { x: 4, y: 9 }
    ];
    this.snakeDirection = 'right';
    this.snakeNextDirection = 'right';
    this.snakeScore = 0;
    this.snakeSpeed = 180;
    this.snakePaused = false;
    this.snakeGameOver = false;
    this.snakeFood = this.randomSnakePoint();
    this.snakeBonus = null;
  }

  startSnake(): void {
    this.stopSnake();
    this.snakeLoop = setInterval(() => this.tickSnake(), this.snakeSpeed);
  }

  stopSnake(): void {
    if (this.snakeLoop) {
      clearInterval(this.snakeLoop);
      this.snakeLoop = undefined;
    }
  }

  toggleSnakePause(): void {
    if (this.snakeGameOver) {
      return;
    }
    this.snakePaused = !this.snakePaused;
  }

  tickSnake(): void {
    if (this.snakePaused || this.snakeGameOver) {
      return;
    }

    this.snakeDirection = this.snakeNextDirection;
    const head = this.snake[0];
    const next = this.nextHead(head);

    if (
      next.x < 0 ||
      next.y < 0 ||
      next.x >= this.snakeSize ||
      next.y >= this.snakeSize ||
      this.snake.some(segment => segment.x === next.x && segment.y === next.y)
    ) {
      this.endSnake();
      return;
    }

    this.snake.unshift(next);
    const ateFood = next.x === this.snakeFood.x && next.y === this.snakeFood.y;
    const ateBonus = this.snakeBonus && next.x === this.snakeBonus.x && next.y === this.snakeBonus.y;

    if (ateFood) {
      this.snakeScore += 10;
      this.snakeFood = this.randomSnakePoint();
      if (Math.random() > 0.55) {
        this.snakeBonus = this.randomSnakePoint();
      }
      this.rampSnakeSpeed();
    } else if (ateBonus) {
      this.snakeScore += 30;
      this.snakeBonus = null;
      this.coinsEarned.emit(4);
      this.rampSnakeSpeed();
    } else {
      this.snake.pop();
    }
  }

  nextHead(head: Point): Point {
    const offsets: Record<Direction, Point> = {
      up: { x: 0, y: -1 },
      down: { x: 0, y: 1 },
      left: { x: -1, y: 0 },
      right: { x: 1, y: 0 }
    };
    const offset = offsets[this.snakeDirection];
    return { x: head.x + offset.x, y: head.y + offset.y };
  }

  rampSnakeSpeed(): void {
    const newSpeed = Math.max(78, 180 - Math.floor(this.snakeScore / 30) * 10);
    if (newSpeed !== this.snakeSpeed) {
      this.snakeSpeed = newSpeed;
      this.startSnake();
    }
  }

  endSnake(): void {
    this.snakeGameOver = true;
    this.stopSnake();
    if (this.snakeScore > this.snakeHighScore) {
      this.snakeHighScore = this.snakeScore;
      localStorage.setItem('snakeHighScore', String(this.snakeHighScore));
      this.coinsEarned.emit(20);
    }
  }

  randomSnakePoint(): Point {
    let point: Point;
    do {
      point = {
        x: Math.floor(Math.random() * this.snakeSize),
        y: Math.floor(Math.random() * this.snakeSize)
      };
    } while (this.snake.some(segment => segment.x === point.x && segment.y === point.y));

    return point;
  }

  changeDirection(direction: Direction): void {
    const opposite: Record<Direction, Direction> = {
      up: 'down',
      down: 'up',
      left: 'right',
      right: 'left'
    };

    if (opposite[direction] !== this.snakeDirection) {
      this.snakeNextDirection = direction;
    }
  }

  snakeCellClass(x: number, y: number): string {
    if (this.snake[0]?.x === x && this.snake[0]?.y === y) {
      return 'snake-head';
    }
    if (this.snake.some(segment => segment.x === x && segment.y === y)) {
      return 'snake-body';
    }
    if (this.snakeFood.x === x && this.snakeFood.y === y) {
      return 'snake-food';
    }
    if (this.snakeBonus?.x === x && this.snakeBonus?.y === y) {
      return 'snake-bonus';
    }

    return '';
  }

  range(size: number): number[] {
    return Array.from({ length: size }, (_, index) => index);
  }

  onSwipeStart(event: PointerEvent): void {
    this.swipeStart = { x: event.clientX, y: event.clientY };
  }

  onSwipeEnd(event: PointerEvent): void {
    if (!this.swipeStart) {
      return;
    }

    const dx = event.clientX - this.swipeStart.x;
    const dy = event.clientY - this.swipeStart.y;
    this.swipeStart = undefined;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) {
      return;
    }

    if (Math.abs(dx) > Math.abs(dy)) {
      this.changeDirection(dx > 0 ? 'right' : 'left');
    } else {
      this.changeDirection(dy > 0 ? 'down' : 'up');
    }
  }

  @HostListener('window:keydown', ['$event'])
  handleKey(event: KeyboardEvent): void {
    const keys: Record<string, Direction> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      ArrowLeft: 'left',
      ArrowRight: 'right',
      w: 'up',
      s: 'down',
      a: 'left',
      d: 'right'
    };
    const direction = keys[event.key];
    if (direction) {
      event.preventDefault();
      this.changeDirection(direction);
    }
  }
}
