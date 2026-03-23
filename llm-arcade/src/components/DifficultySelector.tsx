import { motion } from 'framer-motion';
import { useStore, type Difficulty } from '../store/useStore';

const levels: { key: Difficulty; label: string; desc: string }[] = [
  { key: 'curious', label: 'Curious', desc: 'Plain English, no jargon' },
  { key: 'technical', label: 'Technical', desc: 'Real terms & light math' },
  { key: 'deep-dive', label: 'Deep Dive', desc: 'Formulas & architecture' },
];

export default function DifficultySelector() {
  const { difficulty, setDifficulty } = useStore();

  return (
    <div className="flex gap-3 justify-center">
      {levels.map((lvl) => {
        const active = difficulty === lvl.key;
        return (
          <motion.button
            key={lvl.key}
            onClick={() => setDifficulty(lvl.key)}
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            className={`
              px-5 py-3 rounded-xl text-sm transition-all duration-200 cursor-pointer
              ${active
                ? 'bg-sci-accent text-white shadow-md shadow-sci-accent/20'
                : 'bg-sci-surface/60 border border-sci-border text-sci-text-secondary hover:border-sci-accent/40 hover:text-sci-text'
              }
            `}
          >
            <div className="text-base font-semibold">{lvl.label}</div>
            <div className="text-xs opacity-60 mt-1">{lvl.desc}</div>
          </motion.button>
        );
      })}
    </div>
  );
}
