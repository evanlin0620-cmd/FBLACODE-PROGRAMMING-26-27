import '@fontsource/allo/400.css'
import '@fontsource/allo/500.css'
import '@fontsource/allo/600.css'
import '@fontsource/allo/700.css'
import '@fontsource/allo/800.css'
import './assets/main.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
)
