import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Context Window Sandbox — visualize how context fills and overflows
// ---------------------------------------------------------------------------

const SAMPLE_TEXTS: { label: string; text: string }[] = [
  {
    label: 'Short chat',
    text: "User: Hi, what's the weather like today?\nAssistant: I don't have access to real-time weather data, but I can help you find a weather service! What city are you in?\nUser: I'm in Seattle.\nAssistant: Seattle typically has mild, rainy weather.",
  },
  {
    label: 'Code review',
    text: 'User: Can you review this function?\n\nfunction fibonacci(n) {\n  if (n <= 1) return n;\n  return fibonacci(n - 1) + fibonacci(n - 2);\n}\n\nAssistant: This classic recursive approach has O(2^n) time complexity. You should use memoization or an iterative approach. Here is a better version:\n\nfunction fibonacci(n) {\n  let a = 0, b = 1;\n  for (let i = 2; i <= n; i++) {\n    [a, b] = [b, a + b];\n  }\n  return n === 0 ? 0 : b;\n}',
  },
  {
    label: 'Long essay',
    text: 'Write me a detailed essay about the history of artificial intelligence. The field of artificial intelligence has a rich history dating back to the 1950s when pioneers like Alan Turing, John McCarthy, and Marvin Minsky laid the groundwork for what would become one of the most transformative technologies of the modern era. Turing proposed the famous Turing Test in 1950, asking whether machines can think. McCarthy coined the term artificial intelligence in 1956 at the Dartmouth Conference. Early AI focused on symbolic reasoning and logic-based systems. The 1960s and 70s saw expert systems that encoded human knowledge as rules. The first AI winter hit in the late 1970s when funding dried up due to unmet expectations. Neural networks resurged in the 1980s with backpropagation. A second AI winter followed in the late 1980s. The modern deep learning revolution began around 2012 with AlexNet winning ImageNet. Transformers were introduced in 2017 with the paper Attention Is All You Need. Large language models like GPT and BERT followed, leading to the current era of foundation models that can generate text, code, images, and more.',
  },
];

// Simple tokenizer (split on words + punctuation)
function tokenize(text: string): string[] {
  return text.match(/\S+|\s+/g) || [];
}

const CONTEXT_SIZES = [
  { label: '256', value: 256 },
  { label: '512', value: 512 },
  { label: '2K', value: 2048 },
  { label: '8K', value: 8192 },
];

