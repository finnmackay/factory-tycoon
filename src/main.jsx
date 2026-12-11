import React from "react";
import ReactDOM from "react-dom/client";
import Game from "./game/Game";
import "./floor/floor.css";
import "./game/game.css";
import "./app.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Game />
  </React.StrictMode>
);
