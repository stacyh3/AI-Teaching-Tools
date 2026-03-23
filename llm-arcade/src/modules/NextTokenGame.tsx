import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Next-token prediction game — guess what comes next!
// ---------------------------------------------------------------------------

interface PredictionChallenge {
  prompt: string;
  correctToken: string;
  distribution: { token: string; prob: number }[];
}

const CHALLENGES: PredictionChallenge[] = [
  {
    prompt: 'The capital of France is',
    correctToken: ' Paris',
    distribution: [
      { token: ' Paris', prob: 0.92 },
      { token: ' the', prob: 0.03 },
      { token: ' a', prob: 0.02 },
      { token: ' Lyon', prob: 0.01 },
      { token: ' located', prob: 0.01 },
      { token: ' known', prob: 0.005 },
      { token: ' called', prob: 0.005 },
    ],
  },
  {
    prompt: 'Once upon a',
    correctToken: ' time',
    distribution: [
      { token: ' time', prob: 0.95 },
      { token: ' day', prob: 0.02 },
      { token: ' midnight', prob: 0.01 },
      { token: ' hill', prob: 0.005 },
      { token: ' warm', prob: 0.005 },
      { token: ' night', prob: 0.005 },
      { token: ' cold', prob: 0.005 },
    ],
  },
  {
    prompt: 'She opened the door and saw a large',
    correctToken: ' room',
    distribution: [
      { token: ' room', prob: 0.18 },
      { token: ' dog', prob: 0.12 },
      { token: ' man', prob: 0.11 },
      { token: ' garden', prob: 0.09 },
      { token: ' bear', prob: 0.07 },
      { token: ' crowd', prob: 0.06 },
      { token: ' tree', prob: 0.05 },
    ],
  },
  {
    prompt: 'To be or not to',
    correctToken: ' be',
    distribution: [
      { token: ' be', prob: 0.97 },
      { token: ' do', prob: 0.01 },
      { token: ' have', prob: 0.005 },
      { token: ' say', prob: 0.005 },
      { token: ' mention', prob: 0.003 },
      { token: ' know', prob: 0.003 },
      { token: ' care', prob: 0.004 },
    ],
  },
  {
    prompt: 'The weather today is',
    correctToken: ' going',
    distribution: [
      { token: ' going', prob: 0.22 },
      { token: ' expected', prob: 0.15 },
      { token: ' beautiful', prob: 0.12 },
      { token: ' sunny', prob: 0.10 },
      { token: ' cold', prob: 0.08 },
      { token: ' perfect', prob: 0.07 },
      { token: ' nice', prob: 0.06 },
    ],
  },
  {
    prompt: 'I asked the AI to write a poem about',
    correctToken: ' love',
    distribution: [
      { token: ' love', prob: 0.15 },
      { token: ' the', prob: 0.14 },
      { token: ' a', prob: 0.10 },
      { token: ' nature', prob: 0.08 },
      { token: ' life', prob: 0.07 },
      { token: ' my', prob: 0.06 },
      { token: ' cats', prob: 0.04 },
    ],
  },
];

