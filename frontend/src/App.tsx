import { useState } from 'react'
import './App.css'
import { PaginaPrincipal } from './pages/pagina-principal/pagina_principal'
import { Favicon } from './components_generales/Favicon'
import { Login } from './features/auth/pages/Login'
import { Register } from './features/auth/pages/Register'

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return !!localStorage.getItem('access');
  });

  const [showRegister, setShowRegister] = useState(false);

  const handleLogin = () => {
    setIsAuthenticated(true);
  };

  const handleLogout = () => {
    localStorage.removeItem('access');
    localStorage.removeItem('refresh');
    setIsAuthenticated(false);
  };

  if (isAuthenticated) {
    return (
      <>
        <Favicon />
        <PaginaPrincipal onLogout={handleLogout} />
      </>
    );
  }

  return (
    <>
      <Favicon />
      {showRegister ? (
        <Register 
          onBackToLogin={() => setShowRegister(false)} 
          onRegisterSuccess={() => setShowRegister(false)}
        />
      ) : (
        <Login 
          onSignIn={handleLogin} 
          onRegister={() => setShowRegister(true)}
        />
      )}
    </>
  );
}

export default App
