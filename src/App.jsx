import React, { useState } from "react";
import MainLayout from "./layouts/mainLayout/MainLayout";
import LoginPage from "./pages/auth/LoginPage";
import "./App.css";

function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem("aura_user_session");
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });

  const handleLoginSuccess = (userData) => {
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem("aura_user_session");
    setUser(null);
  };

  const handleSkipLogin = () => {
    const demoDoctor = {
      username: "bs.trannam",
      fullName: "BS. CK2 Trần Hoàng Nam",
      role: "doctor",
      department: "Trưởng khoa Ngoại Tim Mạch PK-102",
    };
    localStorage.setItem("aura_user_session", JSON.stringify(demoDoctor));
    setUser(demoDoctor);
  };

  if (!user) {
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onSkipLogin={handleSkipLogin}
      />
    );
  }

  return <MainLayout user={user} onLogout={handleLogout} />;
}

export default App;
