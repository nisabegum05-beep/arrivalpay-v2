import { navigate } from "../app/navigation.ts";
import type { Demo } from "../demo/demo.ts";
import { studentFacts } from "../demo/facts.ts";
import { proofOf } from "../demo/state.ts";
import type { Pose } from "../drawings/Mouse.tsx";
import { Student } from "../drawings/Student.tsx";
import { BigNumber } from "../roles/BigNumber.tsx";
import { RoleScreen, type ScreenProps } from "../roles/RoleScreen.tsx";
import { PaymentTag } from "./PaymentTag.tsx";
import { studentView } from "./student-state.ts";
import "../roles/side-card.css";
import "./student.css";

export type StudentControls = Pick<Demo, "state" | "linkTo">;

export function StudentScreen({ demo, guide }: ScreenProps<StudentControls>) {
  const { state } = demo;
  const facts = studentFacts(state);
  const view = studentView(facts);
  const pose: Pose = view.isOver ? "cheering" : view.links.length > 0 ? "ok" : "waiting";
  return (
    <RoleScreen
      state={state}
      label="After the decision"
      view={view}
      drawing={<Student pose={pose} />}
      guide={guide}
      beside={<OnePayment />}
    >
      {view.links.length > 0 && (
        <ul className="tags">
          {view.links.map((id) => (
            <PaymentTag
              key={id}
              id={id}
              hash={proofOf(state, id)}
              onOpen={() => void navigate(demo.linkTo(id))}
            />
          ))}
        </ul>
      )}
      <div className="bottom-row">
        <div className="numbers-row" data-turned={facts.family === "paid"}>
          <BigNumber value={facts.studentHas} note="you have" />
          <BigNumber value={facts.familyHas} note="your family has" />
        </div>
      </div>
    </RoleScreen>
  );
}

function OnePayment() {
  return (
    <section className="side-card card">
      <h2>One link, one payment</h2>
      <p>
        A link says who gets the money, what it is for, how much it is and until when it can be
        paid. It is for one payment.
      </p>
    </section>
  );
}
