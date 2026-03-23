import { useState, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Simple BPE-like tokenizer simulation
// ---------------------------------------------------------------------------
// This doesn't use a real BPE model — it simulates tokenization realistically
// enough to teach the concepts. It splits on common subword boundaries.

const COMMON_TOKENS: Record<string, number> = {
  'the': 1, 'ing': 2, 'tion': 3, 'er': 4, 'ed': 5, 'es': 6, 'en': 7,
  'al': 8, 'an': 9, 'ar': 10, 'at': 11, 'is': 12, 'it': 13, 'or': 14,
  'ou': 15, 're': 16, 'on': 17, 'and': 18, 'for': 19, 'are': 20,
  'not': 21, 'you': 22, 'all': 23, 'can': 24, 'her': 25, 'was': 26,
  'one': 27, 'our': 28, 'out': 29, 'day': 30, 'had': 31, 'has': 32,
  'his': 33, 'how': 34, 'its': 35, 'may': 36, 'new': 37, 'now': 38,
  'old': 39, 'see': 40, 'way': 41, 'who': 42, 'did': 43, 'get': 44,
  'let': 45, 'say': 46, 'she': 47, 'too': 48, 'use': 49,
  ' ': 50, '.': 51, ',': 52, '!': 53, '?': 54, "'": 55, '"': 56,
  '-': 57, ':': 58, ';': 59, '\n': 60,
  'a': 61, 'b': 62, 'c': 63, 'd': 64, 'e': 65, 'f': 66, 'g': 67,
  'h': 68, 'i': 69, 'j': 70, 'k': 71, 'l': 72, 'm': 73, 'n': 74,
  'o': 75, 'p': 76, 'q': 77, 'r': 78, 's': 79, 't': 80, 'u': 81,
  'v': 82, 'w': 83, 'x': 84, 'y': 85, 'z': 86,
  'A': 87, 'B': 88, 'C': 89, 'D': 90, 'E': 91, 'F': 92, 'G': 93,
  'H': 94, 'I': 95, 'J': 96, 'K': 97, 'L': 98, 'M': 99, 'N': 100,
  'O': 101, 'P': 102, 'Q': 103, 'R': 104, 'S': 105, 'T': 106, 'U': 107,
  'V': 108, 'W': 109, 'X': 110, 'Y': 111, 'Z': 112,
  '0': 113, '1': 114, '2': 115, '3': 116, '4': 117,
  '5': 118, '6': 119, '7': 120, '8': 121, '9': 122,
};

let nextId = 200;

interface Token {
  text: string;
  id: number;
  index: number;
}

function tokenize(input: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let idx = 0;

  while (pos < input.length) {
    let bestMatch = '';
    let bestId = -1;

    // Greedy: try longest match first (up to 5 chars)
    for (let len = Math.min(5, input.length - pos); len >= 1; len--) {
      const candidate = input.slice(pos, pos + len).toLowerCase();
      if (COMMON_TOKENS[candidate] !== undefined) {
        bestMatch = input.slice(pos, pos + len); // preserve original case
        bestId = COMMON_TOKENS[candidate];
        break;
      }
    }

    if (bestMatch === '') {
      // Single character fallback
      const ch = input[pos];
      bestMatch = ch;
      bestId = COMMON_TOKENS[ch] ?? (nextId++);
    }

    tokens.push({ text: bestMatch, id: bestId, index: idx++ });
    pos += bestMatch.length;
  }

  return tokens;
}

// Token colors — clean, distinct, accessible palette
const TOKEN_COLORS = [
  '#4f6df5', '#0d9488', '#7c3aed', '#ea580c', '#e11d48',
  '#0284c7', '#059669', '#d97706', '#6366f1', '#0891b2',
];

function getTokenColor(index: number): string {
  return TOKEN_COLORS[index % TOKEN_COLORS.length];
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

const SAMPLE_TEXTS = [
  "The cat sat on the mat.",
  "Don't let the tokenizer fool you!",
  "Artificial intelligence is transforming everything.",
  "How many tokens is this sentence?",
  "🚀 Emojis break tokenizers in fun ways!",
];

export default function TokenizerPlayground() {
  const { difficulty } = useStore();
  const [inputText, setInputText] = useState(SAMPLE_TEXTS[0]);
  const [hoveredToken, setHoveredToken] = useState<number | null>(null);
  const [showIds, setShowIds] = useState(false);
  const [compareText, setCompareText] = useState('');
  const [showCompare, setShowCompare] = useState(false);

  const tokens = useMemo(() => tokenize(inputText), [inputText]);
  const compareTokens = useMemo(() => showCompare ? tokenize(compareText) : [], [compareText, showCompare]);

  const handleSample = useCallback((text: string) => {
    setInputText(text);
  }, []);

  const description = byDifficulty(difficulty, {
    curious: "Type anything below and watch it break into small pieces called \"tokens\" — the building blocks an AI reads. Every word, space, and punctuation mark becomes its own colored piece, like digital Lego blocks.",
    technical: "LLMs don't read text — they read tokens. This simulates BPE (Byte Pair Encoding) tokenization. Common subwords get single token IDs, while rare text is split into smaller pieces. Each token maps to an integer ID that the model actually processes.",
    'deep-dive': "This simulates a greedy BPE tokenizer with a fixed vocabulary. Real tokenizers (tiktoken, SentencePiece) learn merge rules from training data. The vocab size (typically 32k–100k) creates a tradeoff: larger vocab = fewer tokens per text but more parameters in the embedding matrix. Token boundaries affect the model's ability to reason about spelling and morphology.",
  });

  return (
    <ModuleLayout title="Tokenizer Playground" icon="🔤" color="#4f6df5">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Description */}
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Sample buttons */}
        <div className="flex flex-wrap gap-2">
          <span className="text-xs text-sci-text-muted self-center mr-2">Try:</span>
          {SAMPLE_TEXTS.map((text, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleSample(text)}
              className="px-3 py-1 text-xs font-mono border border-sci-border text-sci-text-secondary 
                         hover:border-sci-accent/40 hover:text-sci-accent rounded-lg transition-all cursor-pointer
                         bg-sci-surface/60"
            >
              {text.slice(0, 25)}{text.length > 25 ? '…' : ''}
            </motion.button>
          ))}
        </div>

        {/* Input area */}
        <div className="relative">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type or paste text here..."
            rows={3}
            className="w-full resize-none text-base"
            style={{ userSelect: 'text' }}
          />
          <div className="absolute top-2 right-2 text-xs font-mono text-sci-text-muted">
            {inputText.length} chars
          </div>
        </div>

        {/* Stats bar */}
        <div className="flex items-center gap-6 text-sm font-mono">
          <div className="flex items-center gap-2">
            <span className="text-sci-text-muted">Tokens:</span>
            <motion.span
              key={tokens.length}
              initial={{ scale: 1.3, color: '#4f6df5' }}
              animate={{ scale: 1, color: '#4f6df5' }}
              className="text-sci-accent font-bold text-lg"
            >
              {tokens.length}
            </motion.span>
          </div>
          <div className="text-sci-text-muted">
            Chars: <span className="text-sci-text-secondary">{inputText.length}</span>
          </div>
          <div className="text-sci-text-muted">
            Ratio: <span className="text-sci-text-secondary">{inputText.length > 0 ? (tokens.length / inputText.length).toFixed(2) : '0'}</span>
          </div>
          <div className="flex-1" />
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowIds(!showIds)}
            className={`px-3 py-1 border rounded-lg text-xs font-mono cursor-pointer transition-all
              ${showIds 
                ? 'border-sci-accent text-sci-accent bg-sci-accent-light' 
                : 'border-sci-border text-sci-text-secondary'}`}
          >
            {showIds ? 'Hide IDs' : 'Show IDs'}
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => setShowCompare(!showCompare)}
            className={`px-3 py-1 border rounded-lg text-xs font-mono cursor-pointer transition-all
              ${showCompare 
                ? 'border-sci-purple text-sci-purple bg-sci-purple/15' 
                : 'border-sci-border text-sci-text-secondary'}`}
          >
            {showCompare ? 'Hide Compare' : 'Compare'}
          </motion.button>
        </div>

        {/* Token visualization */}
        <div className="border border-sci-border rounded-xl bg-sci-surface p-4 min-h-[120px]">
          <div className="flex flex-wrap gap-1">
            <AnimatePresence mode="popLayout">
              {tokens.map((token) => {
                const color = getTokenColor(token.index);
                const isHovered = hoveredToken === token.index;
                const displayText = token.text === ' ' ? '␣' : token.text === '\n' ? '↵' : token.text;

                return (
                  <motion.div
                    key={`${token.index}-${token.text}`}
                    layout
                    initial={{ opacity: 0, scale: 0.5, rotateX: -90 }}
                    animate={{ opacity: 1, scale: 1, rotateX: 0 }}
                    exit={{ opacity: 0, scale: 0.5, rotateX: 90 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                    onHoverStart={() => setHoveredToken(token.index)}
                    onHoverEnd={() => setHoveredToken(null)}
                    className="relative cursor-default"
                    style={{
                      border: `1.5px solid ${isHovered ? color : color + '44'}`,
                      background: isHovered ? color + '15' : color + '08',
                      padding: '4px 10px',
                      borderRadius: '6px',
                      boxShadow: isHovered ? `0 2px 8px ${color}22` : 'none',
                      transition: 'box-shadow 0.2s, background 0.2s, border-color 0.2s',
                    }}
                  >
                    <span
                      className="font-mono text-sm font-bold"
                      style={{ color }}
                    >
                      {displayText}
                    </span>
                    {showIds && (
                      <motion.span
                        initial={{ opacity: 0, y: -5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute -top-5 left-1/2 -translate-x-1/2 text-[10px] font-mono whitespace-nowrap"
                        style={{ color: color + 'aa' }}
                      >
                        {token.id}
                      </motion.span>
                    )}
                    {isHovered && (
                      <motion.div
                        initial={{ opacity: 0, y: 5 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="absolute -bottom-8 left-1/2 -translate-x-1/2 text-[10px] font-mono whitespace-nowrap
                                   bg-sci-surface border border-sci-border rounded-md px-2 py-1 z-50 shadow-md"
                        style={{ color }}
                      >
                        ID: {token.id} | "{token.text}" | pos: {token.index}
                      </motion.div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Comparison panel */}
        <AnimatePresence>
          {showCompare && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3 overflow-hidden"
            >
              <div className="border-t border-sci-border pt-4">
                <label className="text-xs text-sci-purple font-medium mb-2 block">
                  Compare text (try “don’t” vs “do not”):
                </label>
                <textarea
                  value={compareText}
                  onChange={(e) => setCompareText(e.target.value)}
                  placeholder={`Try "do not" here if you typed "don't" above...`}
                  rows={2}
                  className="w-full resize-none text-base"
                  style={{ borderColor: '#bd00ff44', userSelect: 'text' }}
                />
                <div className="flex gap-4 mt-2 text-sm font-mono">
                  <span className="text-sci-text-muted">
                    Tokens: <span className="text-sci-purple font-bold">{compareTokens.length}</span>
                  </span>
                  <span className="text-sci-text-muted">
                    Diff: <span className={`font-bold ${compareTokens.length > tokens.length ? 'text-sci-rose' : 'text-sci-emerald'}`}>
                      {compareTokens.length > 0 ? `${compareTokens.length > tokens.length ? '+' : ''}${compareTokens.length - tokens.length}` : '—'}
                    </span>
                  </span>
                </div>
                <div className="border border-sci-border rounded-xl bg-sci-surface p-4 mt-2 min-h-[60px]">
                  <div className="flex flex-wrap gap-1">
                    {compareTokens.map((token) => {
                      const color = '#bd00ff';
                      const displayText = token.text === ' ' ? '␣' : token.text === '\n' ? '↵' : token.text;
                      return (
                        <motion.div
                          key={`cmp-${token.index}-${token.text}`}
                          initial={{ opacity: 0, scale: 0.5 }}
                          animate={{ opacity: 1, scale: 1 }}
                          className="font-mono text-sm font-bold px-2 py-1 rounded-md"
                          style={{
                            border: `1.5px solid ${color}44`,
                            background: color + '08',
                            color,
                          }}
                        >
                          {displayText}
                          {showIds && (
                            <span className="ml-1 text-[10px] opacity-50">({token.id})</span>
                          )}
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Educational callouts based on difficulty */}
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
                <p>• Spaces count as tokens! Even a space character is a piece the AI reads.</p>
                <p>• "don't" is fewer tokens than "do not" — contractions save space!</p>
                <p>• The AI never sees your actual words — only these numbered pieces.</p>
              </>
            ),
            technical: (
              <>
                <p>• GPT-4 uses ~100k tokens in its vocabulary. Each token maps to a learned embedding vector.</p>
                <p>• Common words like "the" get their own token. Rare words get split: "tokenizer" → "token" + "izer".</p>
                <p>• Token count directly affects cost — API pricing is per-token, not per-word.</p>
                <p>• The ratio of tokens-to-characters varies by language: English ~0.25, Chinese ~0.5, Code ~0.4.</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• BPE starts with individual bytes and iteratively merges the most frequent adjacent pairs.</p>
                <p>• The merge table is learned from the training corpus. GPT-2 used 50,257 merges; GPT-4 uses ~100k.</p>
                <p>• Token boundaries create "blindspots": models struggle with character-level tasks (spelling, counting letters) because individual characters aren't represented.</p>
                <p>• tiktoken uses a regex pre-tokenizer to split on whitespace boundaries before applying BPE, preventing cross-word merges.</p>
                <p>• The embedding matrix E ∈ ℝ^(V×d) maps each token ID to a d-dimensional vector. With V=100k and d=12288, that's 1.2B parameters just for embeddings.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
