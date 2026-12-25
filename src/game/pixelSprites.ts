/**
 * Hand-crafted original medieval pixel-art enemy sprites (3-frame animations)
 * designed specifically to share the exact earthy outline (#251b18), muted shading,
 * and crisp pixel density of the user's 3 pixel-art heroes and 3 pixel-art towers.
 *
 * Output uses crisp-edged SVG data URIs (`shape-rendering="crispEdges"`) with
 * horizontal run-length merging so files stay tiny, razor-sharp at any zoom,
 * and work natively in both browser <img>/<svg> and Node unit tests.
 */

export type PixelEnemyKey = 'coral' | 'amber' | 'teal' | 'violet';

export interface PixelSpriteSpec {
  width: number;
  height: number;
  palette: Record<string, string>;
  frames: string[][];
}

/** Converts a character pixel matrix into a compact run-length crispEdges SVG data URI */
export function renderPixelGridToDataUrl(
  rows: readonly string[],
  palette: Readonly<Record<string, string>>,
  scale = 4,
): string {
  const h = rows.length;
  const w = rows[0]?.length ?? 0;
  const rects: string[] = [];

  for (let y = 0; y < h; y++) {
    const row = rows[y] ?? '';
    let x = 0;
    while (x < row.length) {
      const ch = row[x];
      if (ch === '.' || ch === ' ') {
        x++;
        continue;
      }
      const color = palette[ch];
      if (!color) {
        x++;
        continue;
      }
      let span = 1;
      while (x + span < row.length && row[x + span] === ch) span++;
      rects.push(`<rect x="${x}" y="${y}" width="${span}" height="1" fill="${color}"/>`);
      x += span;
    }
  }

  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w * scale}" height="${h * scale}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges">` +
    rects.join('') +
    `</svg>`;

  // Safe base64 encoding in both browser and Node
  const base64 =
    typeof btoa === 'function'
      ? btoa(unescape(encodeURIComponent(svg)))
      : Buffer.from(svg, 'utf8').toString('base64');

  return `data:image/svg+xml;base64,${base64}`;
}

/** Medieval earthy pixel palette harmonizing directly with the 3 towers & 3 heroes */
const SLIME_PALETTE: Record<string, string> = {
  k: '#251b18', // dark warm ink
  d: '#6e2228', // deep crimson shadow
  m: '#a8343c', // muted medieval berry red
  l: '#d15654', // warm coral highlight
  h: '#f2b8a8', // specular sheen
  w: '#f5efe6', // eye white
  e: '#1f1614', // pupil
};

// 18x18 crimson jelly slime (idle / squash / hop)
const SLIME_FRAMES: string[][] = [
  [
    '..................',
    '..................',
    '..................',
    '..................',
    '......kkkkkk......',
    '....kkllllllkk....',
    '...klhllmmmmmmk...',
    '..klhlmmmmmmmmm...',
    '..kllmmmmmmmmmmk..',
    '.kllmmkwwmkwwmmmk.',
    '.kmmmkwwekwwemmdk.',
    '.kmmmmkwwmkwwmmdk.',
    '.kmmmmmkkmmkmmddk.',
    '.kdmmmmmmddmddddk.',
    '..kddmmddddddddk..',
    '..kkddddddddddkk..',
    '....kkkkkkkkkk....',
    '..................',
  ],
  [
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '..................',
    '.....kkkkkkkk.....',
    '...kkllllllllkk...',
    '..klhlmmmmmmmmmk..',
    '.klhlmmmmmmmmmmmk.',
    '.klmmmkwwmkwwmmdk.',
    '.kmmmkwwekwwemmdk.',
    '.kmmmmmkkmmkmmddk.',
    '.kdmmmmmmddmddddk.',
    '.kddmmddddddddddk.',
    '..kkddddddddddkk..',
    '...kkkkkkkkkkkk...',
    '..................',
  ],
  [
    '..................',
    '..................',
    '......kkkkkk......',
    '....kkllllllkk....',
    '...klhllmmmmmmk...',
    '..klhlmmmmmmmmmk..',
    '..kllmmmmmmmmmmk..',
    '..kmmmkwwmkwwmmdk.',
    '.kmmmkwwekwwemmdk.',
    '.kmmmmkwwmkwwmmdk.',
    '.kmmmmmkkmmkmmddk.',
    '.kdmmmmmmddmddddk.',
    '.kddmmmmddddddddk.',
    '..kddddddddddddk..',
    '...kkddddddddkk...',
    '....kkkkkkkkkk....',
    '..................',
    '..................',
  ],
];

