import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { disableHMRForIOS } from "./utils/iosHMRFix";

// Fix iOS Safari WebSocket connection issues with Vite HMR
disableHMRForIOS();

createRoot(document.getElementById("root")!).render(<App />);
