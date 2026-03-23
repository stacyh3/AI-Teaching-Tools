import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Simulated self-attention visualization
// ---------------------------------------------------------------------------

interface AttentionExample {
  tokens: string[];
  // attention[i][j] = how much token i attends to token j (0-1)
  heads: { name: string; weights: number[][] }[];
}

const EXAMPLES: { label: string; data: AttentionExample }[] = [
  {
    label: 'The cat sat on the mat',
    data: {
      tokens: ['The', 'cat', 'sat', 'on', 'the', 'mat'],
      heads: [
        {
          name: 'Position',
          weights: [
            [0.6, 0.15, 0.1, 0.05, 0.05, 0.05],
            [0.2, 0.5, 0.15, 0.05, 0.05, 0.05],
            [0.1, 0.3, 0.4, 0.1, 0.05, 0.05],
            [0.05, 0.05, 0.3, 0.4, 0.1, 0.1],
            [0.05, 0.05, 0.05, 0.15, 0.5, 0.2],
            [0.05, 0.05, 0.05, 0.15, 0.2, 0.5],
          ],
        },
        {
          name: 'Syntax',
          weights: [
            [0.1, 0.7, 0.1, 0.03, 0.03, 0.04],
            [0.1, 0.1, 0.6, 0.05, 0.05, 0.1],
            [0.05, 0.6, 0.1, 0.1, 0.05, 0.1],
            [0.05, 0.05, 0.6, 0.1, 0.1, 0.1],
            [0.05, 0.05, 0.05, 0.1, 0.1, 0.65],
            [0.1, 0.05, 0.3, 0.1, 0.15, 0.3],
          ],
        },
        {
          name: 'Semantics',
          weights: [
            [0.3, 0.1, 0.05, 0.05, 0.4, 0.1],
            [0.05, 0.3, 0.1, 0.05, 0.05, 0.45],
            [0.1, 0.1, 0.4, 0.2, 0.1, 0.1],
            [0.1, 0.05, 0.3, 0.3, 0.1, 0.15],
            [0.5, 0.05, 0.05, 0.1, 0.2, 0.1],
            [0.05, 0.5, 0.1, 0.1, 0.05, 0.2],
          ],
        },
      ],
    },
  },
  {
    label: 'It is cold because it is winter',
    data: {
      tokens: ['It', 'is', 'cold', 'because', 'it', 'is', 'winter'],
      heads: [
        {
          name: 'Coreference',
          weights: [
            [0.5, 0.1, 0.1, 0.05, 0.15, 0.05, 0.05],
            [0.2, 0.3, 0.2, 0.1, 0.05, 0.1, 0.05],
            [0.15, 0.15, 0.3, 0.1, 0.1, 0.1, 0.1],
            [0.05, 0.05, 0.3, 0.2, 0.05, 0.05, 0.3],
            [0.55, 0.05, 0.05, 0.1, 0.15, 0.05, 0.05],
            [0.05, 0.5, 0.05, 0.05, 0.1, 0.15, 0.1],
            [0.1, 0.05, 0.35, 0.15, 0.05, 0.05, 0.25],
          ],
        },
        {
          name: 'Causal',
          weights: [
            [0.4, 0.2, 0.15, 0.1, 0.05, 0.05, 0.05],
            [0.1, 0.3, 0.3, 0.1, 0.05, 0.1, 0.05],
            [0.1, 0.1, 0.2, 0.1, 0.1, 0.1, 0.3],
            [0.05, 0.05, 0.35, 0.2, 0.05, 0.05, 0.25],
            [0.1, 0.05, 0.1, 0.2, 0.2, 0.15, 0.2],
            [0.05, 0.05, 0.1, 0.15, 0.1, 0.2, 0.35],
            [0.05, 0.05, 0.3, 0.2, 0.05, 0.1, 0.25],
          ],
        },
      ],
    },
  },
];

function getOpacity(weight: number): number {
  return Math.max(0.05, Math.min(1, weight * 1.5));
}

function getLineWidth(weight: number): number {
  return Math.max(0.5, weight * 6);
}

