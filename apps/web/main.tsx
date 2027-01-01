import { createRoot } from "react-dom/client";
import "./style.css";
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <main>
      <h1>Chronis</h1>
      <p>Your personal memory journal</p>
    </main>,
  );
