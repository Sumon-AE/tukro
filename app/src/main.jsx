import { createRoot } from "react-dom/client";
import "./proto.css";
import "./app.css";
import App from "./App";
import { ToastProvider } from "./ui";
createRoot(document.getElementById("root")).render(<ToastProvider><App /></ToastProvider>);