const GOBLIN_PALETTE: Record<string, string> = {
  k: '#251b18', // dark warm ink
  g: '#4a6b38', // mossy goblin mid green
  l: '#769a50', // highlight olive
  s: '#324a27', // shadow green
  r: '#8c3128', // muted crimson hood/bandana
  c: '#b5483a', // hood highlight
  b: '#6e492c', // leather tunic brown
  w: '#966b43', // wooden club light
  t: '#4d321c', // dark leather belt/boots
  y: '#e8c448', // amber eye / buckle
  e: '#1e1512', // pupil
};

// 20x20 mossy goblin raider with bandana & club (3-frame walk gait)
const GOBLIN_FRAMES: string[][] = [
  [
    '....................',
    '......kkkkkkkk......',
    '.....kccrrrrrrk.....',
    '....kccrrrrrrrrk....',
    '..kk.kkkkkkkkkk.kk..',
    '..klkglgggggglgklk..',
    '...ksgglgggglggsk...',
    '....kggyekgyekgk....',
    '....kggggggggsgk.kk.',
    '.....ksggssggsk.kwwk',
    '.....kkbbbbbbkk.kwtk',
    '....kbgbbbbbbgbkkwtk',
    '....kskbyyyybgbskwtk',
    '....kskbbbbbbbkk.kk.',
    '.....kbbbbbbbbk.....',
    '.....kktt..ttkk.....',
    '.....kttk..kttk.....',
    '....ktttk..ktttk....',
    '....kkkk....kkkk....',
    '....................',
  ],
  [
    '....................',
    '....................',
    '......kkkkkkkk......',
    '.....kccrrrrrrk.....',
    '....kccrrrrrrrrk.kk.',
    '..kk.kkkkkkkkkk.kwwk',
    '..klkglgggggglgkkwtk',
    '...ksgglgggglggskwtk',
    '....kggyekgyekgk.kk.',
    '....kggggggggsgk....',
    '.....ksggssggsk.....',
    '.....kkbbbbbbkk.....',
    '....kbgbbbbbbgbk....',
    '....kskbyyyybgbsk...',
    '.....kkbbbbbbkk.....',
    '......ktt..ttkk.....',
    '.....kttk...kttk....',
    '.....kkkk...kkkk....',
    '....................',
    '....................',
  ],
  [
    '....................',
    '......kkkkkkkk......',
    '.....kccrrrrrrk.....',
    '....kccrrrrrrrrk....',
    '..kk.kkkkkkkkkk.kk..',
    '..klkglgggggglgklk..',
    '...ksgglgggglggsk...',
    '....kggyekgyekgk....',
    '....kggggggggsgk....',
    '.....ksggssggsk..kk.',
    '.....kkbbbbbbkk.kwwk',
    '....kbgbbbbbbgbkkwtk',
    '....kskbyyyybgbskwtk',
    '....kskbbbbbbbkk.kk.',
    '.....kbbbbbbbbk.....',
    '....kttk...kttkk....',
    '....kttk...kttk.....',
    '....kkkk...kkkk.....',
    '....................',
    '....................',
  ],
];

const ORC_PALETTE: Record<string, string> = {
  k: '#251b18', // dark warm ink
  i: '#69757e', // mid iron steel
  h: '#9daab3', // bright steel highlight
  d: '#434c54', // dark gunmetal shadow
  t: '#367570', // muted teal orc skin
  l: '#589c94', // teal skin highlight
  s: '#234f4c', // teal skin shadow
  w: '#d9ccb2', // horn bone / tusks
  b: '#5c3c24', // leather straps
  g: '#c9973e', // shield boss brass
  r: '#c93a32', // glowing red eye
};

