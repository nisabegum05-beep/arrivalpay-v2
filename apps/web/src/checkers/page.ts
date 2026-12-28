import { withDemo } from "../demo/with-demo.tsx";
import { CheckersScreen } from "./CheckersScreen.tsx";

export { enter } from "../demo/enter.ts";
export default withDemo(CheckersScreen, "checkers");
