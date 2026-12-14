export type GameId =
  | 'snake'
  | 'tictactoe'
  | 'rps'
  | 'memory'
  | 'puzzle'
  | 'flappy'
  | 'racing'
  | 'bubble';

export type GameCategory = 'All' | 'Arcade' | 'Strategy' | 'Puzzle' | 'Racing';

export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface GameMetadata {
  id: GameId;
  title: string;
  subtitle: string;
  category: Exclude<GameCategory, 'All'>;
  players: string;
  controlsHint: string;
  description: string;
  coverImage?: string;
  scoreLabel: string;
  featured?: boolean;
}

export interface GameProps {
  onExit: () => void;
  highScore: number;
  onUpdateHighScore: (score: number) => void;
}
