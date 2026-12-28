import type { ExampleId } from "../examples/cards.ts";

/** The size of world-map.svg. Every point below is in its units. */
export const MAP = { width: 1280, height: 700 };
export type Point = readonly [x: number, y: number];

/** Where the student waits: at sea, because the way starts in any country. */
export const START: Point = [592, 500];
const POINTS_ON_A_ROUTE = 24;
/** How close to a country a drop still counts. The two countries are 103 apart. */
const REACH = 50;

type Place = {
  at: Point;
  /** Pulls the way to the country into a curve. */
  bend: Point;
  /** From Natural Earth, public domain, with fewer points. */
  outline: string;
};

/** Only countries with a working example are marked. */
export const PLACES: Record<ExampleId, Place> = {
  refused: {
    at: [743, 322],
    bend: [625, 350],
    outline:
      "M745.4 308.8L743.9 311.3L742.4 311.8L743.1 312.5L741.4 313.6L742.6 315.3L743.7 315.9L744.8 316L746.3 313.9L747.8 315.7L747.8 316.5L749.8 316.5L749.1 317.3L750 320L750.5 324.7L749.7 327.4L748.6 328.8L749.2 329.5L746.8 330.1L746.5 329.5L746.3 330.1L744 330.5L743.6 331.3L741.7 332.4L740.2 332L740.5 333L738.5 334.1L734.5 334.9L734.1 334.8L735.4 333.4L732.9 334L735.1 332.1L733 332.8L731.9 332.6L732.4 331.4L733.8 330.4L731.7 330L732.8 329.2L734.4 329.5L733.8 328.4L735 327.4L738.6 326.4L737.7 325.9L736.9 326.8L735.3 326.6L733.8 327.2L735.5 325.7L736.4 323.4L738 322.7L735.7 322.5L735.1 321.8L734.1 321.9L734.3 321.3L733 321.2L732.9 320.2L734.6 319.8L733.8 318.9L735.2 318.3L735.2 317.8L733.8 317.9L734 316.2L733.7 316.4L733.5 315.6L733 315.8L733 315.3L734.6 314.7L736.3 314.7L737.1 315.4L737.7 314.8L739.7 315.1L739.3 314.4L741 313.2L741.4 312.2L740 312.4L738.7 311.9L740.4 310.3L740.8 308.4L743.1 308.1L743.4 307.6L743.9 308.2L743.8 309.6L744.1 307.7L745 307.3L745 306.8L746.5 307.7Z",
  },
  approved: {
    at: [843, 346],
    bend: [745, 490],
    outline:
      "M857.4 348.1L856.1 348.4L854.5 349.8L854.2 351.1L852.8 352.2L850.1 352.5L849.3 354.1L849 353.4L847.5 352.8L845.4 353.1L840.9 351.5L840.6 353L840.1 353L839.6 354.1L837.4 354.3L831.2 349.1L829.7 346.6L830.2 345.6L828.4 342.8L829.2 343.7L830.4 342.2L832.2 342.1L834.7 340.1L838.2 338.8L837.8 337.9L838.8 338.1L839.7 339.4L840.8 338.9L840.9 338L842 338.4L842.4 339.4L845.2 340.8L846.7 340.7L847 341L846.1 342L847.9 344.2L849.5 343.3L849 342L851.3 343.2L852.5 342.8L852.2 344.1L853.3 345.1L853.9 344.6L855.1 345.5L856 345.5Z",
  },
};

export function routePath(id: ExampleId): string {
  const { at, bend } = PLACES[id];
  return `M${START.join(" ")}Q${bend.join(" ")} ${at.join(" ")}`;
}

/** Points on the drawn way, from the start to the country. */
export function alongRoute(id: ExampleId): Point[] {
  const { at, bend } = PLACES[id];
  const curve = (share: number, axis: 0 | 1) =>
    (1 - share) ** 2 * START[axis] + 2 * (1 - share) * share * bend[axis] + share ** 2 * at[axis];
  return Array.from({ length: POINTS_ON_A_ROUTE + 1 }, (_, index) => {
    const share = index / POINTS_ON_A_ROUTE;
    return [curve(share, 0), curve(share, 1)] as const;
  });
}

/** The country at this point of the map, if there is an example for it. */
export function placeNear([x, y]: Point): ExampleId | undefined {
  const ids = Object.keys(PLACES) as ExampleId[];
  const distance = (id: ExampleId) => Math.hypot(PLACES[id].at[0] - x, PLACES[id].at[1] - y);
  return ids.filter((id) => distance(id) <= REACH).sort((a, b) => distance(a) - distance(b))[0];
}
