import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AudioProvider } from './contexts/AudioContext'
import SmoothScroll from './components/SmoothScroll'
import Layout from './components/Layout'
import Home from './pages/Home'
import MenPage from './pages/MenPage'

export default function App() {
  return (
    <AudioProvider>
      <SmoothScroll>
        <BrowserRouter>
          <Routes>
            <Route element={<Layout />}>
              <Route path="/" element={<Home />} />
              <Route path="/men-product" element={<MenPage />} />
            </Route>
          </Routes>
        </BrowserRouter>
      </SmoothScroll>
    </AudioProvider>
  )
}