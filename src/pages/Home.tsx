import { useNavigate } from 'react-router-dom'
import './Home.css'

export default function Home() {
  const navigate = useNavigate()

  return (
    <div className="home">
      <div className="home-hero">
        <div className="home-icon">🌱</div>
        <h1 className="home-title">SemeIA</h1>
        <p className="home-subtitle">Diagnóstico de lavoura com inteligência artificial</p>
      </div>

      <div className="home-description">
        <p>
          Tire uma foto da planta com problema e receba orientações em segundos.
          Simples, rápido e feito para o campo.
        </p>
      </div>

      <div className="home-actions">
        <button
          className="btn-primary"
          onClick={() => navigate('/diagnostico')}
        >
          Iniciar Diagnóstico
        </button>
      </div>

      <p className="home-disclaimer">
        Este aplicativo é um suporte inicial e não substitui a orientação de um agrônomo.
      </p>
    </div>
  )
}