// 22x22 armored teal orc warrior with horned helm & spiked round shield
const ORC_FRAMES: string[][] = [
  [
    '......................',
    '...kk............kk...',
    '..kwwk..kkkkkk..kwwk..',
    '..kwwkkkhhhhhhkkkwwk..',
    '...kkkhhiiiiiiiikkk...',
    '....kkiiiddddddiikk...',
    '....kklttttttttllk....',
    '....kttrtttktttrtk....',
    '....kttwttttttwttk....',
    '...kkksttssssstskkk...',
    '..khhkkkddddddddkkhk..',
    '.khiiikbbigggibbkiihk.',
    '.kiddikbbgwwwgbbkiddk.',
    '.kiddikbddddddddkiddk.',
    '..kkkkkbbddddddbbkkkk.',
    '......kdddddddddk.....',
    '......kdddk.kdddk.....',
    '.....kbbbdk.kdbbbk....',
    '.....kbbbbk.kbbbbk....',
    '.....kkkkk...kkkkk....',
    '......................',
    '......................',
  ],
  [
    '......................',
    '......................',
    '...kk............kk...',
    '..kwwk..kkkkkk..kwwk..',
    '..kwwkkkhhhhhhkkkwwk..',
    '...kkkhhiiiiiiiikkk...',
    '....kkiiiddddddiikk...',
    '....kklttttttttllk....',
    '....kttrtttktttrtk....',
    '....kttwttttttwttk....',
    '...kkksttssssstskkk...',
    '..khhkkkddddddddkkhk..',
    '.khiiikbbigggibbkiihk.',
    '.kiddikbbgwwwgbbkiddk.',
    '.kiddikbddddddddkiddk.',
    '..kkkkkbbddddddbbkkkk.',
    '......kdddk..kdddk....',
    '.....kbbbdk..kdbbbk...',
    '.....kbbbbk..kbbbbk...',
    '.....kkkkk...kkkkk....',
    '......................',
    '......................',
  ],
  [
    '......................',
    '...kk............kk...',
    '..kwwk..kkkkkk..kwwk..',
    '..kwwkkkhhhhhhkkkwwk..',
    '...kkkhhiiiiiiiikkk...',
    '....kkiiiddddddiikk...',
    '....kklttttttttllk....',
    '....kttrtttktttrtk....',
    '....kttwttttttwttk....',
    '...kkksttssssstskkk...',
    '..khhkkkddddddddkkhk..',
    '.khiiikbbigggibbkiihk.',
    '.kiddikbbgwwwgbbkiddk.',
    '.kiddikbddddddddkiddk.',
    '..kkkkkbbddddddbbkkkk.',
    '......kdddddddddk.....',
    '.....kdddk...kdddk....',
    '.....kbbbdk..kdbbbk...',
    '......kbbbk..kbbbk....',
    '......kkkk...kkkk.....',
    '......................',
    '......................',
  ],
];

const GOLEM_PALETTE: Record<string, string> = {
  k: '#211820', // deep obsidian outline
  p: '#584b6e', // weathered violet stone mid
  h: '#86789e', // stone bevel highlight
  d: '#382f48', // shadowed stone crevice
  c: '#5cc4d8', // arcane cyan rune core (matches Wizard!)
  w: '#d9f9ff', // bright core glint
  a: '#f0b848', // glowing amber eye / crack
  m: '#4a6b38', // tiny moss tufts tying golem to forest world
};

