import { motion } from 'framer-motion';
import DifficultySelector from './DifficultySelector';
import ModuleCard from './ModuleCard';

const modules = [
  {
    id: 'tokenizer',
    title: 'Tokenizer Playground',
    icon: '🔤',
    description: 'See how text breaks into tokens — the building blocks AI actually reads.',
    color: '#4f6df5',
    ready: true,
  },
  {
    id: 'embeddings',
    title: 'Embedding Space',
    icon: '🧭',
    description: 'Explore word meanings as points in 3D space. Discover hidden connections.',
    color: '#0d9488',
    ready: true,
  },
  {
    id: 'attention',
    title: 'Attention Visualizer',
    icon: '🔗',
    description: 'Watch how words relate to each other through attention patterns.',
    color: '#7c3aed',
    ready: true,
  },
  {
    id: 'prediction',
    title: 'Next-Token Game',
    icon: '🎯',
    description: 'Guess the next word. See probability distributions. Beat the model.',
    color: '#ea580c',
    ready: true,
  },
  {
    id: 'context',
    title: 'Context Window',
    icon: '📐',
    description: 'Visualize the memory limit. Fill it up and see what gets forgotten.',
    color: '#e11d48',
    ready: true,
  },
  {
    id: 'temperature',
    title: 'Temperature Lab',
    icon: '🌡️',
    description: 'Adjust randomness. Watch outputs shift from precise to creative.',
    color: '#d97706',
    ready: true,
  },
  {
    id: 'hallucination',
    title: 'Hallucination Room',
    icon: '🔍',
    description: 'Ask tricky questions. Examine why AI sometimes gets things wrong.',
    color: '#e11d48',
    ready: true,
  },
  {
    id: 'api-tools',
    title: 'API & Tool Use Lab',
    icon: '🧩',
    description: 'Build API calls. See how models decide which tools to use.',
    color: '#059669',
    ready: true,
  },
];

export default function HomeScreen() {
  return (
    <div className="relative z-10 flex flex-col items-center justify-center min-h-screen px-6 py-8">
      {/* Title */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="text-center mb-10"
      >
        <h1 className="text-5xl md:text-7xl font-bold text-sci-text tracking-tight">
          LLM Arcade
        </h1>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4, duration: 0.8 }}
          className="text-sci-text-secondary text-lg mt-3 font-light"
        >
          Explore how large language models work
        </motion.p>
      </motion.div>

      {/* Difficulty Selector */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3, duration: 0.6 }}
        className="mb-10"
      >
        <p className="text-center text-sci-text-muted text-xs font-medium mb-3 tracking-wide uppercase">
          Choose your depth
        </p>
        <DifficultySelector />
      </motion.div>

      {/* Module Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl w-full">
        {modules.map((mod, i) => (
          <ModuleCard key={mod.id} {...mod} index={i} />
        ))}
      </div>

      {/* Footer hint */}
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1.5, duration: 1 }}
        className="mt-8 text-xs text-sci-text-muted"
      >
        Tap a module to begin &middot; Returns to home after 60s idle
      </motion.p>
    </div>
  );
}
