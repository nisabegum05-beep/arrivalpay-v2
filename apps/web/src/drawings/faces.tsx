import { Dot, Fill, Line, Shape } from "./ink.tsx";

const MOUTH = "var(--red-dark)";

function Nose({ x, y }: { x: number; y: number }) {
  return (
    <>
      <Dot x={x} y={y} rx={13} ry={9} color="var(--ink)" />
      <Dot x={x + 3} y={y - 3} rx={3.5} ry={2} />
    </>
  );
}

/** Hands on hips: "leave it to me". */
export function ProudFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-84 -8C-88 -38 -70 -55 -51 -54C-30 -53 -21 -34 -23 -8C-25 13 -40 22 -54 21C-71 20 -82 9 -84 -8Z"
          color="var(--ink)"
        />
        <Dot x={-46} y={-34} rx={11} ry={9} />
        <Dot x={-65} y={-2} rx={6.5} />
        <Fill
          d="M30 -12C28 -40 44 -56 63 -55C84 -53 95 -36 92 -10C90 11 75 20 61 19C44 18 32 7 30 -12Z"
          color="var(--ink)"
        />
        <Dot x={70} y={-36} rx={11} ry={9} />
        <Dot x={49} y={-4} rx={6.5} />
      </g>
      <g className="brows">
        <Line d="M-94 -60L-30 -68" />
        <Line d="M36 -72C54 -84 78 -88 102 -84" />
      </g>
      <Nose x={4} y={28} />
      <Line d="M-74 46C-40 78 48 82 86 36" />
      <Line d="M-84 38L-66 50" width={8} />
      <Line d="M76 28C84 30 92 37 97 45" width={8} />
      <Shape d="M20 72L42 68L43 86C36 92 27 92 22 88Z" width={6} color="#fff" />
    </>
  );
}

/** Half-closed eyes and a crooked grin: "easy". */
export function SmugFace() {
  return (
    <>
      <g className="eyes">
        <Line d="M-98 -12C-84 -38 -44 -42 -24 -20" />
        <Fill
          d="M-78 -27C-65 -35 -47 -34 -36 -27C-34 -7 -41 13 -56 14C-72 14 -80 -5 -78 -27Z"
          color="var(--ink)"
        />
        <Dot x={-65} y={-17} rx={7.5} ry={9} />
        <Line d="M26 -22C44 -44 84 -42 98 -18L112 -26" />
        <Fill
          d="M42 -31C55 -39 74 -38 87 -29C89 -8 80 13 65 13C50 12 42 -8 42 -31Z"
          color="var(--ink)"
        />
        <Dot x={54} y={-19} rx={7.5} ry={9} />
      </g>
      <g className="brows">
        <Line d="M-92 -54C-76 -66 -52 -66 -34 -58" width={8} />
        <Line d="M34 -66C52 -84 82 -82 102 -66" width={8} />
      </g>
      <Nose x={-4} y={28} />
      <Line d="M-92 36C-86 70 -20 84 32 70C64 60 86 42 100 14" />
      <Line d="M88 4C94 10 103 14 114 13" width={8} />
      <Line d="M-101 32L-85 36" width={8} />
    </>
  );
}

/** There is not enough money. */
export function WorriedFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-84 -4C-88 -34 -70 -51 -51 -50C-30 -49 -21 -30 -23 -4C-25 17 -40 26 -54 25C-71 24 -82 13 -84 -4Z"
          color="var(--ink)"
        />
        <Dot x={-50} y={-30} rx={13} ry={11} />
        <Dot x={-65} y={2} rx={6.5} />
        <Fill
          d="M30 -8C28 -36 44 -52 63 -51C84 -49 95 -32 92 -6C90 15 75 24 61 23C44 22 32 11 30 -8Z"
          color="var(--ink)"
        />
        <Dot x={66} y={-32} rx={13} ry={11} />
        <Dot x={49} y={0} rx={6.5} />
      </g>
      <g className="brows">
        <Line d="M-96 -62C-80 -78 -60 -86 -38 -88" />
        <Line d="M44 -90C66 -88 88 -80 104 -64" />
      </g>
      <Nose x={4} y={32} />
      <Line d="M-46 76C-30 58 -14 78 4 66C22 56 38 76 56 62" />
    </>
  );
}

/** The money is gone: eyes shut, and a tear. */
export function CryingFace() {
  return (
    <>
      <Line d="M-88 -26C-76 4 -40 6 -25 -20" width={11} />
      <Line d="M32 -22C46 4 82 2 94 -28" width={11} />
      <g className="brows">
        <Line d="M-98 -58C-82 -74 -62 -82 -40 -84" />
        <Line d="M44 -86C66 -84 88 -76 104 -60" />
      </g>
      <Nose x={4} y={28} />
      <Shape
        d="M-60 10C-46 28 -42 42 -50 52C-57 60 -69 59 -75 50C-81 40 -73 26 -60 10Z"
        width={6}
        color="var(--teal-light)"
      />
      <Line d="M-34 84C-22 60 30 58 46 80" />
    </>
  );
}

/** Running: eyes on the goal. */
export function FastFace() {
  return (
    <>
      <g className="eyes">
        <Fill
          d="M-46 -10C-50 -42 -33 -59 -12 -57C7 -55 16 -36 13 -10C11 14 -4 23 -18 21C-35 20 -44 9 -46 -10Z"
          color="var(--ink)"
        />
        <Dot x={-6} y={-36} rx={11} ry={10} />
        <Dot x={-27} y={0} rx={6.5} />
        <Fill
          d="M58 -14C56 -44 71 -58 88 -56C105 -54 111 -36 109 -12C107 10 96 19 83 18C68 17 60 5 58 -14Z"
          color="var(--ink)"
        />
        <Dot x={94} y={-37} rx={9} />
        <Dot x={74} y={-4} rx={5.5} />
      </g>
      <g className="brows">
        <Line d="M-64 -80L2 -66" />
        <Line d="M60 -66L114 -84" />
      </g>
      <Nose x={52} y={26} />
      <Shape
        d="M-42 42C-2 60 74 60 112 32C115 76 80 102 36 101C-7 100 -38 78 -42 42Z"
        color={MOUTH}
      />
      <Fill
        d="M-6 85C18 67 63 69 88 79C73 95 55 101 36 101C20 100 6 95 -6 85Z"
        color="var(--red-bright)"
      />
      <Fill d="M18 54C34 56 55 55 69 51L67 67C53 71 34 71 20 69Z" color="#fff" />
    </>
  );
}

/** The good news is there. */
export function JoyFace() {
  return (
    <>
      <Line d="M-88 -2C-77 -38 -40 -40 -25 -6" width={11} />
      <Line d="M32 -8C44 -42 83 -40 94 -6" width={11} />
      <g className="brows">
        <Line d="M-86 -60C-72 -73 -50 -73 -36 -65" width={8} />
        <Line d="M40 -67C56 -78 78 -76 92 -65" width={8} />
      </g>
      <Nose x={4} y={22} />
      <Shape
        d="M-68 40C-30 56 43 56 80 36C82 80 47 105 6 105C-35 105 -66 79 -68 40Z"
        color={MOUTH}
      />
      <Fill
        d="M-35 88C-14 69 35 69 53 86C39 100 22 105 6 105C-10 105 -25 100 -35 88Z"
        color="var(--red-bright)"
      />
      <Fill d="M-18 50C0 53 18 53 32 50L30 66C16 69 -2 69 -16 66Z" color="#fff" />
    </>
  );
}
