import { BrowserRouter } from 'react-router-dom'
import { ToastProvider } from './components/Toast/Toast'
import AppRoutes from './routers'

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AppRoutes />
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
