import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import DifficultySelector from './DifficultySelector';

interface ModuleLayoutProps {
  title: string;
  icon: string;
  color: string;
  children: React.ReactNode;
}

export default function ModuleLayout({ title, icon, color, children }: ModuleLayoutProps) {
  const navigate = useNavigate();
  const { difficulty } = useStore();

  return (
    <div className="relative z-10 flex flex-col h-screen">
      {/* Header bar */}
      <motion.header
        initial={{ opacity: 0, y: -10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between px-6 py-3 border-b border-sci-border bg-sci-surface/80 backdrop-blur-sm"
      >
        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => navigate('/')}
          className="flex items-center gap-2 text-sci-text-secondary hover:text-sci-accent transition-colors text-sm cursor-pointer"
        >
          <span className="text-lg">←</span>
          <span className="font-medium">Home</span>
        </motion.button>

        <div className="flex items-center gap-3">
          <span className="text-2xl">{icon}</span>
          <h2 className="font-semibold text-lg" style={{ color }}>
            {title}
          </h2>
        </div>

        <div className="flex items-center gap-4">
          <span className="text-xs text-sci-text-muted font-medium uppercase">{difficulty}</span>
          <DifficultySelector />
        </div>
      </motion.header>

      {/* Module content */}
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.2 }}
        className="flex-1 overflow-auto p-6"
      >
        {children}
      </motion.main>
    </div>
  );
}
