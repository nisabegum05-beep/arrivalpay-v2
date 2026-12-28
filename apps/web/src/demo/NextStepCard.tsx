import { useEffect } from "react";
import { navigate } from "../app/navigation.ts";
import type { RolePage } from "../app/route.ts";
import { setTurn } from "../app/turn.ts";
import { Student } from "../drawings/Student.tsx";
import { familyState, isRepaid } from "../family/family-state.ts";
import { useNews } from "../roles/use-news.ts";
import { studentView } from "../student/student-state.ts";
import { shown } from "../ui/amount.ts";
import { Button } from "../ui/Button.tsx";
import type { Demo } from "./demo.ts";
import { familyFacts, owedToAgency, studentFacts } from "./facts.ts";
import { type NextStep, nextStep, stepPose } from "./next-step.ts";
import { OtherExamples } from "./OtherExamples.tsx";
import type { DemoState } from "./state.ts";
import { PROMISED } from "./terms.ts";
import "./next-step.css";

const NAMES: Record<RolePage, string> = {
  family: "the family",
  school: "the school",
  agency: "the agency",
  checkers: "the checkers",
  student: "the student",
};
/** On these pages the student is already in the main card. */
const HAS_STUDENT: readonly RolePage[] = ["family", "student"];

/** Leads through the demo: whose turn it is, and what to do there. `page` is where we are. */
export function NextStepCard({ demo, page }: { demo: Demo; page: RolePage }) {
  const { who, title, text, todo, isOver = false } = nextStepOf(demo.state);
  useEffect(() => {
    setTurn(who);
    return () => setTurn(undefined);
  }, [who]);
  const isHere = who === page;
  const isDoneHere = useNews(!isHere);
  return (
    <section
      className="next-step card"
      data-here={isHere}
      data-sticks={who !== undefined && !isHere}
      aria-label="Next step"
    >
      <div key={title} className="next-step-text">
        <h2>{isHere ? `You are ${NAMES[page]} now` : title}</h2>
        <p>{isHere ? todo : text}</p>
      </div>
      {!HAS_STUDENT.includes(page) && <Student pose={stepPose(who, page, isDoneHere)} />}
      {who && !isHere && (
        <Button kind="small" onPress={() => void navigate(`/${who}`)}>
          Switch to {NAMES[who]}
        </Button>
      )}
      {isOver && !who && (
        <OtherExamples current={demo.state.example.id} wallet={demo.state.wallet} />
      )}
    </section>
  );
}

function nextStepOf(state: DemoState): NextStep {
  const { promise, reserve, times } = state.facts!;
  return nextStep({
    state: familyState(familyFacts(state.facts!, state.example)),
    isRepaid: isRepaid(promise),
    isMoneyThere: promise !== null && reserve >= promise.amount,
    isJourneyOver: studentView(studentFacts(state)).isOver,
    amount: shown(owedToAgency(state.facts!) || PROMISED),
    lateGrace: times.lateGrace,
  });
}
