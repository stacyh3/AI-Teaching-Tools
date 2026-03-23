import { useState, useCallback, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ModuleLayout from '../components/ModuleLayout';
import { useStore, byDifficulty } from '../store/useStore';

// ---------------------------------------------------------------------------
// API & Tool Use Lab — see how LLMs call external tools
// ---------------------------------------------------------------------------

interface Tool {
  name: string;
  icon: string;
  description: string;
  parameters: string[];
  color: string;
}

const TOOLS: Tool[] = [
  { name: 'web_search', icon: '🔍', description: 'Search the web for current information', parameters: ['query'], color: '#6380f5' },
  { name: 'calculator', icon: '🧮', description: 'Perform mathematical calculations', parameters: ['expression'], color: '#0d9488' },
  { name: 'weather_api', icon: '🌤️', description: 'Get current weather for a location', parameters: ['city', 'units'], color: '#d97706' },
  { name: 'code_runner', icon: '💻', description: 'Execute code in a sandbox', parameters: ['language', 'code'], color: '#7c3aed' },
  { name: 'database', icon: '🗄️', description: 'Query a structured database', parameters: ['query', 'table'], color: '#e11d48' },
  { name: 'file_reader', icon: '📁', description: 'Read contents of a file', parameters: ['path'], color: '#059669' },
];

interface Scenario {
  userMessage: string;
  thinking: string;
  toolCall: { tool: string; args: Record<string, string> };
  toolResponse: string;
  finalAnswer: string;
}

const SCENARIOS: Scenario[] = [
  {
    userMessage: "What's the weather like in Tokyo right now?",
    thinking: "The user wants current weather data. I don't have real-time information, so I need to call the weather API tool with the city parameter set to Tokyo.",
    toolCall: { tool: 'weather_api', args: { city: 'Tokyo', units: 'metric' } },
    toolResponse: '{"temperature": 22, "condition": "Partly cloudy", "humidity": 65, "wind": "12 km/h NE"}',
    finalAnswer: "It's currently 22°C and partly cloudy in Tokyo with 65% humidity and light winds from the northeast at 12 km/h.",
  },
  {
    userMessage: 'What is the square root of 7,569,834?',
    thinking: 'This requires precise calculation. I should use the calculator tool rather than trying to compute it myself, which could introduce errors.',
    toolCall: { tool: 'calculator', args: { expression: 'sqrt(7569834)' } },
    toolResponse: '{"result": 2751.6056}',
    finalAnswer: 'The square root of 7,569,834 is approximately 2,751.61.',
  },
  {
    userMessage: 'Find me the latest research on quantum error correction.',
    thinking: 'The user wants current research information. My training data has a cutoff, so I should search the web for the most recent papers and findings.',
    toolCall: { tool: 'web_search', args: { query: 'latest quantum error correction research 2024' } },
    toolResponse: '{"results": [{"title": "Google achieves quantum error correction milestone with 105-qubit processor", "url": "...", "snippet": "Researchers demonstrated logical qubit error rates below physical qubit rates..."}]}',
    finalAnswer: "Here's the latest: Google recently achieved a quantum error correction milestone using their 105-qubit processor, demonstrating that logical qubit error rates can be pushed below physical qubit error rates.",
  },
  {
    userMessage: 'Run this Python code: print(sum(range(1, 101)))',
    thinking: 'The user wants me to execute Python code. I should use the code runner tool to run it in a sandboxed environment and return the result.',
    toolCall: { tool: 'code_runner', args: { language: 'python', code: 'print(sum(range(1, 101)))' } },
    toolResponse: '{"stdout": "5050", "stderr": "", "exit_code": 0}',
    finalAnswer: 'The code outputs 5050 — the sum of all integers from 1 to 100. This is the famous result that Gauss reportedly calculated as a child!',
  },
];

type AnimationPhase = 'idle' | 'user-message' | 'thinking' | 'tool-call' | 'tool-response' | 'final-answer';

export default function ApiToolLab() {
  const { difficulty } = useStore();
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [phase, setPhase] = useState<AnimationPhase>('idle');
  const [isPlaying, setIsPlaying] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scenario = SCENARIOS[scenarioIdx];

  const clearTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const playSequence = useCallback(() => {
    clearTimer();
    setIsPlaying(true);
    setPhase('user-message');

    timerRef.current = setTimeout(() => {
      setPhase('thinking');
      timerRef.current = setTimeout(() => {
        setPhase('tool-call');
        timerRef.current = setTimeout(() => {
          setPhase('tool-response');
          timerRef.current = setTimeout(() => {
            setPhase('final-answer');
            setIsPlaying(false);
          }, 2000);
        }, 2000);
      }, 2000);
    }, 1500);
  }, [clearTimer]);

  const handleScenario = useCallback(
    (idx: number) => {
      clearTimer();
      setScenarioIdx(idx);
      setPhase('idle');
      setIsPlaying(false);
    },
    [clearTimer]
  );

  useEffect(() => {
    return clearTimer;
  }, [clearTimer]);

  const phaseOrder: AnimationPhase[] = ['user-message', 'thinking', 'tool-call', 'tool-response', 'final-answer'];
  const currentPhaseIdx = phaseOrder.indexOf(phase);
  const isVisible = (p: AnimationPhase) => currentPhaseIdx >= phaseOrder.indexOf(p);

  const description = byDifficulty(difficulty, {
    curious:
      'LLMs can use external tools — like a search engine, calculator, or database — to get information they don\'t have. Watch the step-by-step process of how an AI decides to use a tool and processes the result!',
    technical:
      'Function calling / tool use lets LLMs output structured JSON that invokes external APIs. The model is trained (or prompted) with tool schemas. It decides which tool to call and with what arguments, receives the result, then incorporates it into its response. This is the basis of agents and MCP (Model Context Protocol).',
    'deep-dive':
      'Tool use involves: (1) Tool schema injection into the system prompt or special tokens. (2) The model generates a tool call as structured output (JSON or special tokens). (3) The runtime intercepts, executes the call, and injects the result. (4) The model continues generation with the tool result in context. MCP standardizes tool schemas, transport (stdio/SSE), and discovery. ReAct pattern: Reason → Act → Observe → repeat. Challenges include tool selection accuracy, argument hallucination, and multi-step planning.',
  });

  return (
    <ModuleLayout title="API & Tool Use" icon="🔧" color="#059669">
      <div className="max-w-3xl mx-auto space-y-6">
        <motion.p
          key={difficulty}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-sci-text-secondary text-sm leading-relaxed"
        >
          {description}
        </motion.p>

        {/* Available tools display */}
        <div className="border border-sci-border rounded-xl bg-sci-surface/70 p-4">
          <div className="text-xs text-sci-text-muted font-medium mb-3">Available tools:</div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {TOOLS.map((tool) => {
              const isActive = scenario.toolCall.tool === tool.name && isVisible('tool-call');
              return (
                <motion.div
                  key={tool.name}
                  className={`rounded-lg p-2.5 text-xs border transition-colors ${
                    isActive
                      ? 'border-sci-emerald bg-sci-emerald/10'
                      : 'border-sci-border bg-sci-panel/60'
                  }`}
                  animate={isActive ? { scale: [1, 1.05, 1] } : {}}
                  transition={{ duration: 0.5 }}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    <span>{tool.icon}</span>
                    <span className="font-mono font-medium text-sci-text-secondary">{tool.name}</span>
                  </div>
                  <div className="text-sci-text-muted text-[10px]">{tool.description}</div>
                  {difficulty !== 'curious' && (
                    <div className="text-[10px] text-sci-text-muted mt-1 font-mono">
                      ({tool.parameters.join(', ')})
                    </div>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Scenario selector */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-sci-text-muted font-medium">Scenario:</span>
          {SCENARIOS.map((s, i) => (
            <motion.button
              key={i}
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              onClick={() => handleScenario(i)}
              className={`px-3 py-1 rounded-lg text-xs cursor-pointer transition-colors ${
                scenarioIdx === i
                  ? 'bg-sci-emerald text-white'
                  : 'bg-sci-surface text-sci-text-secondary border border-sci-border'
              }`}
            >
              {s.toolCall.tool}
            </motion.button>
          ))}
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={playSequence}
            disabled={isPlaying}
            className={`ml-auto px-5 py-1.5 rounded-xl font-medium cursor-pointer text-sm ${
              isPlaying
                ? 'bg-sci-surface text-sci-text-muted border border-sci-border'
                : 'bg-sci-emerald text-white'
            }`}
          >
            {isPlaying ? 'Playing...' : '▶ Play'}
          </motion.button>
        </div>

        {/* Animated sequence */}
        <div className="space-y-3">
          {/* Step 1: User message */}
          <AnimatePresence>
            {isVisible('user-message') && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-sci-accent/20 flex items-center justify-center text-sm shrink-0">👤</div>
                <div className="flex-1 border border-sci-border rounded-xl bg-sci-surface/70 p-4">
                  <div className="text-[10px] text-sci-accent font-semibold mb-1">USER</div>
                  <div className="text-sm text-sci-text">{scenario.userMessage}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 2: AI thinking */}
          <AnimatePresence>
            {isVisible('thinking') && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-sci-purple/20 flex items-center justify-center text-sm shrink-0">🧠</div>
                <div className="flex-1 border border-sci-purple/30 rounded-xl bg-sci-purple/5 p-4">
                  <div className="text-[10px] text-sci-purple font-semibold mb-1">THINKING</div>
                  <div className="text-sm text-sci-text-secondary italic">{scenario.thinking}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 3: Tool call */}
          <AnimatePresence>
            {isVisible('tool-call') && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-sci-emerald/20 flex items-center justify-center text-sm shrink-0">🔧</div>
                <div className="flex-1 border border-sci-emerald/30 rounded-xl bg-sci-emerald/5 p-4">
                  <div className="text-[10px] text-sci-emerald font-semibold mb-1">TOOL CALL</div>
                  <pre className="text-xs text-sci-text-secondary font-mono bg-sci-panel/80 rounded-lg p-3 overflow-x-auto">
                    {JSON.stringify(
                      { function: scenario.toolCall.tool, arguments: scenario.toolCall.args },
                      null,
                      2
                    )}
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Connection arrow */}
          <AnimatePresence>
            {isVisible('tool-response') && (
              <motion.div
                initial={{ opacity: 0, scaleY: 0 }}
                animate={{ opacity: 1, scaleY: 1 }}
                className="flex justify-center"
              >
                <div className="flex flex-col items-center gap-1 text-sci-text-muted">
                  <motion.div
                    animate={{ y: [0, 3, 0] }}
                    transition={{ repeat: Infinity, duration: 1.5 }}
                  >
                    ↕
                  </motion.div>
                  <span className="text-[10px]">external API</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 4: Tool response */}
          <AnimatePresence>
            {isVisible('tool-response') && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-sci-amber/20 flex items-center justify-center text-sm shrink-0">📡</div>
                <div className="flex-1 border border-sci-amber/30 rounded-xl bg-sci-amber/5 p-4">
                  <div className="text-[10px] text-sci-amber font-semibold mb-1">TOOL RESPONSE</div>
                  <pre className="text-xs text-sci-text-secondary font-mono bg-sci-panel/80 rounded-lg p-3 overflow-x-auto">
                    {JSON.stringify(JSON.parse(scenario.toolResponse), null, 2)}
                  </pre>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Step 5: Final answer */}
          <AnimatePresence>
            {isVisible('final-answer') && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3 items-start"
              >
                <div className="w-8 h-8 rounded-full bg-sci-accent/20 flex items-center justify-center text-sm shrink-0">🤖</div>
                <div className="flex-1 border border-sci-accent/30 rounded-xl bg-sci-accent/5 p-4">
                  <div className="text-[10px] text-sci-accent font-semibold mb-1">FINAL ANSWER</div>
                  <div className="text-sm text-sci-text">{scenario.finalAnswer}</div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Idle state */}
          {phase === 'idle' && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-10 text-sci-text-muted text-sm"
            >
              Select a scenario and press <span className="text-sci-emerald font-medium">Play</span> to watch the tool-use flow
            </motion.div>
          )}
        </div>

        {/* MCP section */}
        {difficulty !== 'curious' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="border border-sci-border rounded-xl bg-sci-surface/70 p-5 space-y-3"
          >
            <div className="text-xs text-sci-emerald font-semibold">🔌 Model Context Protocol (MCP)</div>
            <p className="text-xs text-sci-text-secondary leading-relaxed">
              MCP is an open standard that lets AI models discover and use tools from any provider using a unified interface.
              Instead of each model having custom tool integrations, MCP provides:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="bg-sci-panel/60 rounded-lg p-3">
                <span className="text-sci-text-secondary font-medium">📋 Schema</span>
                <p className="text-sci-text-muted mt-1">JSON-based tool definitions with types, descriptions, and validation</p>
              </div>
              <div className="bg-sci-panel/60 rounded-lg p-3">
                <span className="text-sci-text-secondary font-medium">🔄 Transport</span>
                <p className="text-sci-text-muted mt-1">Stdio or server-sent events (SSE) for communication between model and tools</p>
              </div>
              <div className="bg-sci-panel/60 rounded-lg p-3">
                <span className="text-sci-text-secondary font-medium">🔍 Discovery</span>
                <p className="text-sci-text-muted mt-1">Tools register capabilities so models can find and use them dynamically</p>
              </div>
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
          <div className="text-sci-accent font-semibold mb-2">💡 Tool use patterns</div>
          {byDifficulty(difficulty, {
            curious: (
              <>
                <p>• AI can search the web, run code, check weather, and more — using tools!</p>
                <p>• The AI decides WHEN to use a tool and WHAT to ask for.</p>
                <p>• After getting the tool's answer, the AI writes a natural response.</p>
              </>
            ),
            technical: (
              <>
                <p>• Tool schemas are injected into the system prompt, teaching the model what's available.</p>
                <p>• The model outputs a special JSON structure to invoke a tool (function calling).</p>
                <p>• Multi-step tool use: the model can chain multiple calls (ReAct: Reason → Act → Observe).</p>
                <p>• Challenges: tool selection accuracy, argument formatting, knowing when NOT to use tools.</p>
              </>
            ),
            'deep-dive': (
              <>
                <p>• Tool use is trained via supervised fine-tuning on (question, tool_call, result, answer) traces.</p>
                <p>• Toolformer (2023): self-supervised approach where the model learns to insert API calls into text by checking if they improve perplexity.</p>
                <p>• Gorilla (2023): retrieval-aware training for API calls, reducing hallucination of non-existent APIs.</p>
                <p>• Planning paradigms: MCTS for multi-tool sequences, LLM-as-judge for plan verification, and constitutional tool-use constraints for safety.</p>
              </>
            ),
          })}
        </motion.div>
      </div>
    </ModuleLayout>
  );
}
