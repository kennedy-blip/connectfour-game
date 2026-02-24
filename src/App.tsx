import { useState, useCallback, useEffect, useRef } from "react";

const ROWS = 6;
const COLS = 7;
const WINNING_LENGTH = 4;

type Player = 1 | 2;
type Cell = 0 | Player;
type Board = Cell[][];

interface FallingDisc {
  col: number;
  targetRow: number;
  player: Player;
  currentY: number;
  id: number;
}

interface WinInfo {
  winner: Player;
  cells: [number, number][];
}

function createEmptyBoard(): Board {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(0) as Cell[]);
}

function checkWin(board: Board): WinInfo | null {
  const directions = [
    [0, 1],   // horizontal
    [1, 0],   // vertical
    [1, 1],   // diagonal down-right
    [1, -1],  // diagonal down-left
  ];

  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const player = board[row][col];
      if (player === 0) continue;

      for (const [dr, dc] of directions) {
        const cells: [number, number][] = [[row, col]];
        let valid = true;

        for (let i = 1; i < WINNING_LENGTH; i++) {
          const nr = row + dr * i;
          const nc = col + dc * i;
          if (nr < 0 || nr >= ROWS || nc < 0 || nc >= COLS || board[nr][nc] !== player) {
            valid = false;
            break;
          }
          cells.push([nr, nc]);
        }

        if (valid) {
          return { winner: player as Player, cells };
        }
      }
    }
  }

  return null;
}

function isBoardFull(board: Board): boolean {
  return board[0].every((cell) => cell !== 0);
}

function getLowestEmptyRow(board: Board, col: number): number {
  for (let row = ROWS - 1; row >= 0; row--) {
    if (board[row][col] === 0) return row;
  }
  return -1;
}

const CELL_SIZE = 72;
const GAP = 8;

