type Point = [x: number, y: number];

const FRAMES = 18;
/** How far above the higher end the bow is pulled, in pixels. */
const BOW = 190;

/** The pictures of a flight in a bow. The plane is drawn with its nose to the right. */
export function flight(from: Point, to: Point): { transform: string; visibility: string }[] {
  const facing = to[0] < from[0] ? -1 : 1;
  const top: Point = [(from[0] + to[0]) / 2, Math.min(from[1], to[1]) - BOW];
  const curve = (share: number, axis: 0 | 1) =>
    (1 - share) ** 2 * from[axis] + 2 * (1 - share) * share * top[axis] + share ** 2 * to[axis];
  return Array.from({ length: FRAMES + 1 }, (_, index) => {
    const share = index / FRAMES;
    const place = `translate(${curve(share, 0)}px, ${curve(share, 1)}px)`;
    // Nose up at the start, nose down at the end.
    const tilt = `rotate(${facing * (share * 70 - 20)}deg)`;
    const size = `scale(${0.7 + 0.6 * Math.sin(share * Math.PI)})`;
    return { transform: `${place} ${tilt} ${size} scaleX(${facing})`, visibility: "visible" };
  });
}
