const FNV_START = 2_166_136_261;
const FNV_PRIME = 16_777_619;
const MIX = 1_274_126_177;

/**
 * Moves every point of a path by up to `amount`, as if the doodle were drawn again by hand. The shift
 * comes from the path itself: an ink line and the paper on top of it have the same path, so they
 * always move together.
 */
export function shake(d: string, frame: number, amount = 2): string {
  // The flags of an arc are numbers too, and moving them would break it.
  if (/a/i.test(d)) return d;
  let state = FNV_START ^ frame;
  for (const character of d) state = Math.imul(state ^ character.charCodeAt(0), FNV_PRIME);
  return d.replace(/-?\d+(\.\d+)?/g, (value) => {
    state = Math.imul(state ^ (state >>> 13), MIX);
    const shift = (((state >>> 8) % 1000) / 500 - 1) * amount;
    return (Number(value) + shift).toFixed(1);
  });
}
