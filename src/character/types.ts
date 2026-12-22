export type RenderMode = 'hybrid' | 'vector';

export type AnimationMode = 'idle' | 'roar' | 'burst';

export type BackdropMode = 'td-stage' | 'checker' | 'parchment' | 'night';

export type PaletteId = 'orochi' | 'crimson' | 'jade' | 'obsidian';

export type SidebarTab = 'layers' | 'customize' | 'guide';

export type LayerKey =
  | 'shadow'
  | 'aura'
  | 'dragons'
  | 'body'
  | 'hairHorns'
  | 'rim'
  | 'highlights';

export interface CharacterPalette {
  id: PaletteId;
  name: string;
  subtitle: string;
  ink: string;
  rim: string;
  skin: string;
  skinShadow: string;
  hairLight: string;
  hairDark: string;
  hairShadow: string;
  hornBase: string;
  hornTip: string;
  furBase: string;
  furHighlight: string;
  robeBase: string;
  robeShadow: string;
  tunicDark: string;
  sash: string;
  gold: string;
  goldBright: string;
  lanternCore: string;
  lanternRib: string;
  dragonBody: string;
  dragonShadow: string;
  dragonManeDark: string;
  dragonCrest: string;
  dragonMouth: string;
  dragonEye: string;
  vortexCore: string;
  vortexMid: string;
  windArc: string;
  sunDisc: string;
  wisp: string;
  tileGlow: string;
  tileDash: string;
}

export interface LayerDefinition {
  key: LayerKey;
  step: number;
  title: string;
  role: string;
  tip: string;
}

export interface StudioConfig {
  renderMode: RenderMode;
  paletteId: PaletteId;
  animation: AnimationMode;
  backdrop: BackdropMode;
  playing: boolean;
  speed: number;
  inkWeight: number;
  rimWidth: number;
  dragonCount: 0 | 1 | 2 | 3;
  showTile: boolean;
  exploded: boolean;
  zoom: number;
  buildStep: number;
  layers: Record<LayerKey, boolean>;
}

export interface DragonPose {
  tx: number;
  ty: number;
  rot: number;
  jawAngle: number;
  scale: number;
  maneWave: number;
}

export interface CharacterFramePose {
  heroY: number;
  heroTilt: number;
  heroScaleX: number;
  heroScaleY: number;
  coatSway: number;
  hairSway: number;
  tailSway: number;
  lanternSwing: number;
  vortexAngle: number;
  windOuterAngle: number;
  windInnerAngle: number;
  orbAngle: number;
  orbScale: number;
  wispPhase: number;
  auraPulse: number;
  shadowScale: number;
  shadowOpacity: number;
  burstFlash: number;
  dragons: {
    top: DragonPose;
    left: DragonPose;
    right: DragonPose;
  };
}
