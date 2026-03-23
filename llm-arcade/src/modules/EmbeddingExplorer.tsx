import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// Simulated word embeddings in 3D space (projected to 2D canvas)
// ---------------------------------------------------------------------------

interface WordPoint {
  word: string;
  x: number;
  y: number;
  z: number;
  category: string;
}

const CATEGORIES: Record<string, string> = {
  animals: '#0d9488',
  food: '#ea580c',
  emotions: '#7c3aed',
  tech: '#6380f5',
  nature: '#059669',
  actions: '#d97706',
};

// Pre-defined word positions that show meaningful clusters
const WORDS: WordPoint[] = [
  // Animals cluster
  { word: 'cat', x: -2.5, y: 1.2, z: 0.5, category: 'animals' },
  { word: 'dog', x: -2.2, y: 1.5, z: 0.3, category: 'animals' },
  { word: 'kitten', x: -2.7, y: 1.0, z: 0.7, category: 'animals' },
  { word: 'puppy', x: -2.0, y: 1.7, z: 0.1, category: 'animals' },
  { word: 'fish', x: -2.8, y: 0.5, z: 1.2, category: 'animals' },
  { word: 'bird', x: -1.8, y: 2.0, z: 0.8, category: 'animals' },
  { word: 'horse', x: -1.5, y: 1.3, z: -0.3, category: 'animals' },

  // Food cluster
  { word: 'pizza', x: 2.0, y: -1.5, z: 0.2, category: 'food' },
  { word: 'pasta', x: 2.3, y: -1.2, z: 0.4, category: 'food' },
  { word: 'bread', x: 1.8, y: -1.8, z: -0.1, category: 'food' },
  { word: 'cake', x: 2.5, y: -1.0, z: 0.6, category: 'food' },
  { word: 'apple', x: 1.5, y: -1.3, z: 0.8, category: 'food' },
  { word: 'banana', x: 1.3, y: -1.6, z: 1.0, category: 'food' },

  // Emotions cluster
  { word: 'happy', x: 0.5, y: 2.5, z: -1.0, category: 'emotions' },
  { word: 'joyful', x: 0.7, y: 2.3, z: -0.8, category: 'emotions' },
  { word: 'sad', x: -0.5, y: 2.8, z: -1.2, category: 'emotions' },
  { word: 'angry', x: -0.8, y: 2.2, z: -1.5, category: 'emotions' },
  { word: 'excited', x: 0.9, y: 2.7, z: -0.6, category: 'emotions' },
  { word: 'calm', x: 0.2, y: 2.0, z: -1.3, category: 'emotions' },

  // Tech cluster
  { word: 'computer', x: 1.0, y: 0.3, z: -2.0, category: 'tech' },
  { word: 'laptop', x: 1.2, y: 0.5, z: -1.8, category: 'tech' },
  { word: 'phone', x: 0.8, y: 0.1, z: -2.2, category: 'tech' },
  { word: 'software', x: 1.4, y: 0.7, z: -1.6, category: 'tech' },
  { word: 'AI', x: 1.6, y: 0.9, z: -1.4, category: 'tech' },
  { word: 'robot', x: 1.1, y: 0.0, z: -1.9, category: 'tech' },

  // Nature cluster
  { word: 'tree', x: -1.0, y: -2.0, z: 1.5, category: 'nature' },
  { word: 'flower', x: -0.8, y: -2.3, z: 1.3, category: 'nature' },
  { word: 'ocean', x: -1.5, y: -1.8, z: 1.8, category: 'nature' },
  { word: 'mountain', x: -1.2, y: -1.5, z: 2.0, category: 'nature' },
  { word: 'river', x: -1.3, y: -2.1, z: 1.6, category: 'nature' },
  { word: 'sun', x: -0.5, y: -2.5, z: 1.1, category: 'nature' },

  // Actions cluster
  { word: 'run', x: 0.0, y: -0.5, z: 0.0, category: 'actions' },
  { word: 'walk', x: 0.2, y: -0.3, z: 0.2, category: 'actions' },
  { word: 'jump', x: -0.2, y: -0.7, z: -0.1, category: 'actions' },
  { word: 'swim', x: -0.4, y: -0.9, z: 0.5, category: 'actions' },
  { word: 'fly', x: 0.1, y: -0.1, z: 0.4, category: 'actions' },
  { word: 'think', x: 0.3, y: 0.0, z: -0.3, category: 'actions' },
];

function distance3D(a: WordPoint, b: WordPoint): number {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2 + (a.z - b.z) ** 2);
}

function getNearest(target: WordPoint, count: number): WordPoint[] {
  return [...WORDS]
    .filter((w) => w.word !== target.word)
    .sort((a, b) => distance3D(target, a) - distance3D(target, b))
    .slice(0, count);
}

