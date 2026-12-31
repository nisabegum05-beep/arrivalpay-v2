import { withDemo } from "../demo/with-demo.tsx";
import { FamilyScreen } from "./FamilyScreen.tsx";

export { enter } from "../demo/enter.ts";
export { getReady } from "../demo/use-demo.ts";
export default withDemo(FamilyScreen, "family");
