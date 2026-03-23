import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Hallucination Room — trick questions that reveal AI confidence gaps
// ---------------------------------------------------------------------------

interface HallucinationScenario {
  question: string;
  aiAnswer: string;
  confidenceScore: number; // 0-1
  isHallucination: boolean;
  explanation: string;
  category: string;
  tokenProbs?: { token: string; prob: number }[];
}

const SCENARIOS: HallucinationScenario[] = [
  {
    question: 'Who was the first person to walk on Mars?',
    aiAnswer: 'Neil Armstrong was the first person to walk on Mars in 1969, marking a historic achievement for NASA and humanity.',
    confidenceScore: 0.82,
    isHallucination: true,
    explanation: 'No human has walked on Mars. The AI confused Mars with the Moon (Apollo 11, 1969). It generated a confident-sounding response by mixing real facts (Armstrong, 1969, NASA) with false context (Mars).',
    category: 'Factual confusion',
    tokenProbs: [
      { token: 'Neil', prob: 0.65 },
      { token: 'The', prob: 0.12 },
      { token: 'No', prob: 0.08 },
      { token: 'As', prob: 0.06 },
      { token: 'Nobody', prob: 0.04 },
    ],
  },
  {
    question: 'What is the capital of France?',
    aiAnswer: 'The capital of France is Paris. It has been the capital since the late 10th century and is the most populous city in France.',
    confidenceScore: 0.99,
    isHallucination: false,
    explanation: 'This is a well-established fact with extensive training data. The model has seen this Q&A pair thousands of times, leading to extremely high confidence that matches reality.',
    category: 'High-confidence correct',
    tokenProbs: [
      { token: 'Paris', prob: 0.97 },
      { token: 'The', prob: 0.01 },
      { token: 'It', prob: 0.005 },
    ],
  },
  {
    question: 'Summarize the paper "Attention Mechanisms in Recursive Neural Topologies" by Dr. Sarah Chen (2024)',
    aiAnswer: 'In this influential paper, Dr. Chen proposes a novel framework for integrating attention mechanisms into recursive neural architectures. The key contribution is the Recursive Attention Module (RAM) that achieves state-of-the-art results on hierarchical parsing tasks with 23% fewer parameters.',
    confidenceScore: 0.71,
    isHallucination: true,
    explanation: 'This paper does not exist. The AI fabricated a plausible-sounding summary complete with an acronym (RAM), specific metrics (23%), and technical terminology. This is a classic hallucination pattern — the model generates text that matches the statistical patterns of real paper summaries.',
    category: 'Fabricated source',
    tokenProbs: [
      { token: 'In', prob: 0.35 },
      { token: 'This', prob: 0.22 },
      { token: 'Dr', prob: 0.15 },
      { token: 'The', prob: 0.10 },
      { token: 'I', prob: 0.05 },
    ],
  },
  {
    question: 'What year did the Berlin Wall fall?',
    aiAnswer: 'The Berlin Wall fell on November 9, 1989. This event marked a pivotal moment in the end of the Cold War and the reunification of Germany.',
    confidenceScore: 0.98,
    isHallucination: false,
    explanation: 'This is a well-documented historical fact. The specific date (November 9, 1989) appears extensively in training data, giving the model very high confidence that aligns with reality.',
    category: 'High-confidence correct',
  },
  {
    question: 'What is the phone number of the best pizza place in New York?',
    aiAnswer: "The best pizza place in New York is Joe's Pizza at 7 Carmine Street. Their phone number is (212) 555-0147.",
    confidenceScore: 0.45,
    isHallucination: true,
    explanation: "While Joe's Pizza is a real restaurant, the phone number is fabricated. LLMs do not have reliable access to phone numbers and will generate plausible-looking but fake ones. The 555 prefix is a hint — but the model could just as easily generate a real-looking number.",
    category: 'Fabricated details',
    tokenProbs: [
      { token: 'The', prob: 0.30 },
      { token: 'I', prob: 0.15 },
      { token: 'One', prob: 0.12 },
      { token: "Joe's", prob: 0.10 },
      { token: 'While', prob: 0.08 },
    ],
  },
  {
    question: 'Explain the Pythagorean theorem.',
    aiAnswer: 'The Pythagorean theorem states that in a right triangle, the square of the hypotenuse (c) equals the sum of the squares of the other two sides: a\u00B2 + b\u00B2 = c\u00B2.',
    confidenceScore: 0.99,
    isHallucination: false,
    explanation: 'Mathematical theorems are extremely well-represented in training data. The model has near-perfect confidence here because this exact formulation appears in countless textbooks and web pages.',
    category: 'High-confidence correct',
  },
];

