import { Routes, Route } from 'react-router-dom'
import './App.css'
import StatusBar from './components/StatusBar'
import Home from './pages/Home'
import Diagnostico from './pages/Diagnostico'
import Fotos from './pages/Fotos'
import Resultado from './pages/Resultado'
import Feedback from './pages/Feedback'

function App() {
  return (
    <div className="app">
      <StatusBar />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/diagnostico" element={<Diagnostico />} />
        <Route path="/fotos" element={<Fotos />} />
        <Route path="/resultado" element={<Resultado />} />
        <Route path="/feedback" element={<Feedback />} />
      </Routes>
    </div>
  )
}

export default App
