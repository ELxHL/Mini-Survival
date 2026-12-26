import type { AssetPropId } from './assetManifest';
import { renderPixelGridToDataUrl } from './pixelSprites';

/**
 * Hand-crafted original medieval pixel-art map props (all 30 AssetPropId entries)
 * + animated frames for windmill, campfire, and lanternPost + pixel tower pad.
 *
 * Strictly shares the warm dark ink outline (#251b18), muted medieval fantasy palette,
 * crisp hard square pixels, uniform grid, and zero anti-aliasing / mixels matching
 * the user's 3 pixel-art towers, 3 pixel-art heroes, and 4 animated pixel-art enemies.
 */

export interface PixelPropSpec {
  width: number;
  height: number;
  fps?: number;
  palette: Record<string, string>;
  frames: string[][];
}

const P: Record<string, string> = {
  k: '#251b18', // dark warm ink outline
  // Foliage (oak / pine / grass)
  g: '#2e522d', // deep forest shadow
  G: '#437338', // mid foliage green
  l: '#6c9c4a', // sunlit moss green
  L: '#9cc260', // warm leaf highlight
  // Pine / teal conifer
  p: '#1e4238', // deep pine
  P: '#2e6650', // mid pine
  t: '#4d8c6a', // bright pine
  T: '#7ab088', // pine highlight
  // Bark / warm timber / thatch
  b: '#3f281b', // deep bark
  B: '#6b4528', // warm wood
  w: '#96683c', // lit plank
  W: '#c4945a', // sunlit timber
  // Stone / slate / iron
  s: '#3b3c42', // dark stone shadow
  S: '#616066', // mid slate stone
  c: '#8d8882', // warm cobble
  C: '#bdb5a6', // sunlit stone
  // Blossom pink
  r: '#8c3b56', // deep petal
  R: '#c96280', // mid blossom
  q: '#e89bb0', // light blossom
  Q: '#f7d4de', // highlight petal
  // Autumn gold / amber / pumpkin
  a: '#6e3018', // deep russet
  A: '#a84f22', // warm orange-brown
  o: '#d47c2a', // amber autumn
  O: '#f0b848', // sunlit gold
  // Snow / white / ice
  i: '#7b93ab', // snow shadow
  I: '#b6cce0', // pale blue snow
  h: '#ebf2f7', // crisp snow white
  // Red / mushroom / tent
  m: '#6e2228', // deep crimson
  M: '#a8343c', // medieval red
  d: '#d45c54', // warm red highlight
  // Water / crystal / arcane
  u: '#244d63', // deep pond
  U: '#3d7c94', // mid water
  v: '#68b2c4', // water sheen
  V: '#b8ecf5', // bright sparkle
  // Purple crystal / arcane
  x: '#4b3b66', // deep violet
  X: '#765e9e', // mid violet
  y: '#a68fd0', // bright violet
  // Hay / warm cream
  e: '#7c6228', // hay shadow
  E: '#b5923c', // hay mid
  f: '#dec060', // hay light
  // Glow / flame
  z: '#fff3b0', // flame/lantern core
  // Willow swamp olive
  n: '#353d28', // willow shadow
  N: '#546138', // willow mid
  j: '#78874e', // willow tip
  // Lava rock glow
  F: '#e85e2a', // ember orange
};

