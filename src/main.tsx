import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import Game from "./Game.tsx";
import { Phone } from "./Phone.tsx";

// Phones join with /?room=CODE; everything else is the TV screen.
const room = new URLSearchParams(location.search).get("room");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {room ? <Phone code={room.toUpperCase()} /> : <Game />}
  </StrictMode>,
);
