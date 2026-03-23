import { useEffect, useCallback, useRef } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import MatrixRain from './components/MatrixRain';
import HomeScreen from './components/HomeScreen';
import TokenizerPlayground from './modules/TokenizerPlayground';
import EmbeddingExplorer from './modules/EmbeddingExplorer';
import AttentionVisualizer from './modules/AttentionVisualizer';
import NextTokenGame from './modules/NextTokenGame';
import ContextWindow from './modules/ContextWindow';
import TemperatureLab from './modules/TemperatureLab';
import HallucinationRoom from './modules/HallucinationRoom';
import ApiToolLab from './modules/ApiToolLab';

const IDLE_TIMEOUT = 60_000; // 60 seconds

function App() {
  const navigate = useNavigate();
  const location = useLocation();
  const timerRef = useRef<number | null>(null);

  const resetIdle = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    // Only set idle timer when NOT on home screen
    if (location.pathname !== '/') {
      timerRef.current = window.setTimeout(() => {
        navigate('/');
      }, IDLE_TIMEOUT);
    }
  }, [navigate, location.pathname]);

  useEffect(() => {
    resetIdle();
    const events = ['mousedown', 'mousemove', 'keydown', 'touchstart', 'scroll'];
    events.forEach((e) => window.addEventListener(e, resetIdle));
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      events.forEach((e) => window.removeEventListener(e, resetIdle));
    };
  }, [resetIdle]);

  return (
    <div>
      <MatrixRain />
      <Routes>
        <Route path="/" element={<HomeScreen />} />
        <Route path="/module/tokenizer" element={<TokenizerPlayground />} />
        <Route path="/module/embeddings" element={<EmbeddingExplorer />} />
        <Route path="/module/attention" element={<AttentionVisualizer />} />
        <Route path="/module/prediction" element={<NextTokenGame />} />
        <Route path="/module/context" element={<ContextWindow />} />
        <Route path="/module/temperature" element={<TemperatureLab />} />
        <Route path="/module/hallucination" element={<HallucinationRoom />} />
        <Route path="/module/api-tools" element={<ApiToolLab />} />
      </Routes>
    </div>
  );
}

export default App;