export default function ContextWindow() {
  const { difficulty } = useStore();
  const [text, setText] = useState(SAMPLE_TEXTS[0].text);
  const [contextSize, setContextSize] = useState(256);
  const [showOverflow, setShowOverflow] = useState(true);

  const tokens = useMemo(() => tokenize(text), [text]);
  const tokenCount = tokens.filter((t) => t.trim()).length;
  const fillPercent = Math.min((tokenCount / contextSize) * 100, 100);
  const isOverflowing = tokenCount > contextSize;
  const overflowCount = Math.max(0, tokenCount - contextSize);

  const handleSample = useCallback((sample: string) => {
    setText(sample);
  }, []);

  const description = byDifficulty(difficulty, {
    curious:
      'Every AI has a limited "memory" called the context window. Type or paste text and watch the container fill up. When it overflows, the AI loses the oldest information!',
    technical:
      'The context window is the maximum number of tokens the model can process in a single forward pass. GPT-3 had 2K tokens, GPT-4 started at 8K and expanded to 128K. Longer contexts require O(n\u00B2) attention computation, which is why efficient attention mechanisms like Flash Attention matter.',
    'deep-dive':
      'Self-attention has O(n\u00B2) memory and compute in sequence length n. Approaches to extend context: Sparse attention (local + global patterns), Rotary Position Embeddings (RoPE) with NTK-aware scaling, ALiBi (linear bias), Ring Attention for distributed sequences, and sliding-window approaches like Mistral\'s 32K effective context from 4K windows.',
  });

  // Build colored token blocks
  let wordIndex = 0;
  const tokenBlocks = tokens.map((tok, i) => {
    const isWhitespace = !tok.trim();
    if (isWhitespace) return <span key={i}>{tok.includes('\n') ? <br /> : ' '}</span>;
    wordIndex++;
    const inContext = wordIndex <= contextSize;
    const isEdge = wordIndex > contextSize - 10 && wordIndex <= contextSize;
    return (
      <motion.span
        key={i}
        initial={{ opacity: 0, scale: 0.8 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: Math.min(i * 0.003, 0.5) }}
        className={`inline-block px-1 py-0.5 rounded text-xs font-mono mr-0.5 mb-0.5 ${
          !inContext && showOverflow
            ? 'bg-sci-rose/20 text-sci-rose line-through'
            : isEdge
            ? 'bg-sci-amber/20 text-sci-amber'
            : 'bg-sci-accent/15 text-sci-text-secondary'
        }`}
      >
        {tok}
      </motion.span>
    );
  });

  return (
    <ModuleLayout title="Context Window" icon="📐" color="#e11d48">
      <div className="max-w-3xl mx-auto space-y-6">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Context size selector */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs text-sci-text-muted font-medium">Context size:</span>
          {CONTEXT_SIZES.map((s) => (
            <motion.button
              key={s.value}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setContextSize(s.value)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer transition-colors ${
                contextSize === s.value
                  ? 'bg-sci-rose text-white'
                  : 'bg-sci-surface text-sci-text-secondary border border-sci-border'
              }`}
            >
              {s.label} tokens
            </motion.button>
          ))}
        </div>

        {/* Fill bar */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 space-y-3">
          <div className="flex justify-between text-xs text-sci-text-muted">
            <span>
              {tokenCount} / {contextSize.toLocaleString()} tokens used
            </span>
            <span className={isOverflowing ? 'text-sci-rose font-bold' : ''}>
              {isOverflowing ? `⚠ Overflow! ${overflowCount} tokens lost` : `${(100 - fillPercent).toFixed(0)}% remaining`}
            </span>
          </div>
          <div className="h-6 bg-sci-panel rounded-full overflow-hidden relative">
            <motion.div
              className="h-full rounded-full"
              animate={{
                width: `${Math.min(fillPercent, 100)}%`,
                backgroundColor: isOverflowing ? '#e11d48' : fillPercent > 80 ? '#d97706' : '#6380f5',
              }}
              transition={{ duration: 0.4 }}
            />
            {isOverflowing && (
              <motion.div
                className="absolute inset-0 bg-sci-rose/10"
                animate={{ opacity: [0, 0.3, 0] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              />
            )}
          </div>
          {/* Visual segments */}
          {difficulty !== 'curious' && (
            <div className="flex gap-0.5 h-3">
              {Array.from({ length: Math.min(50, Math.ceil(contextSize / 50)) }).map((_, i) => {
                const segStart = i * 50;
                const filled = tokenCount > segStart;
                const overflow = segStart >= contextSize;
                return (
                  <div
                    key={i}
                    className={`flex-1 rounded-sm ${
                      overflow ? 'bg-sci-rose/30' : filled ? 'bg-sci-accent/40' : 'bg-sci-border/40'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Sample text buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-sci-text-muted">Load sample:</span>
          {SAMPLE_TEXTS.map((s) => (
            <motion.button
              key={s.label}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSample(s.text)}
              className="px-3 py-1 rounded-lg text-xs bg-sci-surface text-sci-text-secondary border border-sci-border cursor-pointer"
            >
              {s.label}
            </motion.button>
          ))}
          <label className="flex items-center gap-1.5 ml-auto text-xs text-sci-text-muted cursor-pointer">
            <input
              type="checkbox"
              checked={showOverflow}
              onChange={(e) => setShowOverflow(e.target.checked)}
              className="accent-sci-rose"
            />
            Show overflow
          </label>
        </div>

        {/* Text input */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          className="w-full rounded-xl border border-sci-border bg-sci-panel/80 p-4 text-sm text-sci-text font-mono resize-y"
          placeholder="Type or paste text here to see how it fills the context window..."
          style={{ userSelect: 'text' }}
        />

        {/* Token visualization */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4 max-h-60 overflow-y-auto">
          <div className="text-xs text-sci-text-muted font-medium mb-3">Tokenized view:</div>
          <div className="leading-relaxed">{tokenBlocks}</div>
        </div>

        {/* Real context sizes comparison */}
        <motion.div
          key={difficulty}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="border border-sci-border rounded-xl bg-sci-panel/60 p-5 space-y-3"
        >
          <div className="text-xs text-sci-accent font-semibold mb-2">📏 Real-world context sizes</div>
          {[
            { model: 'GPT-2 (2019)', size: 1024, color: '#6380f5' },
            { model: 'GPT-3 (2020)', size: 2048, color: '#0d9488' },
            { model: 'GPT-4 (2023)', size: 8192, color: '#7c3aed' },
            { model: 'Claude 3 (2024)', size: 200000, color: '#ea580c' },
            { model: 'Gemini 1.5 (2024)', size: 1000000, color: '#e11d48' },
          ].map((m) => (
            <div key={m.model} className="flex items-center gap-3 text-xs">
              <div className="w-36 text-sci-text-secondary">{m.model}</div>
              <div className="flex-1 h-4 bg-sci-panel rounded overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max((Math.log10(m.size) / 6) * 100, 5)}%` }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded"
                  style={{ backgroundColor: m.color }}
                />
              </div>
              <div className="w-20 text-right text-sci-text-muted">
                {m.size >= 1000 ? `${(m.size / 1000).toFixed(0)}K` : m.size}
              </div>
            </div>
          ))}
          {difficulty !== 'curious' && (
            <p className="text-xs text-sci-text-muted mt-2">
              Note: bars use log scale. 1M tokens ≈ 750K words ≈ several novels. Longer contexts enable few-shot learning, RAG, and multi-document reasoning — but cost scales quadratically with naive attention.
            </p>
          )}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
