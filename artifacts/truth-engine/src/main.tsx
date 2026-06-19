import { createRoot } from "react-dom/client";
import App from "./App";
import "./truthengine.css";

const theme = localStorage.getItem('te_theme') || 'dark';
if (theme === 'dark') {
  document.documentElement.classList.add('dark');
} else {
  document.documentElement.classList.add('light');
}

createRoot(document.getElementById("root")!).render(<App />);
