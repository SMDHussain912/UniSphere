import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/plus-jakarta-sans'
import './index.css'
import './studio.css'
import './orbit.css'
import './workspace.css'
import App from './App.jsx'
import './workbench.css'
import { AuthProvider } from './auth/AuthContext'
import { ThemeProvider } from './app/providers/ThemeProvider'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <AuthProvider>
        <App />
      </AuthProvider>
    </ThemeProvider>
  </StrictMode>,
)
