import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Temperature & Sampling Lab — see how randomness shapes AI output
// ---------------------------------------------------------------------------

const PROMPT_SCENARIOS = [
  {
    label: 'Story opener',
    prompt: 'The old lighthouse keeper climbed the stairs and',
    vocab: [
      { token: 'opened', baseLogit: 4.2 },
      { token: 'looked', baseLogit: 3.8 },
      { token: 'saw', baseLogit: 3.5 },
      { token: 'lit', baseLogit: 3.0 },
      { token: 'sighed', baseLogit: 2.2 },
      { token: 'heard', baseLogit: 2.0 },
      { token: 'dropped', baseLogit: 1.5 },
      { token: 'whispered', baseLogit: 1.0 },
      { token: 'danced', baseLogit: 0.3 },
      { token: 'exploded', baseLogit: -0.5 },
    ],
  },
  {
    label: 'Factual',
    prompt: 'The capital of Japan is',
    vocab: [
      { token: 'Tokyo', baseLogit: 8.5 },
      { token: 'the', baseLogit: 2.0 },
      { token: 'a', baseLogit: 1.5 },
      { token: 'known', baseLogit: 1.0 },
      { token: 'located', baseLogit: 0.8 },
      { token: 'Kyoto', baseLogit: 0.5 },
      { token: 'Osaka', baseLogit: 0.3 },
      { token: 'Japan', baseLogit: 0.1 },
      { token: 'called', baseLogit: -0.2 },
      { token: 'beautiful', baseLogit: -1.0 },
    ],
  },
  {
    label: 'Creative',
    prompt: 'The robot felt something it had never experienced:',
    vocab: [
      { token: 'emotion', baseLogit: 3.0 },
      { token: 'fear', baseLogit: 2.8 },
      { token: 'joy', baseLogit: 2.5 },
      { token: 'love', baseLogit: 2.3 },
      { token: 'curiosity', baseLogit: 2.1 },
      { token: 'pain', baseLogit: 1.8 },
      { token: 'warmth', baseLogit: 1.5 },
      { token: 'loneliness', baseLogit: 1.2 },
      { token: 'hunger', baseLogit: 0.5 },
      { token: 'boredom', baseLogit: 0.3 },
    ],
  },
];

function softmax(logits: number[]): number[] {
  const max = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - max));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map((e) => e / sum);
}

function applyTemperature(logits: number[], temp: number): number[] {
  if (temp === 0) {
    // Greedy: max logit gets 1, rest get 0
    const maxIdx = logits.indexOf(Math.max(...logits));
    return logits.map((_, i) => (i === maxIdx ? 100 : -100));
  }
  return logits.map((l) => l / temp);
}

function applyTopK(probs: number[], k: number): number[] {
  if (k <= 0 || k >= probs.length) return probs;
  const sorted = probs.map((p, i) => ({ p, i })).sort((a, b) => b.p - a.p);
  const result = new Array(probs.length).fill(0);
  const topK = sorted.slice(0, k);
  const sum = topK.reduce((a, b) => a + b.p, 0);
  topK.forEach((item) => {
    result[item.i] = item.p / sum;
  });
  return result;
}

function applyTopP(probs: number[], p: number): number[] {
  if (p >= 1) return probs;
  const sorted = probs.map((prob, i) => ({ prob, i })).sort((a, b) => b.prob - a.prob);
  let cumulative = 0;
  const included: typeof sorted = [];
  for (const item of sorted) {
    cumulative += item.prob;
    included.push(item);
    if (cumulative >= p) break;
  }
  const result = new Array(probs.length).fill(0);
  const sum = included.reduce((a, b) => a + b.prob, 0);
  included.forEach((item) => {
    result[item.i] = item.prob / sum;
  });
  return result;
}

function sampleFromDistribution(probs: number[]): number {
  const r = Math.random();
  let cumulative = 0;
  for (let i = 0; i < probs.length; i++) {
    cumulative += probs[i];
    if (r <= cumulative) return i;
  }
  return probs.length - 1;
}

