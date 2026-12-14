import { GameMetadata } from '../types/game';

export const GAMES: GameMetadata[] = [
  {
    id: 'snake',
    title: 'Cyber Viper',
    subtitle: 'Classic Snake Recharged',
    category: 'Arcade',
    players: '1 Player',
    controlsHint: 'Arrows / WASD or Touch Pad',
    description:
      'Steer your neon cyber-serpent across the grid, harvest energy cores to grow longer, and survive rising speeds without hitting walls or your own tail.',
    coverImage: '/src/assets/images/cover_cyber_snake_1796966188023.jpg',
    scoreLabel: 'Score',
    featured: true,
  },
  {
    id: 'racing',
    title: 'Velocity Overdrive',
    subtitle: 'Neon Highway Racer',
    category: 'Racing',
    players: '1 Player',
    controlsHint: 'Left / Right Arrows or Steer Buttons',
    description:
      'Thread through midnight highway traffic at blistering speeds, collect nitro cells for bonus points, and push your reflexes to the limit.',
    coverImage: '/src/assets/images/cover_velocity_racing_1796966188037.jpg',
    scoreLabel: 'Score',
  },
  {
    id: 'flappy',
    title: 'Sky Cyberwing',
    subtitle: 'Flappy Drone Arcade',
    category: 'Arcade',
    players: '1 Player',
    controlsHint: 'Space / Click / Tap to Thrust',
    description:
      'Pilot an agile cybernetic drone through tight energy pylons above a midnight skyline. One mistimed thrust ends the run.',
    coverImage: '/src/assets/images/cover_sky_cyberwing_1796966187351.jpg',
    scoreLabel: 'Score',
  },
  {
    id: 'bubble',
    title: 'Orbital Pop',
    subtitle: 'Precision Bubble Shooter',
    category: 'Arcade',
    players: '1 Player',
    controlsHint: 'Aim & Click / Tap to Fire',
    description:
      'Bank shots off neon chamber walls to link three or more matching energy spheres and trigger chain-reaction drops before the ceiling closes in.',
    coverImage: '/src/assets/images/cover_orbital_bubble_1796966187950.jpg',
    scoreLabel: 'Score',
  },
  {
    id: 'memory',
    title: 'Holo Match',
    subtitle: 'Memory Card Matrix',
    category: 'Puzzle',
    players: '1 Player',
    controlsHint: 'Click / Tap Cards to Flip',
    description:
      'Flip holographic cards to pair matching cyber emblems in the fewest moves and fastest time to lock in combo multipliers.',
    coverImage: '/src/assets/images/cover_holo_memory_1796966189919.jpg',
    scoreLabel: 'Score',
  },
  {
    id: 'tictactoe',
    title: 'Neon Grid XO',
    subtitle: 'Tactical Tic Tac Toe',
    category: 'Strategy',
    players: '1-2 Players',
    controlsHint: 'Click / Tap Grid Cells',
    description:
      'Outsmart an adaptive AI tactician or challenge a friend locally in fast-paced rounds on a glowing 3x3 arena.',
    coverImage: '/src/assets/images/cover_neon_tictactoe_1796966189334.jpg',
    scoreLabel: 'Score',
  },
  {
    id: 'rps',
    title: 'Pulse Clash',
    subtitle: 'Rock Paper Scissors',
    category: 'Strategy',
    players: '1 Player vs AI',
    controlsHint: 'Select Strike or Keys 1 / 2 / 3',
    description:
      'Read the arena momentum and win Best-of-5 duels or build an endless victory streak against the synthetic challenger.',
    scoreLabel: 'Score',
  },
  {
    id: 'puzzle',
    title: '15-Slide Matrix',
    subtitle: 'Number Sliding Puzzle',
    category: 'Puzzle',
    players: '1 Player',
    controlsHint: 'Click Tiles or Arrow Keys',
    description:
      'Slide numbered energy tiles into sequential order 1 through 15 with minimal moves and razor-sharp spatial planning.',
    scoreLabel: 'Score',
  },
];
