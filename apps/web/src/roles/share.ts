/** How much of `whole` this is, in percent and never more than all of it. Only for drawings. */
export function shareOf(part: bigint, whole: bigint): number {
  return whole === 0n ? 0 : Math.min(100, Number((part * 100n) / whole));
}
