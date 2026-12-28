import { useRef } from "react";
import { StudentGroup } from "../drawings/StudentGroup.tsx";
import { AudienceNote } from "./AudienceNote.tsx";
import "./audience.css";

/** Who it is for. A press anywhere on it opens the note. */
export function Audience() {
  const note = useRef<HTMLDialogElement>(null);
  return (
    <section className="audience" aria-labelledby="audience">
      <StudentGroup />
      <div className="audience-text">
        <h2 id="audience">
          <button type="button" aria-haspopup="dialog" onClick={() => note.current?.showModal()}>
            For students moving abroad for language school, high school or university.{" "}
            <span className="note-corner">What a refusal does to them</span>
          </button>
        </h2>
        <p className="soft">Ireland and Czechia are our first two examples.</p>
      </div>
      <AudienceNote ref={note} />
    </section>
  );
}
