import React, { Suspense, lazy, useEffect, useState } from "react";
import ReactDOM from "react-dom/client";
import App from "./emy-website.jsx";
import "./site.css";

// The admin (and Firebase with it) only loads on #/admin, not for visitors.
const AdminPanel = import.meta.env.MODE === "preview" ? null : lazy(() => import("./AdminPanel.jsx"));

function Root() {
  const [admin, setAdmin] = useState(window.location.hash === "#/admin");
  useEffect(() => {
    const f = () => setAdmin(window.location.hash === "#/admin");
    window.addEventListener("hashchange", f);
    return () => window.removeEventListener("hashchange", f);
  }, []);
  return admin && AdminPanel ? <Suspense fallback={null}><AdminPanel /></Suspense> : <App />;
}

ReactDOM.createRoot(document.getElementById("root")).render(<Root />);