export default function AttentionVisualizer() {
  const { difficulty } = useStore();
  const [exampleIdx, setExampleIdx] = useState(0);
  const [headIdx, setHeadIdx] = useState(0);
  const [hoveredToken, setHoveredToken] = useState<number | null>(null);

  const example = EXAMPLES[exampleIdx].data;
  const head = example.heads[headIdx % example.heads.length];
  const tokens = example.tokens;
  const weights = head.weights;

  // Which connections to show
  const connections = useMemo(() => {
    const conns: { from: number; to: number; weight: number }[] = [];
    const sourceTokens = hoveredToken !== null ? [hoveredToken] : tokens.map((_, i) => i);

    for (const i of sourceTokens) {
      for (let j = 0; j < tokens.length; j++) {
        if (weights[i][j] > 0.08) {
          conns.push({ from: i, to: j, weight: weights[i][j] });
        }
      }
    }
    return conns;
  }, [hoveredToken, tokens, weights]);

  const description = byDifficulty(difficulty, {
    curious:
      'When AI reads a sentence, each word looks at every other word to figure out what\'s important. The lines below show which words are paying attention to which. Thicker lines = stronger attention. Hover over a word to see where it\'s looking.',
    technical:
      'Self-attention computes a weighted sum of value vectors, where weights come from dot-product similarity between query and key vectors. Each "head" learns different attention patterns — some track syntax, others track coreference or semantics. Toggle between heads to see different patterns.',
    'deep-dive':
      'Attention(Q,K,V) = softmax(QK^T / √d_k)V. Multi-head attention runs h parallel heads with different learned projections: W_Q, W_K, W_V ∈ ℝ^(d×d_k). Results are concatenated and projected. GPT-4 likely uses ~96 heads across 96 layers. Causal masking prevents attending to future tokens during generation.',
  });

  return (
    <ModuleLayout title="Attention Visualizer" icon="🔗" color="#7c3aed">
      <div className="max-w-4xl mx-auto space-y-6">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Controls */}
        <div className="flex flex-wrap gap-3 items-center">
          <span className="text-xs text-sci-text-muted">Sentence:</span>
          {EXAMPLES.map((ex, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { setExampleIdx(i); setHeadIdx(0); setHoveredToken(null); }}
              className={`px-3 py-1.5 text-xs font-mono rounded-lg border transition-all cursor-pointer
                ${exampleIdx === i
                  ? 'border-sci-purple text-sci-purple bg-sci-purple/15'
                  : 'border-sci-border text-sci-text-secondary'}`}
            >
              {ex.label}
            </motion.button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <span className="text-xs text-sci-text-muted">Attention head:</span>
          {example.heads.map((h, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { setHeadIdx(i); setHoveredToken(null); }}
              className={`px-3 py-1.5 text-xs rounded-lg border transition-all cursor-pointer
                ${headIdx === i
                  ? 'border-sci-purple text-sci-purple bg-sci-purple/15'
                  : 'border-sci-border text-sci-text-secondary'}`}
            >
              {h.name}
            </motion.button>
          ))}
        </div>

        {/* Visualization */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-6 min-h-[300px]">
          <svg
            viewBox={`0 0 ${tokens.length * 120 + 40} 260`}
            className="w-full h-auto"
            style={{ maxHeight: 340 }}
          >
            {/* Source tokens (top) */}
            {tokens.map((tok, i) => {
              const x = 60 + i * 120;
              const isHovered = hoveredToken === i;
              return (
                <g key={`src-${i}`}>
                  <rect
                    x={x - 35}
                    y={10}
                    width={70}
                    height={32}
                    rx={8}
                    fill={isHovered ? '#7c3aed22' : '#232740'}
                    stroke={isHovered ? '#7c3aed' : '#2e3354'}
                    strokeWidth={isHovered ? 2 : 1}
                    onMouseEnter={() => setHoveredToken(i)}
                    onMouseLeave={() => setHoveredToken(null)}
                    style={{ cursor: 'pointer' }}
                  />
                  <text
                    x={x}
                    y={31}
                    textAnchor="middle"
                    fill={isHovered ? '#c4b5fd' : '#94a3b8'}
                    fontSize={13}
                    fontFamily="Inter, system-ui"
                    fontWeight={isHovered ? 600 : 400}
                    style={{ pointerEvents: 'none' }}
                  >
                    {tok}
                  </text>
                </g>
              );
            })}

            {/* Connection arcs */}
            {connections.map((conn, ci) => {
              const x1 = 60 + conn.from * 120;
              const x2 = 60 + conn.to * 120;
              const y1 = 46;
              const y2 = 210;
              const alpha = getOpacity(conn.weight);
              const lw = getLineWidth(conn.weight);
              const midY = 128;

              return (
                <path
                  key={ci}
                  d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                  fill="none"
                  stroke={`rgba(124, 58, 237, ${alpha})`}
                  strokeWidth={lw}
                />
              );
            })}

            {/* Target tokens (bottom) */}
            {tokens.map((tok, i) => {
              const x = 60 + i * 120;
              const isTarget = connections.some((c) => c.to === i);
              return (
                <g key={`tgt-${i}`}>
                  <rect
                    x={x - 35}
                    y={206}
                    width={70}
                    height={32}
                    rx={8}
                    fill={isTarget ? '#7c3aed15' : '#232740'}
                    stroke={isTarget ? '#7c3aed88' : '#2e3354'}
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={227}
                    textAnchor="middle"
                    fill={isTarget ? '#c4b5fd' : '#64748b'}
                    fontSize={13}
                    fontFamily="Inter, system-ui"
                    style={{ pointerEvents: 'none' }}
                  >
                    {tok}
                  </text>
                </g>
              );
            })}

            {/* Labels */}
            <text x={10} y={30} fill="#64748b" fontSize={10} fontFamily="Inter">Source</text>
            <text x={10} y={226} fill="#64748b" fontSize={10} fontFamily="Inter">Target</text>
          </svg>
        </div>

        {/* Weight matrix display */}
        {difficulty !== 'curious' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="border border-sci-border rounded-xl bg-sci-surface/70 p-4"
          >
            <div className="text-xs text-sci-text-muted mb-3 font-medium">
              Attention weight matrix — {head.name} head
            </div>
            <div className="overflow-x-auto">
              <table className="text-xs font-mono">
                <thead>
                  <tr>
                    <th className="p-1.5 text-sci-text-muted"></th>
                    {tokens.map((t, i) => (
                      <th key={i} className="p-1.5 text-sci-text-muted text-center min-w-[50px]">{t}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {tokens.map((t, i) => (
                    <tr key={i}>
                      <td className="p-1.5 text-sci-text-muted">{t}</td>
                      {weights[i].map((w, j) => (
                        <td
                          key={j}
                          className="p-1.5 text-center rounded"
                          style={{
                            background: `rgba(124, 58, 237, ${w * 0.5})`,
                            color: w > 0.3 ? '#e2e8f0' : '#94a3b8',
                          }}
                        >
                          {w.toFixed(2)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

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
                <p>• Attention is how AI figures out which words in a sentence are related.</p>
                <p>• When the AI reads "it", attention helps it figure out what "it" refers to.</p>
                <p>• Different "heads" notice different things — some see grammar, others see meaning.</p>
              </>
            ),
            technical: (
              <>
                <p>• GPT models use multi-head attention: 12 heads in GPT-2, up to ~96+ in GPT-4.</p>
                <p>• Attention is O(n²) in sequence length — this is why context windows have limits.</p>
                <p>• Each head decomposes to learned Q, K, V projections of dimension d/h.</p>
                <p>• Causal (decoder) attention masks out future tokens to prevent "cheating" during generation.</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Multi-head attention: MultiHead(Q,K,V) = Concat(head₁,...,headₕ)W_O where headᵢ = Attention(QWᵢQ, KWᵢK, VWᵢV).</p>
                <p>• Flash Attention (Dao et al.) reduces memory from O(n²) to O(n) using tiling, enabling longer contexts.</p>
                <p>• Grouped-Query Attention (GQA) shares K,V across head groups for efficiency. Used in Llama 2 70B.</p>
                <p>• Some heads are "induction heads" — they copy patterns from earlier in the sequence, key to in-context learning.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
