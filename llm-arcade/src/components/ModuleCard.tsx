import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';

interface ModuleCardProps {
  id: string;
  title: string;
  icon: string;
  description: string;
  color: string;
  index: number;
  ready: boolean;
}

export default function ModuleCard({ id, title, icon, description, color, index, ready }: ModuleCardProps) {
  const navigate = useNavigate();

  return (
    <motion.button
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.08 * index, duration: 0.4, ease: 'easeOut' }}
      whileHover={ready ? { scale: 1.03, y: -3 } : {}}
      whileTap={ready ? { scale: 0.97 } : {}}
      onClick={() => ready && navigate(`/module/${id}`)}
      className={`
        relative flex flex-col items-center gap-3 p-6 rounded-2xl border
        bg-sci-surface/70 backdrop-blur-sm
        transition-all duration-200 text-left w-full
        ${ready
          ? 'cursor-pointer border-sci-border hover:shadow-lg hover:shadow-black/5 hover:border-transparent'
          : 'cursor-not-allowed opacity-40 border-sci-border/50'}
      `}
      style={{
        borderColor: ready ? undefined : undefined,
      }}
    >
      <div className="text-4xl">{icon}</div>
      <div
        className="font-semibold text-base"
        style={{ color: ready ? color : '#94a3b8' }}
      >
        {title}
      </div>
      <div className="text-xs text-sci-text-muted text-center leading-relaxed">
        {description}
      </div>
      {!ready && (
        <div className="absolute top-2 right-2 text-[10px] text-sci-text-muted font-medium">
          Coming soon
        </div>
      )}
    </motion.button>
  );
}
