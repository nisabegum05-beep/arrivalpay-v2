import "@fontsource-variable/figtree";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App.tsx";
import { openFirstPage } from "./app/navigation.ts";
import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/travel.css";

const root = createRoot(document.getElementById("root")!);
await openFirstPage();
root.render(
  <StrictMode>
    <App />
  </StrictMode>,
);