// Simple 3D → 2D projection
function project(
  point: WordPoint,
  angleX: number,
  angleY: number,
  cx: number,
  cy: number,
  scale: number
): { sx: number; sy: number; depth: number } {
  // Rotate around Y axis
  const cosY = Math.cos(angleY);
  const sinY = Math.sin(angleY);
  const x1 = point.x * cosY - point.z * sinY;
  const z1 = point.x * sinY + point.z * cosY;

  // Rotate around X axis
  const cosX = Math.cos(angleX);
  const sinX = Math.sin(angleX);
  const y1 = point.y * cosX - z1 * sinX;
  const z2 = point.y * sinX + z1 * cosX;

  // Perspective projection
  const fov = 5;
  const perspScale = fov / (fov + z2);

  return {
    sx: cx + x1 * scale * perspScale,
    sy: cy - y1 * scale * perspScale,
    depth: z2,
  };
}

export default function EmbeddingExplorer() {
  const { difficulty } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [selectedWord, setSelectedWord] = useState<WordPoint | null>(null);
  const [nearestWords, setNearestWords] = useState<WordPoint[]>([]);
  const angleRef = useRef({ x: 0.3, y: 0 });
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });
  const autoRotateRef = useRef(true);

  const handleSelect = useCallback((word: WordPoint | null) => {
    setSelectedWord(word);
    if (word) {
      setNearestWords(getNearest(word, 5));
      autoRotateRef.current = false;
    } else {
      setNearestWords([]);
      autoRotateRef.current = true;
    }
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let width = 0;
    let height = 0;

    function resize() {
      const rect = container!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas!.width = width * window.devicePixelRatio;
      canvas!.height = height * window.devicePixelRatio;
      canvas!.style.width = width + 'px';
      canvas!.style.height = height + 'px';
      ctx!.setTransform(window.devicePixelRatio, 0, 0, window.devicePixelRatio, 0, 0);
    }

    function draw() {
      if (autoRotateRef.current) {
        angleRef.current.y += 0.003;
      }

      const cx = width / 2;
      const cy = height / 2;
      const scale = Math.min(width, height) * 0.12;
      const { x: ax, y: ay } = angleRef.current;

      ctx!.clearRect(0, 0, width, height);

      // Project all words
      const projected = WORDS.map((w) => ({
        ...w,
        ...project(w, ax, ay, cx, cy, scale),
      }));

      // Sort by depth (far to near)
      projected.sort((a, b) => a.depth - b.depth);

      // Draw connection lines to nearest if selected
      const sel = selectedWord;
      const nearest = nearestWords;
      if (sel) {
        const sp = project(sel, ax, ay, cx, cy, scale);
        for (const nw of nearest) {
          const np = project(nw, ax, ay, cx, cy, scale);
          ctx!.strokeStyle = 'rgba(99, 128, 245, 0.3)';
          ctx!.lineWidth = 1.5;
          ctx!.setLineDash([4, 4]);
          ctx!.beginPath();
          ctx!.moveTo(sp.sx, sp.sy);
          ctx!.lineTo(np.sx, np.sy);
          ctx!.stroke();
          ctx!.setLineDash([]);
        }
      }

      // Draw words
      for (const p of projected) {
        const isSelected = sel && p.word === sel.word;
        const isNearest = nearest.some((n) => n.word === p.word);
        const depthFactor = Math.max(0.3, Math.min(1, (p.depth + 3) / 6));
        const radius = isSelected ? 7 : isNearest ? 5 : 3.5;
        const color = CATEGORIES[p.category] || '#6380f5';

        // Node dot
        ctx!.beginPath();
        ctx!.arc(p.sx, p.sy, radius, 0, Math.PI * 2);
        if (isSelected) {
          ctx!.fillStyle = color;
          ctx!.shadowColor = color;
          ctx!.shadowBlur = 12;
        } else if (isNearest) {
          ctx!.fillStyle = color;
          ctx!.shadowBlur = 0;
        } else {
          ctx!.fillStyle = color;
          ctx!.globalAlpha = depthFactor * 0.7;
          ctx!.shadowBlur = 0;
        }
        ctx!.fill();
        ctx!.globalAlpha = 1;
        ctx!.shadowBlur = 0;

        // Label
        if (isSelected || isNearest || depthFactor > 0.5) {
          ctx!.font = `${isSelected ? 'bold 13px' : isNearest ? '12px' : '11px'} Inter, system-ui, sans-serif`;
          ctx!.fillStyle = isSelected
            ? '#e2e8f0'
            : isNearest
            ? '#94a3b8'
            : `rgba(148, 163, 184, ${depthFactor * 0.8})`;
          ctx!.textAlign = 'center';
          ctx!.fillText(p.word, p.sx, p.sy - radius - 4);
        }
      }

      animId = requestAnimationFrame(draw);
    }

    // Mouse/touch interaction
    function handlePointerDown(e: PointerEvent) {
      dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
    }
    function handlePointerMove(e: PointerEvent) {
      if (!dragRef.current.dragging) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      angleRef.current.y += dx * 0.005;
      angleRef.current.x += dy * 0.005;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      autoRotateRef.current = false;
    }
    function handlePointerUp() {
      dragRef.current.dragging = false;
    }
    function handleClick(e: MouseEvent) {
      const rect = canvas!.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const cx = width / 2;
      const cy = height / 2;
      const scale = Math.min(width, height) * 0.12;
      const { x: ax, y: ay } = angleRef.current;

      let closest: WordPoint | null = null;
      let closestDist = 20; // pixel threshold

      for (const w of WORDS) {
        const p = project(w, ax, ay, cx, cy, scale);
        const d = Math.sqrt((p.sx - mx) ** 2 + (p.sy - my) ** 2);
        if (d < closestDist) {
          closestDist = d;
          closest = w;
        }
      }

      handleSelect(closest);
    }

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('click', handleClick);

    resize();
    draw();

    const resizeObs = new ResizeObserver(resize);
    resizeObs.observe(container);

    return () => {
      cancelAnimationFrame(animId);
      resizeObs.disconnect();
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('click', handleClick);
    };
  }, [selectedWord, nearestWords, handleSelect]);

  const description = byDifficulty(difficulty, {
    curious:
      'Every word the AI knows becomes a point in space. Words with similar meanings cluster together — "cat" is near "kitten", but far from "pizza". Drag to rotate, click a word to see its neighbors.',
    technical:
      'Word embeddings map tokens to dense vectors in a high-dimensional space (typically 768–12288 dims). Cosine similarity between vectors captures semantic relationships. This 3D view is a dimensionality reduction of that space. Click a word to see its 5 nearest neighbors by Euclidean distance.',
    'deep-dive':
      'The embedding matrix E ∈ ℝ^(V×d) is learned during pre-training. Each row is a token\'s representation. Similar words have high cosine similarity: sim(u,v) = (u·v)/(||u||·||v||). Real projections use t-SNE or UMAP for visualization. Here we use hand-placed clusters to illustrate the concept. Contextual embeddings (from later transformer layers) shift based on surrounding tokens.',
  });

  return (
    <ModuleLayout title="Embedding Space" icon="🧭" color="#0d9488">
      <div className="max-w-5xl mx-auto space-y-4 h-full flex flex-col">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 text-xs">
          {Object.entries(CATEGORIES).map(([cat, color]) => (
            <div key={cat} className="flex items-center gap-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: color }}
              />
              <span className="text-sci-text-muted capitalize">{cat}</span>
            </div>
          ))}
        </div>

        {/* Canvas area */}
        <div
          ref={containerRef}
          className="flex-1 min-h-[400px] border border-sci-border rounded-xl bg-sci-panel/50 relative cursor-grab active:cursor-grabbing"
        >
          <canvas ref={canvasRef} className="absolute inset-0" />

          {/* Selection info */}
          {selectedWord && (
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="absolute top-4 right-4 bg-sci-surface/90 backdrop-blur border border-sci-border rounded-xl p-4 w-56"
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ background: CATEGORIES[selectedWord.category] }}
                />
                <span className="font-semibold text-sci-text text-lg">{selectedWord.word}</span>
              </div>
              <div className="text-xs text-sci-text-muted mb-2">Nearest neighbors:</div>
              <div className="space-y-1.5">
                {nearestWords.map((nw) => (
                  <div key={nw.word} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-1.5">
                      <div
                        className="w-2 h-2 rounded-full"
                        style={{ background: CATEGORIES[nw.category] }}
                      />
                      <span className="text-sci-text-secondary">{nw.word}</span>
                    </div>
                    <span className="text-sci-text-muted text-xs font-mono">
                      {distance3D(selectedWord, nw).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => handleSelect(null)}
                className="mt-3 text-xs text-sci-accent hover:underline cursor-pointer"
              >
                Clear selection
              </button>
            </motion.div>
          )}
        </div>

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
                <p>• The AI doesn't "understand" words — it knows them as positions in a map of meanings.</p>
                <p>• Words used in similar sentences end up close together on this map.</p>
                <p>• "King" minus "Man" plus "Woman" ≈ "Queen" — you can do math with meanings!</p>
              </>
            ),
            technical: (
              <>
                <p>• GPT-4's embedding dimension is 12,288. Each token gets a vector of that size.</p>
                <p>• Embeddings are trained so that words in similar contexts have high cosine similarity.</p>
                <p>• Word2Vec showed linear relationships: vec("king") - vec("man") + vec("woman") ≈ vec("queen").</p>
                <p>• Modern LLMs use contextual embeddings — "bank" has different vectors next to "river" vs "money".</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Static embeddings (Word2Vec, GloVe) assign one vector per word. Transformer embeddings are contextual — each layer refines the representation.</p>
                <p>• The input embedding E is separate from the output "unembedding" matrix used to predict next tokens. In some models they share weights (weight tying).</p>
                <p>• Embedding dimensions affect the model's capacity. GPT-2: d=768, GPT-3: d=12288. The embedding matrix alone is V×d parameters.</p>
                <p>• Visualization typically uses t-SNE (perplexity-sensitive) or UMAP (preserves global structure better). Both are non-linear dimensionality reduction.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
