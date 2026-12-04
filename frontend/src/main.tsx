import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import "./styles.css";   // Midnight Chess design system (loads first)
import "./index.css";    // Tailwind CSS (loads last, utilities can override)
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