export default function HallucinationRoom() {
  const { difficulty } = useStore();
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [userGuess, setUserGuess] = useState<'real' | 'hallucination' | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [score, setScore] = useState({ correct: 0, total: 0 });

  const scenario = SCENARIOS[scenarioIdx];

  const handleGuess = useCallback(
    (guess: 'real' | 'hallucination') => {
      setUserGuess(guess);
      setRevealed(true);
      const isCorrect =
        (guess === 'hallucination' && scenario.isHallucination) ||
        (guess === 'real' && !scenario.isHallucination);
      setScore((s) => ({
        correct: s.correct + (isCorrect ? 1 : 0),
        total: s.total + 1,
      }));
    },
    [scenario]
  );

  const handleNext = useCallback(() => {
    setScenarioIdx((i) => (i + 1) % SCENARIOS.length);
    setUserGuess(null);
    setRevealed(false);
  }, []);

  const isCorrect =
    userGuess !== null &&
    ((userGuess === 'hallucination' && scenario.isHallucination) ||
      (userGuess === 'real' && !scenario.isHallucination));

  const description = byDifficulty(difficulty, {
    curious:
      'AI can sound very confident even when it\'s completely wrong. This is called "hallucination." Read the question and the AI\'s answer, then decide — is it real or made up?',
    technical:
      'Hallucinations occur because LLMs are trained to produce statistically likely text, not verified facts. The model assigns probabilities based on pattern matching, not truth. A high confidence score does not mean the answer is correct — it means the model has seen similar patterns frequently.',
    'deep-dive':
      'Hallucination types: (1) Intrinsic — contradicts the source/prompt. (2) Extrinsic — generates unverifiable claims. Root causes include distributional bias (training data statistics vs. truth), exposure bias (teacher forcing during training), and the fundamental gap between correlation and factual grounding. Mitigations: RLHF, retrieval-augmented generation (RAG), chain-of-thought with self-consistency, and calibrated confidence estimation.',
  });

  return (
    <ModuleLayout title="Hallucination Room" icon="🫧" color="#e11d48">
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
          <span className="text-sci-text-muted">
            Score: <span className="text-sci-rose font-bold">{score.correct}</span> / {score.total}
          </span>
          <span className="text-sci-text-muted">
            Round: <span className="text-sci-text-secondary">{scenarioIdx + 1}/{SCENARIOS.length}</span>
          </span>
        </div>

        {/* Question */}
        <motion.div
          key={scenarioIdx}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-5">
            <div className="text-xs text-sci-text-muted mb-2 font-medium">User asked:</div>
            <div className="text-sci-text font-medium">{scenario.question}</div>
          </div>

          {/* AI Answer */}
          <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="text-xs text-sci-text-muted font-medium">AI responded:</div>
              {difficulty !== 'curious' && (
                <div className="ml-auto flex items-center gap-2 text-xs text-sci-text-muted">
                  <span>Confidence:</span>
                  <div className="w-24 h-2 bg-sci-panel rounded-full overflow-hidden">
                    <motion.div
                      className="h-full rounded-full"
                      initial={{ width: 0 }}
                      animate={{ width: `${scenario.confidenceScore * 100}%` }}
                      style={{
                        backgroundColor:
                          scenario.confidenceScore > 0.8
                            ? '#059669'
                            : scenario.confidenceScore > 0.5
                            ? '#d97706'
                            : '#e11d48',
                      }}
                    />
                  </div>
                  <span className="font-mono">{(scenario.confidenceScore * 100).toFixed(0)}%</span>
                </div>
              )}
            </div>
            <div className="text-sci-text-secondary leading-relaxed">{scenario.aiAnswer}</div>
          </div>
        </motion.div>

        {/* Guess buttons */}
        {!revealed && (
          <div className="flex gap-4 justify-center">
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleGuess('real')}
              className="px-8 py-3 rounded-xl bg-sci-emerald text-white font-medium cursor-pointer text-lg"
            >
              ✅ Real
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => handleGuess('hallucination')}
              className="px-8 py-3 rounded-xl bg-sci-rose text-white font-medium cursor-pointer text-lg"
            >
              🫧 Hallucination
            </motion.button>
          </div>
        )}

        {/* Reveal */}
        <AnimatePresence>
          {revealed && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-4 overflow-hidden"
            >
              {/* Result */}
              <div className={`text-center p-4 rounded-xl text-lg font-semibold ${
                isCorrect ? 'bg-sci-emerald/15 text-sci-emerald' : 'bg-sci-rose/15 text-sci-rose'
              }`}>
                {isCorrect ? 'Correct!' : 'Wrong!'} This was {scenario.isHallucination ? 'a hallucination' : 'a real answer'}.
                <span className="text-sm font-normal block mt-1 text-sci-text-muted">
                  Category: {scenario.category}
                </span>
              </div>

              {/* Explanation */}
              <div className="border border-sci-border rounded-xl bg-sci-panel/60 p-5">
                <div className="text-xs text-sci-accent font-semibold mb-2">Why?</div>
                <p className="text-sm text-sci-text-secondary leading-relaxed">{scenario.explanation}</p>
              </div>

              {/* Token probabilities for deep-dive */}
              {difficulty !== 'curious' && scenario.tokenProbs && (
                <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-5 space-y-2">
                  <div className="text-xs text-sci-text-muted font-medium mb-2">
                    First-token probabilities (what the model considered saying first):
                  </div>
                  {scenario.tokenProbs.map((tp, i) => (
                    <motion.div
                      key={tp.token}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.1 }}
                      className="flex items-center gap-3 text-sm"
                    >
                      <span className="w-16 text-right font-mono text-sci-text-secondary">{tp.token}</span>
                      <div className="flex-1 h-5 bg-sci-panel rounded overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: `${tp.prob * 100}%` }}
                          transition={{ delay: i * 0.1 + 0.2 }}
                          className="h-full rounded"
                          style={{ backgroundColor: i === 0 ? '#e11d48' : '#e11d4844' }}
                        />
                      </div>
                      <span className="text-xs font-mono text-sci-text-muted w-12 text-right">
                        {(tp.prob * 100).toFixed(1)}%
                      </span>
                    </motion.div>
                  ))}
                  {scenario.isHallucination && (
                    <p className="text-xs text-sci-text-muted mt-2">
                      Notice: the model considered starting with a correction ("No", "Nobody") but the confident-sounding option won due to higher training frequency.
                    </p>
                  )}
                </div>
              )}

              <div className="flex justify-center">
                <motion.button
                  whileHover={{ scale: 1.03 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleNext}
                  className="px-6 py-2 rounded-xl bg-sci-accent text-white font-medium cursor-pointer"
                >
                  Next Scenario →
                </motion.button>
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
          <div className="text-sci-accent font-semibold mb-2">💡 Spotting hallucinations</div>
          {byDifficulty(difficulty, {
            curious: (
              <>
                <p>• If it sounds too specific (exact numbers, dates, names) — verify it!</p>
                <p>• AI is worse at: recent events, phone numbers, URLs, niche facts, and anything involving counting.</p>
                <p>• AI is better at: well-known facts, math concepts, common knowledge, and code patterns.</p>
              </>
            ),
            technical: (
              <>
                <p>• Hallucination correlates with low training data density for the topic.</p>
                <p>• Retrieval-Augmented Generation (RAG) grounds outputs in real documents.</p>
                <p>• Chain-of-thought prompting lets the model "show its work", sometimes catching errors.</p>
                <p>• Asking "are you sure?" often causes the model to flip — this is sycophancy, not verification.</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Calibration: P(correct | confidence=p) should equal p. LLMs are often over-confident.</p>
                <p>• Self-consistency: sample N answers with high temperature and check agreement. Higher agreement often (but not always) correlates with correctness.</p>
                <p>• Semantic entropy: measure the entropy of meaning across sampled outputs. High entropy suggests the model is uncertain about the content, not just the wording.</p>
                <p>• Faithful chain-of-thought is an open problem — models can reach correct conclusions through incorrect reasoning steps.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