export default function TemperatureLab() {
  const { difficulty } = useStore();
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [temperature, setTemperature] = useState(1.0);
  const [topK, setTopK] = useState(0); // 0 = disabled
  const [topP, setTopP] = useState(1.0); // 1.0 = disabled
  const [sampledTokens, setSampledTokens] = useState<string[]>([]);

  const scenario = PROMPT_SCENARIOS[scenarioIdx];

  const { probs, finalProbs } = useMemo(() => {
    const baseLogits = scenario.vocab.map((v) => v.baseLogit);
    const tempLogits = applyTemperature(baseLogits, temperature);
    const rawProbs = softmax(tempLogits);
    let fp = rawProbs;
    if (topK > 0) fp = applyTopK(fp, topK);
    if (topP < 1) fp = applyTopP(fp, topP);
    return { probs: rawProbs, finalProbs: fp };
  }, [scenario, temperature, topK, topP]);

  const handleSample = useCallback(() => {
    const idx = sampleFromDistribution(finalProbs);
    setSampledTokens((prev) => [...prev.slice(-19), scenario.vocab[idx].token]);
  }, [finalProbs, scenario]);

  const handleSample10 = useCallback(() => {
    const results: string[] = [];
    for (let i = 0; i < 10; i++) {
      const idx = sampleFromDistribution(finalProbs);
      results.push(scenario.vocab[idx].token);
    }
    setSampledTokens((prev) => [...prev, ...results].slice(-20));
  }, [finalProbs, scenario]);

  const resetSamples = useCallback(() => setSampledTokens([]), []);

  const maxProb = Math.max(...finalProbs);

  const description = byDifficulty(difficulty, {
    curious:
      'Temperature controls how "creative" the AI is. Low temperature = safe, predictable answers. High temperature = wild, surprising outputs. Try the slider!',
    technical:
      'Temperature T scales logits before softmax: P(i) = exp(z_i/T) / sum(exp(z_j/T)). T=0 is greedy (argmax). T=1 is the trained distribution. T>1 flattens probabilities (more random). Top-k and top-p (nucleus) sampling further constrain which tokens can be selected.',
    'deep-dive':
      'The temperature-scaled softmax: P(xᵢ) = exp(zᵢ/T) / Σⱼ exp(zⱼ/T). As T→0, this converges to a one-hot on argmax. As T→∞, it converges to uniform. Top-p (nucleus) sampling selects the smallest set V* where Σᵢ∈V* P(xᵢ) ≥ p, then renormalizes. This adapts to distribution entropy — sharp distributions keep few tokens, flat ones keep more.',
  });

  return (
    <ModuleLayout title="Temperature Lab" icon="🌡️" color="#d97706">
      <div className="max-w-3xl mx-auto space-y-6">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Scenario picker */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-sci-text-muted font-medium">Scenario:</span>
          {PROMPT_SCENARIOS.map((s, i) => (
            <motion.button
              key={s.label}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => { setScenarioIdx(i); resetSamples(); }}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                scenarioIdx === i
                  ? 'bg-sci-amber text-white'
                  : 'bg-sci-surface text-sci-text-secondary border border-sci-border'
              }`}
            >
              {s.label}
            </motion.button>
          ))}
        </div>

        {/* Prompt display */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4">
          <div className="text-xs text-sci-text-muted mb-1">Prompt:</div>
          <div className="text-lg text-sci-text font-mono">{scenario.prompt} <span className="text-sci-amber">___</span></div>
        </div>

        {/* Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Temperature slider */}
          <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 space-y-2">
            <div className="flex justify-between text-xs">
              <span className="text-sci-text-muted font-medium">Temperature</span>
              <span className="text-sci-amber font-bold">{temperature.toFixed(2)}</span>
            </div>
            <input
              type="range"
              min={0}
              max={2}
              step={0.05}
              value={temperature}
              onChange={(e) => setTemperature(Number(e.target.value))}
              className="w-full accent-sci-amber"
              title="Temperature"
            />
            <div className="flex justify-between text-[10px] text-sci-text-muted">
              <span>Greedy (0)</span>
              <span>Normal (1)</span>
              <span>Creative (2)</span>
            </div>
          </div>

          {/* Top-K */}
          {difficulty !== 'curious' && (
            <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-sci-text-muted font-medium">Top-K</span>
                <span className="text-sci-teal font-bold">{topK === 0 ? 'Off' : topK}</span>
              </div>
              <input
                type="range"
                min={0}
                max={10}
                step={1}
                value={topK}
                onChange={(e) => setTopK(Number(e.target.value))}
                className="w-full accent-sci-teal"
                title="Top-K"
              />
              <div className="flex justify-between text-[10px] text-sci-text-muted">
                <span>Off</span>
                <span>Only top 10</span>
              </div>
            </div>
          )}

          {/* Top-P */}
          {difficulty !== 'curious' && (
            <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-sci-text-muted font-medium">Top-P (Nucleus)</span>
                <span className="text-sci-purple font-bold">{topP.toFixed(2)}</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={topP}
                onChange={(e) => setTopP(Number(e.target.value))}
                className="w-full accent-sci-purple"
                title="Top-P"
              />
              <div className="flex justify-between text-[10px] text-sci-text-muted">
                <span>Narrow (0.1)</span>
                <span>Full (1.0)</span>
              </div>
            </div>
          )}
        </div>

        {/* Probability bars */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-5 space-y-2">
          <div className="text-xs text-sci-text-muted font-medium mb-3">Probability distribution:</div>
          {scenario.vocab.map((v, i) => {
            const prob = finalProbs[i];
            const rawProb = probs[i];
            const isZeroed = prob === 0 && rawProb > 0;
            return (
              <motion.div key={v.token} className="flex items-center gap-3" layout>
                <div className={`w-24 text-right font-mono text-sm ${prob > 0 ? 'text-sci-text-secondary' : 'text-sci-text-muted line-through'}`}>
                  {v.token}
                </div>
                <div className="flex-1 h-6 bg-sci-panel rounded-md overflow-hidden relative">
                  <motion.div
                    className="h-full rounded-md"
                    animate={{ width: `${(prob / (maxProb || 1)) * 100}%` }}
                    transition={{ duration: 0.3 }}
                    style={{
                      background: isZeroed
                        ? 'transparent'
                        : prob === maxProb
                        ? '#d97706'
                        : '#d9770644',
                    }}
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-mono text-sci-text-muted">
                    {(prob * 100).toFixed(1)}%
                  </span>
                </div>
                {isZeroed && (
                  <span className="text-[10px] text-sci-rose">filtered</span>
                )}
              </motion.div>
            );
          })}
        </div>

        {/* Sampling */}
        <div className="flex flex-wrap items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleSample}
            className="px-5 py-2 rounded-xl bg-sci-amber text-white font-medium cursor-pointer"
          >
            Sample 1
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={handleSample10}
            className="px-5 py-2 rounded-xl bg-sci-amber/70 text-white font-medium cursor-pointer"
          >
            Sample 10
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.03 }}
            whileTap={{ scale: 0.97 }}
            onClick={resetSamples}
            className="px-4 py-2 rounded-xl bg-sci-surface text-sci-text-secondary border border-sci-border cursor-pointer text-sm"
          >
            Clear
          </motion.button>
        </div>

        {/* Sampled tokens */}
        <AnimatePresence>
          {sampledTokens.length > 0 && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 overflow-hidden"
            >
              <div className="text-xs text-sci-text-muted font-medium mb-2">Sampled tokens:</div>
              <div className="flex flex-wrap gap-1.5">
                {sampledTokens.map((token, i) => (
                  <motion.span
                    key={`${i}-${token}`}
                    initial={{ opacity: 0, scale: 0.5 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="px-2.5 py-1 rounded-lg bg-sci-amber/20 text-sci-amber font-mono text-sm"
                  >
                    {token}
                  </motion.span>
                ))}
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
          <div className="text-sci-accent font-semibold mb-2">💡 In practice</div>
          {byDifficulty(difficulty, {
            curious: (
              <>
                <p>• ChatGPT uses temperature ≈ 0.7 for chat — a balance between predictable and creative.</p>
                <p>• Code generation typically uses lower temperature (0-0.2) for accuracy.</p>
                <p>• Creative writing uses higher temperature (0.8-1.2) for variety.</p>
              </>
            ),
            technical: (
              <>
                <p>• Top-k keeps exactly k highest-probability tokens. Simple but doesn't adapt to distribution shape.</p>
                <p>• Top-p (nucleus) adapts — for peaked distributions it keeps few tokens, for flat ones it keeps many.</p>
                <p>• Temperature + top-p combined: temperature reshapes distribution, top-p truncates the tail.</p>
                <p>• Typical sampling selects tokens near the expected information content, avoiding both boring and bizarre outputs.</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Mirostat: targets a specific perplexity by dynamically adjusting the sampling threshold.</p>
                <p>• Classifier-Free Guidance (CFG): blends conditional and unconditional logits: z' = z_unconditional + w * (z_conditional - z_unconditional).</p>
                <p>• Contrastive decoding: penalizes tokens that a weaker model would also predict, boosting tokens that require the larger model's capabilities.</p>
                <p>• Min-p sampling: filters tokens below min_p * max_prob, an adaptive alternative to top-k that scales with confidence.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
