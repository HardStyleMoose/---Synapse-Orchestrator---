export interface Point {
  x: number;
  y: number;
}

export interface Costume {
  model: 'human' | 'robot' | 'suit' | 'engineer' | 'casual' | 'scientist';
  hue: number;
}

export interface TokenUsage {
  input: number;
  output: number;
  cacheWrite: number;
  cacheRead: number;
}

export interface Agent {
  id: string;
  name: string;
  role: 'core' | 'coder' | 'reasoner' | 'security' | 'pet' | 'sub' | 'user';
  pos: Point;
  targetPos: Point | null;
  state: 'idle' | 'walking' | 'working' | 'resting' | 'panic' | 'thinking' | 'typing' | 'reading';
  color: string;
  spriteIndex: number;
  path: Point[];
  activity: string;
  energy: number;
  tasksCompleted: number;
  description?: string;
  assignedSeatId?: string;
  costume?: Costume;
  tokens?: TokenUsage;
  parentId?: string; // For sub-agents
  mood?: 'happy' | 'stressed' | 'error' | null;
}

export interface Seat {
  id: string;
  pos: Point;
  occupiedBy?: string;
  type: 'chair' | 'sofa';
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
  progress: number;
}

export const INITIAL_ACHIEVEMENTS: Achievement[] = [
  { id: 'first_node', title: 'First Node', description: 'Establish your first neural link.', unlocked: false, icon: '🛰️', progress: 0 },
  { id: 'team_player', title: 'Team Player', description: 'Run 3+ agents simultaneously.', unlocked: false, icon: '🤝', progress: 0 },
  { id: 'token_millionaire', title: 'Token Millionaire', description: 'Transmit 1,000,000 tokens.', unlocked: false, icon: '💎', progress: 0 },
  { id: 'architect', title: 'Architect', description: 'Customize your office layout.', unlocked: false, icon: '🏗️', progress: 0 },
  { id: 'decorator', title: 'Decorator', description: 'Place 20+ pieces of hardware.', unlocked: false, icon: '🎨', progress: 0 },
  { id: 'pet_owner', title: 'Pet Owner', description: 'Adopt 5 office pets.', unlocked: false, icon: '🐾', progress: 0 },
  { id: 'power_user', title: 'Power User', description: 'Complete 100 neural tasks.', unlocked: false, icon: '⚡', progress: 0 },
  { id: 'fashionista', title: 'Fashionista', description: 'Change 5 agent costumes.', unlocked: false, icon: '👔', progress: 0 },
];
