import { Dot, Line, Shape } from "./ink.tsx";

/** What the students wear on their heads. In the coordinates of `Head`. */
export function Braids() {
  return (
    <>
      <Shape
        d="M-122 -34C-116 -94 -62 -126 0 -126C64 -126 116 -96 126 -40C98 -48 74 -62 56 -84C40 -64 0 -52 -34 -58C-20 -66 -12 -76 -8 -90C-36 -62 -82 -40 -122 -34Z"
        color="var(--hair-dark)"
      />
      {[-1, 1].map((side) => (
        <g key={side} transform={`translate(${side * 128} 28) scale(${side} 1)`}>
          <Shape
            d="M-2 -20C20 -22 28 6 16 22C2 32 -20 22 -20 4C-20 -8 -14 -18 -2 -20Z"
            color="var(--hair-dark)"
          />
          <Shape
            d="M4 18C24 18 30 44 18 58C4 68 -16 58 -16 40C-16 28 -8 18 4 18Z"
            color="var(--hair-dark)"
          />
          <Shape
            d="M0 74C-8 88 -8 104 2 116C8 108 12 108 18 114C24 100 24 86 16 74Z"
            color="var(--hair-dark)"
          />
          <Shape
            d="M8 66C-4 52 -20 52 -22 66C-20 80 -4 80 8 66C20 52 36 52 38 66C36 80 20 80 8 66Z"
            width={7}
            color="var(--red-bright)"
          />
        </g>
      ))}
    </>
  );
}

export function Tuft() {
  return (
    <Shape
      d="M-64 -98C-82 -122 -78 -146 -56 -158C-58 -144 -50 -134 -40 -130C-42 -156 -20 -178 8 -180C-2 -164 4 -150 14 -142C26 -158 46 -164 64 -158C50 -148 50 -132 56 -122C66 -126 76 -124 84 -116C72 -112 66 -104 62 -96C24 -110 -28 -112 -64 -98Z"
      color="var(--hair-dark)"
    />
  );
}

export function Bun() {
  return (
    <>
      <Shape
        d="M2 -196C34 -198 54 -174 50 -148C46 -122 20 -110 -4 -112C-34 -114 -52 -136 -46 -162C-42 -184 -22 -196 2 -196Z"
        color="var(--hair-red)"
      />
      <Line d="M-22 -166C-8 -180 22 -178 30 -158C32 -142 12 -134 0 -144" width={6} />
      <Shape
        d="M-126 -14C-134 -84 -76 -124 -2 -126C74 -128 134 -86 128 -18C112 -48 84 -72 44 -82C-10 -92 -92 -70 -126 -14Z"
        color="var(--hair-red)"
      />
    </>
  );
}

export function Glasses() {
  return (
    <>
      <Line
        d="M-56 -58C-26 -60 -8 -40 -10 -14C-12 14 -34 28 -58 26C-86 24 -102 6 -100 -18C-98 -42 -80 -58 -56 -58Z"
        width={8}
        color="var(--teal-deep)"
      />
      <Line
        d="M64 -60C94 -60 110 -40 108 -16C106 12 86 26 62 25C36 24 18 6 20 -20C22 -42 40 -60 64 -60Z"
        width={8}
        color="var(--teal-deep)"
      />
      <Line d="M-10 -20C0 -28 10 -28 20 -22" width={8} color="var(--teal-deep)" />
    </>
  );
}

export function Beanie() {
  return (
    <>
      <Shape
        d="M4 -186C22 -186 34 -174 32 -158C30 -142 16 -134 2 -136C-16 -136 -28 -148 -26 -164C-24 -178 -12 -186 4 -186Z"
        color="var(--red-bright)"
      />
      <Shape
        d="M-116 -46C-120 -110 -66 -146 2 -146C74 -146 122 -108 120 -50C60 -70 -58 -68 -116 -46Z"
        color="var(--teal)"
      />
      <Shape
        d="M-128 -28C-134 -48 -132 -68 -122 -78C-60 -98 64 -100 124 -82C136 -70 138 -50 130 -32C70 -52 -68 -50 -128 -28Z"
        color="var(--teal-deep)"
      />
      <Line
        d="M-78 -82L-80 -54M-34 -88L-34 -60M10 -90L10 -62M54 -88L56 -58M96 -82L98 -52"
        width={5}
        color="var(--teal-light)"
      />
    </>
  );
}

/** What they wear below. The feet are at 0. */
export function Dress() {
  return (
    <>
      <Shape
        d="M-42 -142C-18 -132 18 -132 42 -142C50 -114 64 -84 80 -58C30 -44 -30 -44 -80 -58C-64 -84 -50 -114 -42 -142Z"
        color="var(--red-bright)"
      />
      <Dot x={-26} y={-92} rx={6} color="var(--peach)" />
      <Dot x={6} y={-104} rx={6} color="var(--peach)" />
      <Dot x={34} y={-84} rx={6} color="var(--peach)" />
      <Dot x={-6} y={-72} rx={6} color="var(--peach)" />
    </>
  );
}

export function Shirt({ color }: { color: string }) {
  return (
    <Shape
      d="M-46 -140C-20 -130 20 -130 46 -140C54 -118 54 -94 48 -74C20 -64 -20 -64 -48 -74C-54 -94 -54 -118 -46 -140Z"
      color={color}
    />
  );
}

export function Backpack() {
  return (
    <Shape
      d="M-70 -152C-82 -116 -82 -80 -70 -54C-30 -46 30 -46 70 -54C82 -80 82 -116 70 -152C30 -164 -30 -164 -70 -152Z"
      color="var(--red-bright)"
    />
  );
}

export function Straps() {
  return (
    <>
      <Line d="M-28 -138C-32 -118 -32 -96 -28 -74" width={13} color="var(--red-dark)" />
      <Line d="M28 -138C32 -118 32 -96 28 -74" width={13} color="var(--red-dark)" />
    </>
  );
}

export function Books({ at }: { at: string }) {
  return (
    <g transform={at}>
      <Shape
        d="M-60 -30C-24 -34 24 -34 62 -29C64 -20 64 -10 61 0C24 4 -22 4 -59 -1C-63 -10 -63 -20 -60 -30Z"
        color="var(--teal)"
      />
      <Line d="M-48 -14L50 -14" width={5} color="var(--paper)" />
      <Shape
        d="M-50 -60C-16 -64 18 -64 50 -59C53 -49 53 -39 50 -30C18 -26 -18 -26 -50 -31C-54 -40 -54 -50 -50 -60Z"
        color="var(--peach-line)"
      />
      <Line d="M-38 -44L38 -44" width={5} color="var(--paper)" />
    </g>
  );
}