export default function NextTokenGame() {
  const { difficulty } = useStore();
  const [challengeIdx, setChallengeIdx] = useState(0);
  const [guess, setGuess] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const challenge = CHALLENGES[challengeIdx];

  const handleGuess = useCallback(() => {
    if (!guess.trim()) return;
    setRevealed(true);
    const normalizedGuess = guess.trim().toLowerCase();
    const normalizedCorrect = challenge.correctToken.trim().toLowerCase();
    const isInTop = challenge.distribution.some(
      (d) => d.token.trim().toLowerCase() === normalizedGuess
    );
    const isCorrect = normalizedGuess === normalizedCorrect;

    setScore((s) => ({
      correct: s.correct + (isCorrect ? 2 : isInTop ? 1 : 0),
      total: s.total + 1,
    }));
  }, [guess, challenge]);

  const handleNext = useCallback(() => {
    setChallengeIdx((i) => (i + 1) % CHALLENGES.length);
    setGuess('');
    setRevealed(false);
  }, []);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        if (revealed) handleNext();
        else handleGuess();
      }
    },
    [revealed, handleGuess, handleNext]
  );

  const maxProb = Math.max(...challenge.distribution.map((d) => d.prob));

  const description = byDifficulty(difficulty, {
    curious:
      'Can you guess the next word better than the AI? See the prompt below and type what you think comes next. Then reveal the AI\'s probability distribution — you might be surprised!',
    technical:
      'LLMs generate one token at a time. At each step, they produce a probability distribution over the entire vocabulary (~100k tokens). The "most likely" token is just the argmax — but sampling from the full distribution is what makes outputs creative. Try to match the model\'s top pick.',
    'deep-dive':
      'The output logits z ∈ ℝᵛ are converted to probabilities via softmax: P(xₜ|x₁..xₜ₋₁) = exp(zᵢ)/Σⱼexp(zⱼ). Greedy decoding picks argmax(P). Nucleus sampling (top-p) samples from the smallest set whose cumulative probability ≥ p. The distribution reflects both the training data statistics and the specific context.',
  });

  return (
    <ModuleLayout title="Next-Token Game" icon="🎯" color="#ea580c">
      <div className="max-w-3xl mx-auto space-y-6">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Score */}
        <div className="flex items-center gap-6 text-sm">
          <div className="text-sci-text-muted">
            Score: <span className="text-sci-orange font-bold">{score.correct}</span> / {score.total * 2} possible
          </div>
          <div className="text-sci-text-muted">
            Round: <span className="text-sci-text-secondary">{challengeIdx + 1}/{CHALLENGES.length}</span>
          </div>
        </div>

        {/* Prompt display */}
        <motion.div
          key={challengeIdx}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="border border-sci-border rounded-xl bg-sci-surface/70 p-6"
        >
          <div className="text-xs text-sci-text-muted mb-2 font-medium">Complete this prompt:</div>
          <div className="text-xl text-sci-text font-mono leading-relaxed">
            {challenge.prompt}
            <motion.span
              animate={{ opacity: [1, 0.3, 1] }}
              transition={{ repeat: Infinity, duration: 1.2 }}
              className="text-sci-orange ml-0.5"
            >
              ▍
            </motion.span>
          </div>
        </motion.div>

        {/* Input */}
        <div className="flex gap-3">
          <input
            type="text"
            value={guess}
            onChange={(e) => setGuess(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Your guess for the next word..."
            disabled={revealed}
            className="flex-1"
            style={{ userSelect: 'text' }}
          />
          {!revealed ? (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleGuess}
              className="px-6 py-2 rounded-xl bg-sci-orange text-white font-medium cursor-pointer"
            >
              Guess
            </motion.button>
          ) : (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={handleNext}
              className="px-6 py-2 rounded-xl bg-sci-accent text-white font-medium cursor-pointer"
            >
              Next →
            </motion.button>
          )}
        </div>

        {/* Probability distribution reveal */}
        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              {/* Result feedback */}
              <div className="text-sm">
                {guess.trim().toLowerCase() === challenge.correctToken.trim().toLowerCase() ? (
                  <span className="text-sci-emerald font-semibold">Exact match! You guessed the top token. +2 points</span>
                ) : challenge.distribution.some(
                    (d) => d.token.trim().toLowerCase() === guess.trim().toLowerCase()
                  ) ? (
                  <span className="text-sci-amber font-semibold">Close! Your word is in the top predictions. +1 point</span>
                ) : (
                  <span className="text-sci-rose font-semibold">Not in the top predictions — but the AI might still generate it with low probability!</span>
                )}
              </div>

              {/* Distribution bars */}
              <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-5 space-y-2.5">
                <div className="text-xs text-sci-text-muted font-medium mb-3">
                  Probability distribution (top tokens):
                </div>
                {challenge.distribution.map((d, i) => {
                  const isGuessed = d.token.trim().toLowerCase() === guess.trim().toLowerCase();
                  const isTop = i === 0;
                  return (
                    <motion.div
                      key={d.token}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.08 }}
                      className="flex items-center gap-3"
                    >
                      <div className={`w-20 text-right font-mono text-sm truncate ${
                        isGuessed ? 'text-sci-orange font-bold' : isTop ? 'text-sci-text' : 'text-sci-text-secondary'
                      }`}>
                        {d.token}
                      </div>
                      <div className="flex-1 h-7 bg-sci-panel rounded-md overflow-hidden relative">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${(d.prob / maxProb) * 100}%` }}
                          transition={{ delay: i * 0.08 + 0.2, duration: 0.5, ease: 'easeOut' }}
                          className="h-full rounded-md"
                          style={{
                            background: isGuessed
                              ? '#ea580c'
                              : isTop
                              ? '#6380f5'
                              : '#6380f544',
                          }}
                        />
                        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-mono text-sci-text-muted">
                          {(d.prob * 100).toFixed(1)}%
                        </span>
                      </div>
                      {isGuessed && <span className="text-xs text-sci-orange">← you</span>}
                      {isTop && !isGuessed && <span className="text-xs text-sci-accent">← top</span>}
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Educational note */}
        <motion.div
          key={difficulty}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border border-sci-border rounded-xl bg-sci-panel/60 p-5 text-xs text-sci-text-secondary space-y-2"
        >
          <div className="text-sci-accent font-semibold mb-2">💡 Did you know?</div>
          {byDifficulty(difficulty, {
            curious: (
              <>
                <p>• AI doesn't "know" the answer — it just picks the most likely next word based on patterns.</p>
                <p>• Very predictable phrases (like "once upon a time") have one dominant answer.</p>
                <p>• Open-ended prompts (like "she saw a large...") have many reasonable continuations.</p>
              </>
            ),
            technical: (
              <>
                <p>• The model outputs logits for all ~100k vocabulary tokens at each step.</p>
                <p>• Temperature scaling divides logits by T before softmax, flattening or sharpening the distribution.</p>
                <p>• Beam search keeps the top-k sequences, while sampling adds randomness for creativity.</p>
                <p>• High-entropy distributions (flat probabilities) indicate the model is "uncertain".</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Perplexity = exp(H(P)) where H is cross-entropy. Lower perplexity = more confident predictions.</p>
                <p>• Nucleus sampling (top-p): sample from the smallest token set with cumulative probability ≥ p. Adapts to distribution shape.</p>
                <p>• Repetition penalty modifies logits for already-generated tokens: logit' = logit / θ (θ {'>'} 1 penalizes).</p>
                <p>• Speculative decoding runs a small model to draft tokens, verified in parallel by the large model — same distribution, faster generation.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
