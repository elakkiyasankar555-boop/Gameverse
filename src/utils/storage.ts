import { GameId } from '../types/game';

const HIGH_SCORES_KEY = 'gameverse_high_scores_v1';
const AUDIO_PREFS_KEY = 'gameverse_audio_prefs_v1';

export type HighScoreMap = Record<GameId, number>;

const DEFAULT_SCORES: HighScoreMap = {
  snake: 0,
  tictactoe: 0,
  rps: 0,
  memory: 0,
  puzzle: 0,
  flappy: 0,
  racing: 0,
  bubble: 0,
};

export function loadHighScores(): HighScoreMap {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return { ...DEFAULT_SCORES };
    const parsed = JSON.parse(raw) as Partial<HighScoreMap>;
    return { ...DEFAULT_SCORES, ...parsed };
  } catch {
    return { ...DEFAULT_SCORES };
  }
}

export function saveHighScore(gameId: GameId, score: number): HighScoreMap {
  const current = loadHighScores();
  if (score > (current[gameId] || 0)) {
    current[gameId] = score;
    try {
      localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(current));
    } catch {
      // Ignore storage quota errors
    }
  }
  return current;
}

export interface AudioPrefs {
  sfxMuted: boolean;
  musicMuted: boolean;
}

export function loadAudioPrefs(): AudioPrefs {
  try {
    const raw = localStorage.getItem(AUDIO_PREFS_KEY);
    if (!raw) return { sfxMuted: false, musicMuted: false };
    const parsed = JSON.parse(raw) as Partial<AudioPrefs>;
    return {
      sfxMuted: Boolean(parsed.sfxMuted),
      musicMuted: Boolean(parsed.musicMuted),
    };
  } catch {
    return { sfxMuted: false, musicMuted: false };
  }
}

export function saveAudioPrefs(prefs: AudioPrefs): void {
  try {
    localStorage.setItem(AUDIO_PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}