export const PIXEL_PROP_SPECS: Record<AssetPropId, PixelPropSpec> = {
  // 1. Lush Layered Oak Tree (28x30)
  treeOak: {
    width: 28,
    height: 30,
    palette: P,
    frames: [
      [
        '............................',
        '..........kkkkkkkk..........',
        '........kkLLLLLLLLkk........',
        '.......kLLLLllLLLLLLk.......',
        '.....kkLLllllGGllllLLkk.....',
        '....kLLLlllGGGGGGlllLLLk....',
        '...kLLllGGGGLLLLGGGGllGGk...',
        '..kLLllGGGLLLLLLLLGGGgGGGk..',
        '..kLllGGGGLLllllLLGGGGggGk..',
        '.kLLlGGGGGGllGGllGGGGGGggGk.',
        '.kLlGGGGGGGGGGGGGGGGGGGGggk.',
        '.kLGGGGLLGGGGGGGGGGllGGGggk.',
        '.kGGGGLLLLGGGGGGGGLLLLGGggk.',
        '.kGGGllGGllGGGGGGllGGllGggk.',
        '.kGGGGGGGGGGggggGGGGGGGGggk.',
        '..kGGGggGGGGggggGGGGggGGGk..',
        '..kggGGGGggggggggggGGGGggk..',
        '...kggggggggggggggggggggk...',
        '....kkkkggggggggggggkkkk....',
        '........kkkkggggkkkk........',
        '..........kbbBwwBk..........',
        '..........kbBBwBbk..........',
        '..........kbbBBwbk..........',
        '...........kbBBbk...........',
        '...........kbBBbk...........',
        '..........kbbBBbbk..........',
        '.........kbbBwwBbbk.........',
        '........kbbBbbbbBbbk........',
        '.......kkkkbbbbbbkkkk.......',
        '............................',
      ],
    ],
  },

  // 2. Layered Sakura Blossom Tree (28x30)
  treeBlossom: {
    width: 28,
    height: 30,
    palette: P,
    frames: [
      [
        '............................',
        '..........kkkkkkkk..........',
        '........kkQQQQQQQQkk........',
        '.......kQQQQqqQQQQQQk.......',
        '.....kkQQqqqqRRqqqqQQkk.....',
        '....kQQQqqqRRRRRRqqqQQQk....',
        '...kQQqqRRRRQQQQRRRRqqRRk...',
        '..kQQqqRRRQQQQQQQQRRRrRRRk..',
        '..kQqqRRRRQQqqqqQQRRRRrrRk..',
        '.kQQqRRRRRRqqRRqqRRRRRRrrRk.',
        '.kQqRRRRRRRRRRRRRRRRRRRRrrk.',
        '.kQRRRRQQRRRRRRRRRRqqRRRrrk.',
        '.kRRRRQQQQRRRRRRRRQQQQRRrrk.',
        '.kRRRqqRRqqRRRRRRqqRRqqRrrk.',
        '.kRRRRRRRRRRrrrrRRRRRRRRrrk.',
        '..kRRRrrRRRRrrrrRRRRrrRRRk..',
        '..krrRRRRrrrrrrrrrrRRRRrrk..',
        '...krrrrrrrrrrrrrrrrrrrrk...',
        '....kkkkrrrrrrrrrrrrkkkk....',
        '........kkkkrrrrkkkk........',
        '..........kbbBwwBk..........',
        '..........kbBBwBbk..........',
        '..........kbbBBwbk..........',
        '...........kbBBbk...........',
        '...........kbBBbk...........',
        '..........kbbBBbbk..........',
        '.........kbbBwwBbbk.........',
        '........kbbBbbbbBbbk........',
        '.......kkkkbbbbbbkkkk.......',
        '............................',
      ],
    ],
  },

  // 3. Tall Layered Pine Tree (24x30)
  treePine: {
    width: 24,
    height: 30,
    palette: P,
    frames: [
      [
        '........................',
        '...........kk...........',
        '..........kTTk..........',
        '.........kTttTk.........',
        '........kTttPPtk........',
        '.......kttPPPPppk.......',
        '........kkpPPpkk........',
        '.......kTTtPPtppk.......',
        '......kTttPPPPpppk......',
        '.....kttPPPPPPPPppk.....',
        '....kttPPPpPPpPPPppk....',
        '.....kkkppPPPPppkkk.....',
        '.....kTTtPPPPPPtppk.....',
        '....kTttPPPPPPPPpppk....',
        '...kttPPPPtPPtPPPPppk...',
        '..kttPPPPPPPPPPPPPPppk..',
        '...kkkppPPPPPPPPppkkk...',
        '....kTTttPPPPPPppptk....',
        '...kTttPPPPPPPPPPpppk...',
        '..kttPPPPPPPPPPPPPPppk..',
        '.kttPPPPpPPPPPPpPPPPppk.',
        '.kppppppppppppppppppppk.',
        '..kkkkkkkppppppkkkkkkk..',
        '.........kbwwbk.........',
        '.........kbBBbk.........',
        '.........kbBBbk.........',
        '........kbbBBbbk........',
        '.......kkkbbbbkkk.......',
        '........kkkkkkkk........',
        '........................',
      ],
    ],
  },

  // 4. Layered Snow Pine (24x30)
  snowPine: {
    width: 24,
    height: 30,
    palette: P,
    frames: [
      [
        '........................',
        '...........kk...........',
        '..........khhk..........',
        '.........khIIhk.........',
        '........khIIPPhk........',
        '.......khIIPPPihk.......',
        '........kkpPPpkk........',
        '.......khhIPPtpik.......',
        '......khIIPPPPiihk......',
        '.....khIPPPPPPPpIhk.....',
        '....khIPPPpPPpPPpIhk....',
        '.....kkkppPPPPppkkk.....',
        '.....khhIPPPPPPIpik.....',
        '....khIIPPPPPPPPiihk....',
        '...khIPPPPtPPtPPPpIhk...',
        '..khIPPPPPPPPPPPPPpIhk..',
        '...kkkiiPPPPPPPPiikkk...',
        '....khhIIPPPPPPiiIhk....',
        '...khIIPPPPPPPPPPiihk...',
        '..khIPPPPPPPPPPPPPpIhk..',
        '.khIPPPPpPPPPPPpPPPpIhk.',
        '.kIIppppppppppppppppIIk.',
        '..kkkkkkkiiiiiikkkkkkk..',
        '.........kbwwbk.........',
        '.........kbBBbk.........',
        '.........kbBBbk.........',
        '........kbbBBbbk........',
        '.......kkkbbbbkkk.......',
        '........kkkkkkkk........',
        '........................',
      ],
    ],
  },

  // 5. Lush Autumn Maple Tree (28x30)
  autumnTree: {
    width: 28,
    height: 30,
    palette: P,
    frames: [
      [
        '............................',
        '..........kkkkkkkk..........',
        '........kkOOOOOOOOkk........',
        '.......kOOOOooOOOOOOk.......',
        '.....kkOOooooAAooooOOkk.....',
        '....kOOOoooAAAAAAoooOOOk....',
        '...kOOooAAAAOOOOAAAAooAAk...',
        '..kOOooAAAOOOOOOOOAAAaAAAk..',
        '..kOooAAAAOOooooOOAAAAaaAk..',
        '.kOOoAAAAAAooAAooAAAAAAaaAk.',
        '.kOoAAAAAAAAAAAAAAAAAAAAaak.',
        '.kOAAAAOOAAAAAAAAAAooAAAaak.',
        '.kAAAAOOOOAAAAAAAAOOOOAAaak.',
        '.kAAAooAAooAAAAAAooAAooAaak.',
        '.kAAAAAAAAAAaaaaAAAAAAAAaak.',
        '..kAAAaaAAAAaaaaAAAAaaAAAk..',
        '..kaaAAAAaaaaaaaaaaAAAAaak..',
        '...kaaaaaaaaaaaaaaaaaaaak...',
        '....kkkkaaaaaaaaaaaakkkk....',
        '........kkkkaaaakkkk........',
        '..........kbbBwwBk..........',
        '..........kbBBwBbk..........',
        '..........kbbBBwbk..........',
        '...........kbBBbk...........',
        '...........kbBBbk...........',
        '..........kbbBBbbk..........',
        '.........kbbBwwBbbk.........',
        '........kbbBbbbbBbbk........',
        '.......kkkkbbbbbbkkkk.......',
        '............................',
      ],
    ],
  },

  // 6. Gnarled Swamp Willow (28x30)
  swampWillow: {
    width: 28,
    height: 30,
    palette: P,
    frames: [
      [
        '............................',
        '.........kkkkkkkkkk.........',
        '.......kkjjjjjjjjjjkk.......',
        '.....kkjjjNNjjjjNNjjjkk.....',
        '....kjjjNNNNNNNNNNNNjjjk....',
        '...kjjNNNNjjNNNNNNjjNNnjk...',
        '..kjjNNNNNNNNNNNNNNNNnnnjk..',
        '..kjNnNNNNnNNNNNNNNnNnNnnk..',
        '.kjNnNnNnjNNNNNNNNnnNnNnnnk.',
        '.kjnNnjNnnjNNNNNNnjnnjNnjnk.',
        '.knknjNnnjNkNNNNkNnjnnjNknk.',
        '.knknjNnnjNkBwwBkNnjnnjNknk.',
        '.k.knjNnnkNjBBBBjkNnjnkn..k.',
        '...kn.jnnkNkbBBbkNnknjk.....',
        '...kN.jn.k.kbBBbk.kNnjk.....',
        '...kn.j..k.kbBBbk.k.njk.....',
        '....k.k....kbBBbk...k.k.....',
        '...........kbBBbk...........',
        '...........kbBBbk...........',
        '..........kbbBBbbk..........',
        '..........kbbBwBbk..........',
        '..........kbbBBwbk..........',
        '...........kbBBbk...........',
        '...........kbBBbk...........',
        '..........kbbBBbbk..........',
        '.........kbbBwwBbbk.........',
        '........kbbBbbbbBbbk........',
        '........kbbbBBBBbbbk........',
        '.......kkkkbbbbbbkkkk.......',
        '............................',
      ],
    ],
  },

  // 7. Desert Saguaro Cactus (20x24)
  cactusSaguaro: {
    width: 20,
    height: 24,
    palette: P,
    frames: [
      [
        '....................',
        '........kkkk........',
        '.......kLllGk.......',
        '.......kLlGGk.......',
        '..kkk..kLlGGk..kkk..',
        '.kLllk.kLlGGk.kLGgk.',
        '.kLGGk.klGGGk.kLGgk.',
        '.kLGGk.kLlGGk.klGgk.',
        '.kLGGk.kLlGGk.kLGgk.',
        '.kLGGkkkLlGGkkkGGgk.',
        '.kLGGGGGGGGGGGGGGgk.',
        '..kllGGGGGGGGGGggk..',
        '...kkkklGGGGkkkkk...',
        '.......kLlGGk.......',
        '.......kLlGGk.......',
        '.......kLlGGk.......',
        '.......kLlGGk.......',
        '.......kLlGgk.......',
        '.......kGGggk.......',
        '.......kGGggk.......',
        '.......kggggk.......',
        '......kkkkkkkk......',
        '....................',
        '....................',
      ],
    ],
  },

  // 8. Mossy Oak Log Stump (16x14) — clean natural wood rings & bark roots
  logStump: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '................',
        '................',
        '....kkkkkkkk....',
        '..kkWWWWWWWWkk..',
        '.kWwwBBwwBBwwWk.',
        '.kWwBWwWWwWBwWk.',
        '.kBwwWWwwWWwwBk.',
        '.kbbBBBBBBBBbbk.',
        '.kbBwbBBwbBBbBk.',
        'kbbBwBbBbBwBbbBk',
        'klkbbbbbbbbbbklk',
        '..kkkkkkkkkkkk..',
        '................',
      ],
    ],
  },

  // 9. Daisy Bush (16x12)
  bushDaisy: {
    width: 16,
    height: 12,
    palette: P,
    frames: [
      [
        '................',
        '.....kkkkkk.....',
        '...kkLLGGLLkk...',
        '..kLGGhGGhGGLk..',
        '.kLGGhOhGGhOglk.',
        '.kGGGGhGGhGGGGk.',
        '.kggGGGGGhhGGgk.',
        '.kgGggGGhOhGggk.',
        '..kggGGgGhGGgk..',
        '...kkkggggkkk...',
        '................',
        '................',
      ],
    ],
  },

  // 10. Wild Flowers Tuft (14x10)
  flowersTuft: {
    width: 14,
    height: 10,
    palette: P,
    frames: [
      [
        '..............',
        '...k...k..k...',
        '..kQk.kOk.kdk.',
        '...k...k...k..',
        '..kGk.kGk.kGk.',
        '.klGlklGLkGLlk',
        '.kGGGGGGGGGGgk',
        '..kkgggggggkk.',
        '..............',
        '..............',
      ],
    ],
  },

  // 11. Mossy Shrub & Stones (16x12)
  shrubStones: {
    width: 16,
    height: 12,
    palette: P,
    frames: [
      [
        '................',
        '................',
        '....kkkk........',
        '...kCCcckk......',
        '..kCcSSsGGLkk...',
        '..kSSssGGhGGLk..',
        '.kCCccgGGGGGGgk.',
        '.kCccssGGGGgggk.',
        '..ksssgggGGggk..',
        '...kkkkkkkkkk...',
        '................',
        '................',
      ],
    ],
  },

  // 12. Ferns & Reeds (16x14)
  fernsReeds: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '....k.....k.....',
        '...kLk...kTk....',
        '..kLlk..kTtk..k.',
        '..kGlk..kPtk.kLk',
        '.kGGk..kPPtkkLlk',
        '.klGk.kGPpPkGLlk',
        '..kGGkkGGGpkkGk.',
        '...kGGGGGGGGgk..',
        '...kgggGGggggk..',
        '....kkkggkkkk...',
        '................',
        '................',
        '................',
      ],
    ],
  },

  // 13. Red Mushrooms Cluster (16x14)
  mushrooms: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '.....kkkkkk.....',
        '...kkdMMMMdkk...',
        '..kdMhMMMMhMdk..',
        '..kMMMMdhMMMMk..',
        '..kmMMhMMMdMmk..',
        '...kkkkkkkkkk...',
        '....kCCcck..kk..',
        '..kkkCccckkdMdk.',
        '.kMMdkCCckkhMdk.',
        '.kMdhkCCckkkkkk.',
        '.kkkkkccckkcck..',
        '..kcckkkk..kkk..',
        '................',
      ],
    ],
  },

  // 14. Cottage Hut (20x20)
  cottageHut: {
    width: 20,
    height: 20,
    palette: P,
    frames: [
      [
        '....................',
        '.........kk.........',
        '.......kkffkk.......',
        '.....kkffEEffkk.....',
        '...kkffEEffEEffkk...',
        '..kffEEffEEffEEffk..',
        '.kEEeeEEeeEEeeEEeek.',
        '.kkkkkkkkkkkkkkkkkk.',
        '..kCccCCCCCCCCccCk..',
        '..kCcCkkCCCCkkCcCk..',
        '..kCCkVzkCCkVzkCCk..',
        '..kCCkUUkCCkUUkCCk..',
        '..kCCkkkkCCkkkkCCk..',
        '..kCCCCkBwwBkCCCCk..',
        '..kCCCCkbBWBkCCCCk..',
        '..kCCCCkbBBbkCCCCk..',
        '..kccCCkbBBbkCCcck..',
        '..ksssskbbbbkssssk..',
        '..kkkkkkkkkkkkkkkk..',
        '....................',
      ],
    ],
  },

  // 15. Windmill (20x24, 2 animated spinning sail frames!)
  windmill: {
    width: 20,
    height: 24,
    fps: 2,
    palette: P,
    frames: [
      [
        '........kkkk........',
        '.......kBffBk.......',
        '.......kBWfBk.......',
        '.......kBffBk.......',
        '.......kBWWBk.......',
        '.......kBBWBk.......',
        'kkkkkk..kBBk..kkkkkk',
        'kfEEfBkkkoOkkkBfEEfk',
        'kfWWfBBBBkBkkkBfWWfk',
        'kkkkkk..kCCk..kkkkkk',
        '.......kcCCck.......',
        '......kcCCCCck......',
        '......kCCkkCCk......',
        '......kCkVzkCk......',
        '.....kcCkUUkCck.....',
        '.....kCCCkkCCCk.....',
        '.....kCCCCCCCCk.....',
        '....kCCCkwwkCCCk....',
        '....kCCCkBBkCCCk....',
        '....kcccKbbKccck....'.replace(/K/g, 'k'),
        '....kssskbbksssk....',
        '....kkkkkkkkkkkk....',
        '....................',
        '....................',
      ],
      [
        '..kkk..........kkk..',
        '.kfEBk........kBEfk.',
        '.kWEEBk......kBEEWk.',
        '..kWEEBk.kk.kBEEWk..',
        '...kWEEkBffBkEEWk...',
        '....kWWBkoOkBWWk....',
        '.....kWBkBBkBWk.....',
        '......kkCkkCkk......',
        '.....kCckBBkcCk.....',
        '....kWWBkoOkBWWk....',
        '...kWEEkBffBkEEWk...',
        '..kWEEBk.kk.kBEEWk..',
        '.kWEEBk.kCCk.kBEEWk.',
        '.kfEBk.kCkkCk.kBEfk.',
        '..kkk..kCkzkC..kkk..',
        '......kcCkUkCck.....',
        '.....kCCCkkCCCk.....',
        '....kCCCkwwkCCCk....',
        '....kCCCkBBkCCCk....',
        '....kccckbbkccck....',
        '....kssskbbksssk....',
        '....kkkkkkkkkkkk....',
        '....................',
        '....................',
      ],
    ],
  },

  // 16. Wishing Well (16x18)
  wishingWell: {
    width: 16,
    height: 18,
    palette: P,
    frames: [
      [
        '................',
        '.......kk.......',
        '.....kkmmkk.....',
        '...kkMMddMMkk...',
        '..kMMddMMddMMk..',
        '.kmmMMmmmmMMmmk.',
        '.kkkkkkkkkkkkkk.',
        '..kBk..kk..kBk..',
        '..kBk.kSSk.kBk..',
        '..kBk.kUUk.kBk..',
        '..kBk.kSSk.kBk..',
        '.kkBkkkcckkkBkk.',
        '.kCcCCCCCCccCCk.',
        '.kCCccCCccCCcCk.',
        '.kSsSSSSSSSsSSk.',
        '.kssssssssssssk.',
        '..kkkkkkkkkkkk..',
        '................',
      ],
    ],
  },

  // 17. Haystack (16x14)
  haystack: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '......kkkk......',
        '....kkffffkk....',
        '...kfEffEfffk...',
        '..kfEEffEEffEk..',
        '..kEEffEEffEEk..',
        '.kEEeeEEeeEEeEk.',
        '.kEEfEEeeEEfEEk.',
        '.keeeeEEeeeeeek.',
        '.keeEEeeeeEEeek.',
        '..keeeeeeeeeek..',
        '...kkkkkkkkkk...',
        '................',
        '................',
      ],
    ],
  },

  // 18. Pumpkin Patch (18x12)
  pumpkinPatch: {
    width: 18,
    height: 12,
    palette: P,
    frames: [
      [
        '..................',
        '....k........k....',
        '..kkGk.kkkk.kGk...',
        '.kOoOAkoOOokOoOk..',
        '.koOAokOaoOkoOAk..',
        '.kAAaAkoAAokAAak..',
        '..kkkk.kkkk.kkkk..',
        '.klGGklGGGGklGGk..',
        '..kggkggGGggkggk..',
        '...kkkkkkkkkkkk...',
        '..................',
        '..................',
      ],
    ],
  },

  // 19. Scout Tent (20x16)
  scoutTent: {
    width: 20,
    height: 16,
    palette: P,
    frames: [
      [
        '....................',
        '.........kk.........',
        '........kCCk........',
        '.......kCccCk.......',
        '......kCCMMcCk......',
        '.....kCCCMMMcCk.....',
        '....kCCCCMMMccCk....',
        '...kCCcCCMMMcccCk...',
        '..kCCcCCCkbbkcccCk..',
        '.kCCccCCkbBBbkcccCk.',
        '.kCcccCCkbBBbkcccck.',
        '.kccccCkkbBBbkkccck.',
        '.ksssCCkbbbbbbksssk.',
        '..kkkkkkkkkkkkkkkk..',
        '....................',
        '....................',
      ],
    ],
  },

  // 20. Campfire (16x12, 2 animated flickering flame frames!)
  campfire: {
    width: 16,
    height: 12,
    fps: 5,
    palette: P,
    frames: [
      [
        '................',
        '.......k........',
        '......kOk.......',
        '.....kOzoOk.....',
        '....kAoOzOAok...',
        '....kAoOOoAok...',
        '..kkkkaAAAakkkk.',
        '.kBwwBkkkkkBwwBk',
        '.kbBBBBkkBBBBbbk',
        '..ksskkkkkksssk.',
        '...kkkkkkkkkk...',
        '................',
      ],
      [
        '................',
        '........k.......',
        '.......kOk......',
        '.....kOozOk.....',
        '....kAoOzOAok...',
        '.....kAoOoak....',
        '..kkkkaAAAakkkk.',
        '.kBwwBkkkkkBwwBk',
        '.kbBBBBkkBBBBbbk',
        '..ksskkkkkksssk.',
        '...kkkkkkkkkk...',
        '................',
      ],
    ],
  },

  // 21. Lantern Post (12x20, 2 warm glowing frames!)
  lanternPost: {
    width: 12,
    height: 20,
    fps: 3,
    palette: P,
    frames: [
      [
        '....kkkk....',
        '...kBwwBk...',
        '...kBkkBk...',
        '...kB..kk...',
        '...kB.kOOk..',
        '...kBkOzzOk.',
        '...kBkOzzOk.',
        '...kB.kOOk..',
        '...kB..kk...',
        '...kB.......',
        '...kB.......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '..kbbBk.....',
        '..ksssk.....',
        '..kkkkk.....',
        '............',
      ],
      [
        '....kkkk....',
        '...kBwwBk...',
        '...kBkkBk...',
        '...kB..kk...',
        '...kB.kzzk..',
        '...kBkzOozk.',
        '...kBkzOozk.',
        '...kB.kzzk..',
        '...kB..kk...',
        '...kB.......',
        '...kB.......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '...kbB......',
        '..kbbBk.....',
        '..ksssk.....',
        '..kkkkk.....',
        '............',
      ],
    ],
  },

  // 22. Signpost & Logs (18x18)
  signpostLogs: {
    width: 18,
    height: 18,
    palette: P,
    frames: [
      [
        '..................',
        '......kkkk........',
        '.....kBwwBk.......',
        '..kkkBWWWWBkkk....',
        '.kWWWWWWWWWWWWk...',
        '.kwwWWWWWWWWwwk...',
        '.kBBBBBBBBBBBBk...',
        '..kkkkkBBkkkkk....',
        '......kBwk........',
        '......kBwk........',
        '......kBwk........',
        '......kbBk..kkkk..',
        '......kbBk.kBwwBk.',
        '.....kbbBkkBWWWWBk',
        '.....kbbBkkBbwWWBk',
        '.....kkkkkkkkkkkkk',
        '..................',
        '..................',
      ],
    ],
  },

  // 23. Wooden Fence (18x14)
  fence: {
    width: 18,
    height: 14,
    palette: P,
    frames: [
      [
        '..................',
        '..kk....kk....kk..',
        '.kWwk..kWwk..kWwk.',
        '.kBwk..kBwk..kBwk.',
        'kBWwWWWWwWWWWwWWBk',
        'kbBBBBBBBBBBBBBBbk',
        '.kBwk..kBwk..kBwk.',
        'kBWwWWWWwWWWWwWWBk',
        'kbBBBBBBBBBBBBBBbk',
        '.kbBk..kbBk..kbBk.',
        '.kbbk..kbbk..kbbk.',
        '.kkkk..kkkk..kkkk.',
        '..................',
        '..................',
      ],
    ],
  },

  // 24. Lily Pond (20x14)
  lilyPond: {
    width: 20,
    height: 14,
    palette: P,
    frames: [
      [
        '....................',
        '.....kkkkkkkkkk.....',
        '...kkccccCCcccckk...',
        '..kcUUUUvUUUUUUUck..',
        '.kcUUUvVUUUUklGUUck.',
        '.kuUUuUUklGUkLGUuuk.',
        '.kuUUkQuklGUkkGUuuk.',
        '.kuUUukUUkkUUUuuuuk.',
        '..kuuuUUUUvVUUuuuk..',
        '...kkuuuuuuuuuukk...',
        '.....kkkkkkkkkk.....',
        '....................',
        '....................',
        '....................',
      ],
    ],
  },

  // 25. Mossy Rock Cluster (16x14)
  rock: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '......kkkkk.....',
        '....kkCCCCCkk...',
        '...kCCcLlCCCCk..',
        '..kCCcLLlCCcSCk.',
        '..kCcSSGGcCSSCk.',
        '.kSSsSSSssSSsSCk',
        '.kSsCCcSSssSSssk',
        '.ksCCccSSssSSssk',
        '..ksssssSSssssk.',
        '...kkkkkkkkkkk..',
        '................',
        '................',
        '................',
      ],
    ],
  },

  // 26. Lava Rock (16x14)
  lavaRock: {
    width: 16,
    height: 14,
    palette: P,
    frames: [
      [
        '................',
        '......kkkkk.....',
        '....kkSSSSSkk...',
        '...kSSsFFsSSSk..',
        '..kSSsFOOFsSSsk.',
        '..kSssSFFSsSSsk.',
        '.kssSSsSSsFFsSsk',
        '.ksSSsFssFOOFssk',
        '.kssSsOFssFFsssk',
        '..ksssssssssssk.',
        '...kkkkkkkkkkk..',
        '................',
        '................',
        '................',
      ],
    ],
  },

  // 27. Crystal Ore Cluster (16x16)
  crystalCluster: {
    width: 16,
    height: 16,
    palette: P,
    frames: [
      [
        '................',
        '.......kk.......',
        '......kVVk......',
        '.....kVvVvk.....',
        '..kk.kvvUvk.kk..',
        '.kyyk.kvuUkkyyk.',
        '.kXyykkvuUkXyyk.',
        '.kxXykkvUUkxXyk.',
        '..kxXkkvUUkxXk..',
        '..kCCckSSskCCk..',
        '.kCCccSSSSsccCk.',
        '.kSSsSSSSSSssSk.',
        '.kssssssssssssk.',
        '..kkkkkkkkkkkk..',
        '................',
        '................',
      ],
    ],
  },

  // 28. Ancient Ruin Pillar (14x18)
  ruin: {
    width: 14,
    height: 18,
    palette: P,
    frames: [
      [
        '..............',
        '....kk..kk....',
        '...kCCkkCCk...',
        '...kCCCCCCk...',
        '...kCCllCCk...',
        '...kCcLLcCk...',
        '....kcGGck....',
        '....kCcCck....',
        '....kCSsck....',
        '....kCcCck....',
        '....kCSsck....',
        '....kcGGck....',
        '...kCcCCcCk...',
        '..kCCCCCCCCk..',
        '..kSSsSSsSSk..',
        '..kssssssssk..',
        '..kkkkkkkkkk..',
        '..............',
      ],
    ],
  },

  // 29. Vine Obelisk (12x20)
  obelisk: {
    width: 12,
    height: 20,
    palette: P,
    frames: [
      [
        '.....kk.....',
        '....kCCk....',
        '...kCCCCk...',
        '...kCcSck...',
        '...kCSvck...',
        '...kCcSCk...',
        '...kclGck...',
        '...kcGLck...',
        '...kCSsck...',
        '...kCvSck...',
        '...kCSlck...',
        '...kclGck...',
        '...kCSsck...',
        '...kCcSCk...',
        '..kCCCCCCk..',
        '..kSSsSSSk..',
        '..kssssssk..',
        '..kkkkkkkk..',
        '............',
        '............',
      ],
    ],
  },

  // 30. Stone Bench with Flowers (18x12)
  stoneBench: {
    width: 18,
    height: 12,
    palette: P,
    frames: [
      [
        '..................',
        '..................',
        '..kkkkkkkkkkkkkk..',
        '.kCCCCCCCCCCCCCCk.',
        '.kCccccCCccCCcCCk.',
        '.kssssssssssssssk.',
        '..kSSsk....kSSsk..',
        '..kSSsk.kdkkSSsk..',
        '..ksssk.kGkssskk..',
        '...kkk..kkk.kkk...',
        '..................',
        '..................',
      ],
    ],
  },
};

