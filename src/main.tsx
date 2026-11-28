import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import { applyAppearance } from './lib/theme'
import { useUi } from './store/useUi'

applyAppearance(useUi.getState().appearance)
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
