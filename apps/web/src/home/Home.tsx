import { Ending } from "./Ending.tsx";
import { Goal } from "./Goal.tsx";
import { Hero } from "./Hero.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { Problem } from "./Problem.tsx";
import { Proofs } from "./Proofs.tsx";
import { WhatIf } from "./WhatIf.tsx";
import { WhoGains } from "./WhoGains.tsx";
import "./sections.css";

/** The problem, the solution, where we are going. In this order. */
export default function Home() {
  return (
    <>
      <Hero />
      <Problem />
      <HowItWorks />
      <WhatIf />
      <WhoGains />
      <Goal />
      <Proofs />
      <Ending />
    </>
  );
}
