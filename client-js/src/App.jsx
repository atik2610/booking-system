
import { useEffect, useState } from 'react'
import './App.css'

function App() {
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch('/api/hello/')
      .then((response) => {
        if (!response.ok) {
          throw new Error('API request failed')
        }
        return response.json()
      })
      .then((data) => {
        setMessage(data.message)
        setLoading(false)
      })
      .catch(() => {
        setError('Unable to connect to Django backend')
        setLoading(false)
      })
  }, [])

  return (
    <div className="app">
      <div className="card">
        <h1>Event Ticket Booking</h1>
        <p>React + Django Integration</p>

        {loading && <p>Connecting to backend...</p>}
        {message && <h2>{message}</h2>}
        {error && <p className="error">{error}</p>}
      </div>
    </div>
  )
}

export default App
