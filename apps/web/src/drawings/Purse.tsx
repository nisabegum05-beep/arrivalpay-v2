import { Doodle } from "./Doodle.tsx";
import { Line, Shape } from "./ink.tsx";

/** The wallet of the visitor. A tick stands on it once it is connected. */
export function Purse({ isConnected }: { isConnected: boolean }) {
  return (
    <Doodle name="purse" size={[260, 200]}>
      <Shape
        d="M34 62C70 38 128 22 186 16C196 28 200 44 201 60C144 54 88 56 34 62Z"
        color="var(--teal-deep)"
      />
      <Shape
        d="M28 60C90 50 156 48 216 56C224 98 224 142 217 178C154 187 88 187 32 179C23 140 22 98 28 60Z"
        color="var(--teal)"
      />
      <Shape
        d="M160 98C188 95 218 95 240 99C246 114 246 128 241 142C218 147 188 147 162 142C151 129 151 111 160 98Z"
        color="var(--peach)"
      />
      {isConnected ? (
        <Line d="M54 118L78 142L122 92" width={12} color="#fff" />
      ) : (
        <Line d="M52 160C82 163 110 163 138 161" width={6} />
      )}
      <Line d="M184 120L186 121" width={14} />
    </Doodle>
  );
}