export function App() {
  const [board, setBoard] = useState<Board>(createEmptyBoard);
  const [currentPlayer, setCurrentPlayer] = useState<Player>(1);
  const [winInfo, setWinInfo] = useState<WinInfo | null>(null);
  const [isDraw, setIsDraw] = useState(false);
  const [fallingDiscs, setFallingDiscs] = useState<FallingDisc[]>([]);
  const [hoverCol, setHoverCol] = useState<number | null>(null);
  const [isDropping, setIsDropping] = useState(false);
  const discIdRef = useRef(0);
  const [scores, setScores] = useState({ player1: 0, player2: 0 });
  const [winCelebration, setWinCelebration] = useState(false);

  const resetGame = useCallback(() => {
    setBoard(createEmptyBoard());
    setCurrentPlayer(1);
    setWinInfo(null);
    setIsDraw(false);
    setFallingDiscs([]);
    setIsDropping(false);
    setWinCelebration(false);
  }, []);

  const dropDisc = useCallback(
    (col: number) => {
      if (winInfo || isDraw || isDropping) return;

      const targetRow = getLowestEmptyRow(board, col);
      if (targetRow === -1) return;

      setIsDropping(true);

      const newDisc: FallingDisc = {
        col,
        targetRow,
        player: currentPlayer,
        currentY: -1,
        id: discIdRef.current++,
      };

      setFallingDiscs((prev) => [...prev, newDisc]);

      // Calculate animation duration based on distance
      const distance = targetRow + 1;
      const duration = 150 + distance * 60;

      setTimeout(() => {
        setBoard((prev) => {
          const newBoard = prev.map((row) => [...row]);
          newBoard[targetRow][col] = currentPlayer;
          return newBoard;
        });

        setFallingDiscs((prev) => prev.filter((d) => d.id !== newDisc.id));

        // Check for win
        const tempBoard = board.map((row) => [...row]);
        tempBoard[targetRow][col] = currentPlayer;

        const win = checkWin(tempBoard);
        if (win) {
          setWinInfo(win);
          setWinCelebration(true);
          setScores((prev) => ({
            ...prev,
            [win.winner === 1 ? "player1" : "player2"]:
              prev[win.winner === 1 ? "player1" : "player2"] + 1,
          }));
        } else if (isBoardFull(tempBoard)) {
          setIsDraw(true);
        } else {
          setCurrentPlayer((prev) => (prev === 1 ? 2 : 1));
        }

        setIsDropping(false);
      }, duration);
    },
    [board, currentPlayer, winInfo, isDraw, isDropping]
  );

  // Keyboard support
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key >= "1" && e.key <= "7") {
        dropDisc(parseInt(e.key) - 1);
      }
      if (e.key === "r" || e.key === "R") {
        resetGame();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dropDisc, resetGame]);

  const isWinCell = (row: number, col: number) => {
    if (!winInfo) return false;
    return winInfo.cells.some(([r, c]) => r === row && c === col);
  };

  const playerColor = (player: Player | 0) => {
    if (player === 1) return "from-red-400 to-red-600";
    if (player === 2) return "from-yellow-300 to-yellow-500";
    return "";
  };

  const playerShadow = (player: Player | 0) => {
    if (player === 1) return "shadow-red-400/50";
    if (player === 2) return "shadow-yellow-400/50";
    return "";
  };

  const playerName = (player: Player) => (player === 1 ? "Red" : "Yellow");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-indigo-950 via-blue-950 to-slate-900 p-4 select-none">
      {/* Header */}
      <div className="mb-6 text-center">
        <h1 className="mb-2 text-5xl font-black tracking-tight text-white drop-shadow-lg">
          Connect Four
        </h1>

        {/* Scoreboard */}
        <div className="flex items-center justify-center gap-6 mt-3">
          <div className={`flex items-center gap-2 rounded-xl px-4 py-2 ${currentPlayer === 1 && !winInfo && !isDraw ? 'bg-white/15 ring-2 ring-red-400' : 'bg-white/5'} transition-all duration-300`}>
            <div className="h-5 w-5 rounded-full bg-gradient-to-br from-red-400 to-red-600 shadow-md" />
            <span className="text-white font-bold text-lg">Red</span>
            <span className="text-white/70 font-mono text-xl ml-1">{scores.player1}</span>
          </div>
          <div className="text-white/30 font-bold text-lg">vs</div>
          <div className={`flex items-center gap-2 rounded-xl px-4 py-2 ${currentPlayer === 2 && !winInfo && !isDraw ? 'bg-white/15 ring-2 ring-yellow-400' : 'bg-white/5'} transition-all duration-300`}>
            <div className="h-5 w-5 rounded-full bg-gradient-to-br from-yellow-300 to-yellow-500 shadow-md" />
            <span className="text-white font-bold text-lg">Yellow</span>
            <span className="text-white/70 font-mono text-xl ml-1">{scores.player2}</span>
          </div>
        </div>
      </div>

      {/* Turn Indicator / Status */}
      <div className="mb-4 h-10 flex items-center justify-center">
        {winInfo ? (
          <div className={`flex items-center gap-2 rounded-full px-5 py-2 bg-gradient-to-r ${winInfo.winner === 1 ? 'from-red-500/30 to-red-600/30 ring-red-400' : 'from-yellow-400/30 to-yellow-500/30 ring-yellow-400'} ring-2 ${winCelebration ? 'animate-bounce' : ''}`}>
            <div className={`h-4 w-4 rounded-full bg-gradient-to-br ${playerColor(winInfo.winner)}`} />
            <span className="text-white font-bold text-lg">{playerName(winInfo.winner)} Wins! 🎉</span>
          </div>
        ) : isDraw ? (
          <div className="rounded-full px-5 py-2 bg-white/10 ring-2 ring-white/30">
            <span className="text-white font-bold text-lg">It's a Draw! 🤝</span>
          </div>
        ) : (
          <div className={`flex items-center gap-2 rounded-full px-5 py-2 bg-white/10 transition-all duration-300`}>
            <div className={`h-4 w-4 rounded-full bg-gradient-to-br ${playerColor(currentPlayer)} ${isDropping ? '' : 'animate-pulse'}`} />
            <span className="text-white font-semibold">{playerName(currentPlayer)}'s Turn</span>
          </div>
        )}
      </div>

      {/* Game Board */}
      <div className="relative">
        {/* Column hover indicators */}
        <div className="flex gap-[8px] mb-2 px-[12px]">
          {Array.from({ length: COLS }, (_, col) => {
            const canDrop = !winInfo && !isDraw && !isDropping && getLowestEmptyRow(board, col) !== -1;
            return (
              <div
                key={col}
                className="flex justify-center"
                style={{ width: CELL_SIZE }}
              >
                {hoverCol === col && canDrop && (
                  <div
                    className={`h-8 w-8 rounded-full bg-gradient-to-br ${playerColor(currentPlayer)} opacity-60 animate-bounce`}
                    style={{ animationDuration: "0.6s" }}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* Board frame */}
        <div
          className="relative rounded-2xl bg-gradient-to-b from-blue-600 to-blue-800 p-3 shadow-2xl shadow-blue-900/50"
          style={{
            width: COLS * CELL_SIZE + (COLS - 1) * GAP + 24,
          }}
        >
          {/* Board holes - background layer */}
          <div
            className="grid gap-[8px]"
            style={{
              gridTemplateColumns: `repeat(${COLS}, ${CELL_SIZE}px)`,
              gridTemplateRows: `repeat(${ROWS}, ${CELL_SIZE}px)`,
            }}
          >
            {board.map((row, rowIdx) =>
              row.map((cell, colIdx) => {
                const winCell = isWinCell(rowIdx, colIdx);
                return (
                  <button
                    key={`${rowIdx}-${colIdx}`}
                    onClick={() => dropDisc(colIdx)}
                    onMouseEnter={() => setHoverCol(colIdx)}
                    onMouseLeave={() => setHoverCol(null)}
                    className={`
                      relative rounded-full transition-all duration-200 cursor-pointer
                      ${cell === 0
                        ? "bg-gradient-to-br from-blue-900 to-indigo-950 shadow-inner shadow-blue-950/80"
                        : ""
                      }
                      ${winInfo && !winCell && cell !== 0 ? "opacity-40" : ""}
                    `}
                    style={{ width: CELL_SIZE, height: CELL_SIZE }}
                    disabled={!!winInfo || isDraw || isDropping}
                  >
                    {cell !== 0 && (
                      <div
                        className={`
                          absolute inset-[4px] rounded-full bg-gradient-to-br ${playerColor(cell)}
                          shadow-lg ${playerShadow(cell)}
                          ${winCell ? "animate-pulse ring-4 ring-white/80" : ""}
                          transition-all duration-300
                        `}
                      >
                        {/* Shine effect */}
                        <div className="absolute top-[6px] left-[8px] h-[30%] w-[40%] rounded-full bg-white/30 blur-[2px]" />
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Falling discs overlay */}
          {fallingDiscs.map((disc) => {
            const targetTop = disc.targetRow * (CELL_SIZE + GAP);
            const startTop = -(CELL_SIZE + GAP);
            const distance = disc.targetRow + 1;
            const duration = 150 + distance * 60;

            return (
              <div
                key={disc.id}
                className="absolute pointer-events-none"
                style={{
                  left: disc.col * (CELL_SIZE + GAP) + 12,
                  width: CELL_SIZE,
                  height: CELL_SIZE,
                  top: 12,
                  animation: `discFall-${disc.id} ${duration}ms cubic-bezier(0.34, 0, 0.84, 0.54) forwards`,
                }}
              >
                <style>{`
                  @keyframes discFall-${disc.id} {
                    0% { transform: translateY(${startTop}px); }
                    70% { transform: translateY(${targetTop}px); }
                    80% { transform: translateY(${targetTop - 8}px); }
                    90% { transform: translateY(${targetTop}px); }
                    95% { transform: translateY(${targetTop - 3}px); }
                    100% { transform: translateY(${targetTop}px); }
                  }
                `}</style>
                <div
                  className={`
                    w-full h-full rounded-full bg-gradient-to-br ${playerColor(disc.player)}
                    shadow-lg ${playerShadow(disc.player)}
                  `}
                  style={{ margin: 4, width: CELL_SIZE - 8, height: CELL_SIZE - 8 }}
                >
                  <div className="absolute top-[10px] left-[12px] h-[30%] w-[40%] rounded-full bg-white/30 blur-[2px]" />
                </div>
              </div>
            );
          })}

          {/* Board overlay border effects */}
          <div className="pointer-events-none absolute inset-0 rounded-2xl ring-2 ring-inset ring-white/10" />
        </div>

        {/* Column numbers */}
        <div className="flex gap-[8px] mt-2 px-[12px]">
          {Array.from({ length: COLS }, (_, col) => (
            <div
              key={col}
              className="flex justify-center text-blue-300/40 text-xs font-mono"
              style={{ width: CELL_SIZE }}
            >
              {col + 1}
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <div className="mt-6 flex gap-4">
        <button
          onClick={resetGame}
          className="rounded-xl bg-gradient-to-r from-blue-500 to-indigo-600 px-6 py-2.5 font-bold text-white shadow-lg shadow-blue-500/30 hover:from-blue-400 hover:to-indigo-500 active:scale-95 transition-all duration-150 cursor-pointer"
        >
          New Game
        </button>
        <button
          onClick={() => {
            resetGame();
            setScores({ player1: 0, player2: 0 });
          }}
          className="rounded-xl bg-white/10 px-6 py-2.5 font-bold text-white/70 hover:bg-white/20 hover:text-white active:scale-95 transition-all duration-150 cursor-pointer"
        >
          Reset Scores
        </button>
      </div>

      {/* Instructions */}
      <p className="mt-4 text-blue-300/30 text-sm">
        Click a column or press 1-7 to drop · R to restart
      </p>
    </div>
  );
}
