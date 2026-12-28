const WIDTH = 100;

/** Bars like those on a boarding pass. Only a decoration: every promise gets its own pattern. */
export function bars(text: string): { x: number; width: number }[] {
  const steps = [...text].map((character) => 1 + (character.charCodeAt(0) % 3));
  const found: { x: number; width: number }[] = [];
  let x = 0;
  for (let index = 0; index + 1 < steps.length; index += 2) {
    const [width, space] = [steps[index]!, steps[index + 1]!];
    if (x + width > WIDTH) break;
    found.push({ x, width });
    x += width + space;
  }
  return found;
}