export const PIXEL_PROP_FRAMES: Record<AssetPropId, { frames: string[]; fps: number }> =
  (Object.keys(PIXEL_PROP_SPECS) as AssetPropId[]).reduce(
    (acc, id) => {
      const spec = PIXEL_PROP_SPECS[id];
      acc[id] = {
        frames: spec.frames.map((grid) => renderPixelGridToDataUrl(grid, spec.palette, 4)),
        fps: spec.fps ?? 1,
      };
      return acc;
    },
    {} as Record<AssetPropId, { frames: string[]; fps: number }>,
  );

/** Crisp warm sandstone & brass-rivet octagonal tower plot (28x14 grid) — clearly distinct from decorative grey stones */
export const PIXEL_TOWER_PAD_GRID: string[] = [
  '............................',
  '.......kkkkkkkkkkkkkk.......',
  '.....kkWWWWWWWWWWWWWWkk.....',
  '...kkWWOwwWWWWWWWWwwOWWkk...',
  '..kWWOwwBBwwwwwwwwBBwwOWWk..',
  '.kWWwwWWwwwwWWWWwwwwWWwwWWk.',
  '.kwwBBwwWWwwWWWWwwWWwwBBwwk.',
  '.kBBBBwwwwwwwwwwwwwwwwBBBBk.',
  '.kbbOBBBBBBBBBBBBBBBBBObbbk.',
  '..kbbBBBBbbbbbbbbBBBBbbbkk..',
  '...kkbbbBBBBBBBBBBBBbbbkk...',
  '.....kkbbbbbbbbbbbbbbkk.....',
  '.......kkkkkkkkkkkkkk.......',
  '............................',
];

export const PIXEL_TOWER_PAD_URI = renderPixelGridToDataUrl(PIXEL_TOWER_PAD_GRID, P, 4);