// 24x24 ancient stone rune golem (normal + Boss) with 3-frame heavy stomp
const GOLEM_FRAMES: string[][] = [
  [
    '........................',
    '.........kkkkkk.........',
    '.......kkhhhhhhkk.......',
    '......khpppppppphk......',
    '.....khppdppppdpphk.....',
    '.....kppaaapppaaapk.....',
    '.....kpppddppddpppk.....',
    '..kkkkkkhhppppppkkkkkk..',
    '.khhhhhpppppppppppphhhk.',
    '.khhpppmppkcckppmpphhhk.',
    '.kpppppdpkcccwkppdppppk.',
    '.kppdppdpkcwwckppdppdpk.',
    '.kppdppdpkcccwkppdppdpk.',
    '.kdddppdpkkcckkppdppddk.',
    '.kdddk.kppddddppk.kdddk.',
    '..kkk..kddddddddk..kkk..',
    '.......kppdkkppdk.......',
    '......khppk..kpphk......',
    '......kppdk..kdppk......',
    '......kdddk..kdddk......',
    '.....kddddk..kddddk.....',
    '.....kkkkk....kkkkk.....',
    '........................',
    '........................',
  ],
  [
    '........................',
    '........................',
    '.........kkkkkk.........',
    '.......kkhhhhhhkk.......',
    '......khpppppppphk......',
    '.....khppdppppdpphk.....',
    '.....kppaaapppaaapk.....',
    '..kkkkkkppddppddkkkkkk..',
    '.khhhhhhhppppppppphhhhk.',
    '.khhpppmppkcckppmpphhhk.',
    '.kpppppdpkcccwkppdppppk.',
    '.kppdppdpkcwwckppdppdpk.',
    '.kppdppdpkcwwckppdppdpk.',
    '.kdddppdpkkcckkppdppddk.',
    '.kdddk.kppddddppk.kdddk.',
    '..kkk..kddddddddk..kkk..',
    '.......kppdkkppdk.......',
    '......khppk..kpphk......',
    '......kdddk..kdddk......',
    '.....kddddk..kddddk.....',
    '.....kkkkk....kkkkk.....',
    '........................',
    '........................',
    '........................',
  ],
  [
    '........................',
    '.........kkkkkk.........',
    '.......kkhhhhhhkk.......',
    '......khpppppppphk......',
    '.....khppdppppdpphk.....',
    '.....kppaaapppaaapk.....',
    '.....kpppddppddpppk.....',
    '..kkkkkkhhppppppkkkkkk..',
    '.khhhhhpppppppppppphhhk.',
    '.khhpppmppkcckppmpphhhk.',
    '.kpppppdpkcccwkppdppppk.',
    '.kppdppdpkcwwckppdppdpk.',
    '.kppdppdpkcccwkppdppdpk.',
    '.kdddppdpkkcckkppdppddk.',
    '.kdddk.kppddddppk.kdddk.',
    '..kkk..kddddddddk..kkk..',
    '......khppk..kppdk......',
    '......kppdk..kdppk......',
    '......kdddk..kdddk......',
    '.....kddddk..kddddk.....',
    '.....kkkkk....kkkkk.....',
    '........................',
    '........................',
    '........................',
  ],
];

export const PIXEL_ENEMY_SPECS: Record<PixelEnemyKey, PixelSpriteSpec> = {
  coral: { width: 18, height: 18, palette: SLIME_PALETTE, frames: SLIME_FRAMES },
  amber: { width: 20, height: 20, palette: GOBLIN_PALETTE, frames: GOBLIN_FRAMES },
  teal: { width: 22, height: 22, palette: ORC_PALETTE, frames: ORC_FRAMES },
  violet: { width: 24, height: 24, palette: GOLEM_PALETTE, frames: GOLEM_FRAMES },
};

/** Pre-rendered 3-frame animated crisp pixel-art data URLs for all 4 enemy archetypes */
export const PIXEL_ENEMY_FRAMES: Record<PixelEnemyKey, string[]> = {
  coral: SLIME_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, SLIME_PALETTE, 4)),
  amber: GOBLIN_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, GOBLIN_PALETTE, 4)),
  teal: ORC_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, ORC_PALETTE, 4)),
  violet: GOLEM_FRAMES.map((grid) => renderPixelGridToDataUrl(grid, GOLEM_PALETTE, 4)),
};
