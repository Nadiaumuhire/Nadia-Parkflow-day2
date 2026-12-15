import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ParkingProvider } from './context/ParkingContext.jsx'
import App from './App.jsx'
import './styles.css'
createRoot(document.getElementById('root')).render(<StrictMode><ParkingProvider><App /></ParkingProvider></StrictMode>)
