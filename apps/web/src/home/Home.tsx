import { AgencyNumbers } from "./AgencyNumbers.tsx";
import { Audience } from "./Audience.tsx";
import { Cases } from "./Cases.tsx";
import { Ending } from "./Ending.tsx";
import { Goal } from "./Goal.tsx";
import { Hero } from "./Hero.tsx";
import { HowItWorks } from "./HowItWorks.tsx";
import { Problem } from "./Problem.tsx";
import { Proofs } from "./Proofs.tsx";
import { TwoFamilies } from "./TwoFamilies.tsx";
import { WhatIf } from "./WhatIf.tsx";
import { WhoGains } from "./WhoGains.tsx";
import "./sections.css";

/** Who it is for, then the problem, the solution and where we are going. In this order. */
export default function Home() {
  return (
    <>
      <Hero />
      <Audience />
      <Problem />
      <Cases />
      <HowItWorks />
      <TwoFamilies />
      <WhatIf />
      <WhoGains />
      <AgencyNumbers />
      <Goal />
      <Proofs />
      <Ending />
    </>
  );
}
