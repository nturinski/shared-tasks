import { Routes, Route } from "react-router-dom";
import { useState, useEffect } from "react";
import ActivitiesPage from "./pages/ActivitiesPage";
import CalendarPage from "./pages/CalendarPage";
import SettingsPage from "./pages/SettingsPage";
import PasswordGate from "./components/PasswordGate";
import NamePrompt from "./components/NamePrompt";
import Nav from "./components/Nav";
import { api } from "./api/client";

export default function App() {
  const [authenticated, setAuthenticated] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [displayName, setDisplayName] = useState(() => {
    return localStorage.getItem("displayName") || "";
  });

  useEffect(() => {
    api
      .session()
      .then((res) => setAuthenticated(res.authenticated))
      .catch(() => setAuthenticated(false))
      .finally(() => setCheckingAuth(false));
  }, []);

  const handleLogin = () => setAuthenticated(true);
  const handleNameSet = (name: string) => {
    localStorage.setItem("displayName", name);
    setDisplayName(name);
  };

  if (checkingAuth) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!authenticated) {
    return <PasswordGate onSuccess={handleLogin} />;
  }

  if (!displayName) {
    return <NamePrompt onSubmit={handleNameSet} />;
  }

  return (
    <div className="min-h-screen bg-surface">
      <Nav displayName={displayName} />
      <main className="max-w-4xl mx-auto px-4 py-6">
        <Routes>
          <Route path="/" element={<ActivitiesPage displayName={displayName} />} />
          <Route path="/calendar" element={<CalendarPage />} />
          <Route path="/settings" element={<SettingsPage displayName={displayName} onNameChange={handleNameSet} onLogout={() => setAuthenticated(false)} />} />
        </Routes>
      </main>
    </div>
  );
}
