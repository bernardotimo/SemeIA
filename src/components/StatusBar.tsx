import { useOnlineStatus } from '../hooks/useOnlineStatus'
import './StatusBar.css'

export default function StatusBar() {
  const isOnline = useOnlineStatus()

  return (
    <div className={`status-bar ${isOnline ? 'status-bar--online' : 'status-bar--offline'}`}>
      <span className="status-dot" />
      <span className="status-text">{isOnline ? 'Online' : 'Sem conexão'}</span>
    </div>
  )
}
