import { Mouse, type Pose } from "./Mouse.tsx";

/** Walks along when the page changes. For that, a page has only one of them. */
export function Student({ pose }: { pose: Pose }) {
  return (
    <div className="student">
      <Mouse pose={pose} />
    </div>
  );
}
