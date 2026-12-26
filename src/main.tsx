import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./material/setup";
import "./styles/m3.css";
import "./material/nav-rail.css";
import { AuthProvider } from "./context/AuthContext";

// Build marker: force a fresh asset upload with native Content-Type headers.
document.documentElement.dataset.app = "mentatarot";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);