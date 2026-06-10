(function () {
  'use strict';

  const DEFAULT_WIDTH = 16;
  const DEFAULT_HEIGHT = 16;
  const TICK_MS = 140;

  const DIRECTIONS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 },
  };

  const OPPOSITES = {
    up: 'down',
    down: 'up',
    left: 'right',
    right: 'left',
  };

  const KEY_TO_DIRECTION = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    w: 'up',
    s: 'down',
    a: 'left',
    d: 'right',
  };

  function clonePosition(position) {
    return { x: position.x, y: position.y };
  }

  function cloneSnake(snake) {
    return snake.map(clonePosition);
  }

  function cellKey(position) {
    return `${position.x},${position.y}`;
  }

  function samePosition(a, b) {
    return Boolean(a && b && a.x === b.x && a.y === b.y);
  }

  function isInside(position, width, height) {
    return position.x >= 0 && position.x < width && position.y >= 0 && position.y < height;
  }

  function createGame(options = {}) {
    const width = options.width || DEFAULT_WIDTH;
    const height = options.height || DEFAULT_HEIGHT;
    const snake = cloneSnake(options.snake || [
      { x: 3, y: 0 },
      { x: 2, y: 0 },
      { x: 1, y: 0 },
    ]);
    const direction = options.direction || 'right';
    const game = {
      width,
      height,
      snake,
      direction,
      pendingDirection: options.pendingDirection || direction,
      food: options.food ? clonePosition(options.food) : null,
      score: options.score || 0,
      gameOver: Boolean(options.gameOver),
    };

    if (!game.food) {
      game.food = placeFood(game, options.random || Math.random);
    }

    return game;
  }

  function changeDirection(game, nextDirection) {
    if (!DIRECTIONS[nextDirection]) {
      return game;
    }

    const activeDirection = game.pendingDirection || game.direction;
    if (game.snake.length > 1 && OPPOSITES[activeDirection] === nextDirection) {
      return { ...game, pendingDirection: activeDirection };
    }

    return { ...game, pendingDirection: nextDirection };
  }

  function placeFood(game, random = Math.random) {
    const occupied = new Set(game.snake.map(cellKey));
    const emptyCells = [];

    for (let y = 0; y < game.height; y += 1) {
      for (let x = 0; x < game.width; x += 1) {
        const position = { x, y };
        if (!occupied.has(cellKey(position))) {
          emptyCells.push(position);
        }
      }
    }

    if (emptyCells.length === 0) {
      return null;
    }

    const index = Math.min(Math.floor(random() * emptyCells.length), emptyCells.length - 1);
    return clonePosition(emptyCells[index]);
  }

  function stepGame(game, random = Math.random) {
    if (game.gameOver) {
      return game;
    }

    const direction = game.pendingDirection || game.direction;
    const movement = DIRECTIONS[direction];
    const head = game.snake[0];
    const nextHead = {
      x: head.x + movement.x,
      y: head.y + movement.y,
    };
    const ateFood = samePosition(nextHead, game.food);
    const collisionBody = ateFood ? game.snake : game.snake.slice(0, -1);

    if (
      !isInside(nextHead, game.width, game.height) ||
      collisionBody.some((segment) => samePosition(segment, nextHead))
    ) {
      return {
        ...game,
        direction,
        pendingDirection: direction,
        gameOver: true,
      };
    }

    const snake = [nextHead, ...cloneSnake(game.snake)];
    if (!ateFood) {
      snake.pop();
    }

    const next = {
      ...game,
      snake,
      direction,
      pendingDirection: direction,
      score: game.score + (ateFood ? 1 : 0),
      gameOver: false,
    };

    if (ateFood) {
      next.food = placeFood(next, random);
    }

    return next;
  }

  function initBrowserGame() {
    const board = document.querySelector('[data-board]');
    const score = document.querySelector('[data-score]');
    const status = document.querySelector('[data-status]');
    const restart = document.querySelector('[data-restart]');
    const controls = document.querySelectorAll('[data-direction]');

    if (!board || !score || !status || !restart) {
      return;
    }

    let game = createGame();
    let timerId = null;

    function render() {
      const snakeCells = new Set(game.snake.map(cellKey));
      board.style.setProperty('--grid-size', String(game.width));
      board.innerHTML = '';

      for (let y = 0; y < game.height; y += 1) {
        for (let x = 0; x < game.width; x += 1) {
          const cell = document.createElement('div');
          const position = { x, y };
          cell.className = 'cell';

          if (snakeCells.has(cellKey(position))) {
            cell.classList.add('cell-snake');
          } else if (samePosition(position, game.food)) {
            cell.classList.add('cell-food');
          }

          board.appendChild(cell);
        }
      }

      score.textContent = String(game.score);
      status.textContent = game.gameOver ? 'Game Over' : '';
    }

    function stopLoop() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
    }

    function startLoop() {
      stopLoop();
      timerId = setInterval(() => {
        game = stepGame(game);
        render();

        if (game.gameOver) {
          stopLoop();
        }
      }, TICK_MS);
    }

    function restartGame() {
      game = createGame();
      render();
      startLoop();
    }

    function setDirection(direction) {
      game = changeDirection(game, direction);
    }

    document.addEventListener('keydown', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const direction = KEY_TO_DIRECTION[key];

      if (direction) {
        event.preventDefault();
        setDirection(direction);
      } else if (event.key === 'Enter' && game.gameOver) {
        restartGame();
      }
    });

    controls.forEach((button) => {
      button.addEventListener('click', () => {
        setDirection(button.dataset.direction);
      });
    });

    restart.addEventListener('click', restartGame);

    render();
    startLoop();
  }

  const api = {
    changeDirection,
    createGame,
    placeFood,
    stepGame,
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  if (typeof window !== 'undefined') {
    window.SnakeGame = api;
    window.addEventListener('DOMContentLoaded', initBrowserGame);
  }
}());
