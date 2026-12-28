import { withDemo } from "../demo/with-demo.tsx";
import { StudentScreen } from "./StudentScreen.tsx";

export { enter } from "../demo/enter.ts";
export default withDemo(StudentScreen, "student");
