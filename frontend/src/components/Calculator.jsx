import { useState, useEffect, useCallback } from 'react';

const API = '/api';

const BTN = {
  number: 'bg-zinc-800 hover:bg-zinc-700 text-white',
  operator: 'bg-zinc-700 hover:bg-zinc-600 text-amber-400',
  action: 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300',
  equals: 'bg-amber-500 hover:bg-amber-400 text-black font-semibold',
  danger: 'bg-zinc-900 hover:bg-red-900/40 text-red-400',
};

function Button({ label, onClick, variant = 'number', wide = false, tall = false }) {
  return (
    <button
      onClick={onClick}
      className={`
        ${BTN[variant]}
        ${wide ? 'col-span-2' : ''}
        ${tall ? 'row-span-2' : ''}
        rounded-2xl text-lg font-medium
        transition-all duration-100 active:scale-95
        flex items-center justify-center
        select-none cursor-pointer
        h-14
      `}
    >
      {label}
    </button>
  );
}

function HistoryPanel({ history, onDelete, onClearAll, onUseResult }) {
  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-zinc-400 text-sm font-medium uppercase tracking-widest">History</h2>
        {history.length > 0 && (
          <button
            onClick={onClearAll}
            className="text-xs text-red-400/70 hover:text-red-400 transition-colors"
          >
            Clear all
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto space-y-2 pr-1">
        {history.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-zinc-600 text-sm text-center">
            <span className="text-2xl mb-2">🧮</span>
            No calculations yet
          </div>
        ) : (
          history.map((item) => (
            <div
              key={item.id}
              className="group bg-zinc-900/60 hover:bg-zinc-800/60 rounded-xl p-3 transition-colors cursor-pointer"
              onClick={() => onUseResult(item.result)}
            >
              <div className="text-zinc-500 text-xs truncate">{item.expression}</div>
              <div className="text-white text-sm font-medium mt-0.5">= {item.result}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-zinc-600 text-xs">
                  {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
                <button
                  onClick={(e) => { e.stopPropagation(); onDelete(item.id); }}
                  className="text-zinc-700 hover:text-red-400 transition-colors text-xs opacity-0 group-hover:opacity-100"
                >
                  ✕
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default function Calculator() {
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(true);
  const [error, setError] = useState('');
  const [memory, setMemory] = useState(0);
  const [memoryActive, setMemoryActive] = useState(false);

  const fetchHistory = useCallback(async () => {
    try {
      const res = await fetch(`${API}/history`);
      const data = await res.json();
      setHistory(Array.isArray(data) ? data : []);
    } catch {
      // backend may not be reachable in dev without docker
    }
  }, []);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const saveCalculation = async (expr, result) => {
    try {
      await fetch(`${API}/calculate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expression: expr, result: String(result) }),
      });
      fetchHistory();
    } catch {
      // silent
    }
  };

  const handleNumber = (num) => {
    setError('');
    if (waitingForOperand) {
      setDisplay(String(num));
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? String(num) : display + num);
    }
  };

  const handleDecimal = () => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) setDisplay(display + '.');
  };

  const handleOperator = (op) => {
    setError('');
    const current = parseFloat(display);
    setExpression(`${expression}${display} ${op} `);
    setWaitingForOperand(true);
  };

  const handleEquals = async () => {
    if (!expression) return;
    const fullExpr = expression + display;
    try {
      // safe eval via Function (only arithmetic)
      const sanitized = fullExpr.replace(/[^0-9+\-*/.() ]/g, '');
      // eslint-disable-next-line no-new-func
      const result = Function(`"use strict"; return (${sanitized})`)();
      if (!isFinite(result)) { setError('Error'); setDisplay('0'); setExpression(''); return; }
      const rounded = parseFloat(result.toFixed(10));
      setDisplay(String(rounded));
      setExpression('');
      setWaitingForOperand(true);
      await saveCalculation(fullExpr, rounded);
    } catch {
      setError('Error');
      setDisplay('0');
      setExpression('');
    }
  };

  const handleClear = () => {
    setDisplay('0');
    setExpression('');
    setWaitingForOperand(false);
    setError('');
  };

  const handleBackspace = () => {
    if (waitingForOperand) return;
    setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  };

  const handleToggleSign = () => {
    setDisplay(String(parseFloat(display) * -1));
  };

  const handlePercent = () => {
    setDisplay(String(parseFloat(display) / 100));
  };

  const handleMemoryStore = () => { setMemory(parseFloat(display)); setMemoryActive(true); };
  const handleMemoryRecall = () => { if (memoryActive) { setDisplay(String(memory)); setWaitingForOperand(false); } };
  const handleMemoryClear = () => { setMemory(0); setMemoryActive(false); };
  const handleMemoryAdd = () => { setMemory(m => m + parseFloat(display)); setMemoryActive(true); };

  const handleDeleteHistory = async (id) => {
    await fetch(`${API}/history/${id}`, { method: 'DELETE' });
    fetchHistory();
  };

  const handleClearAll = async () => {
    await fetch(`${API}/history`, { method: 'DELETE' });
    fetchHistory();
  };

  const handleUseResult = (result) => {
    setDisplay(result);
    setWaitingForOperand(false);
    setExpression('');
  };

  return (
    <div className="min-h-screen bg-[#0f0f13] flex items-center justify-center p-4">
      <div className="flex gap-4 items-start w-full max-w-3xl">

        {/* Calculator */}
        <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800/50 rounded-3xl p-5 shadow-2xl w-72 flex-shrink-0">

          {/* Display */}
          <div className="bg-zinc-950 rounded-2xl p-4 mb-4 min-h-[96px] flex flex-col justify-between border border-zinc-800/30">
            <div className="text-zinc-600 text-xs h-4 truncate text-right">
              {expression || ' '}
            </div>
            {error ? (
              <div className="text-red-400 text-3xl text-right font-light">{error}</div>
            ) : (
              <div className="text-white text-3xl text-right font-light break-all leading-tight">
                {display}
              </div>
            )}
          </div>

          {/* Memory row */}
          <div className="grid grid-cols-4 gap-2 mb-2">
            {[
              { label: 'MC', action: handleMemoryClear, disabled: !memoryActive },
              { label: 'MR', action: handleMemoryRecall, disabled: !memoryActive },
              { label: 'M+', action: handleMemoryAdd },
              { label: 'MS', action: handleMemoryStore },
            ].map(({ label, action, disabled }) => (
              <button
                key={label}
                onClick={action}
                disabled={disabled}
                className={`rounded-xl text-xs py-2 transition-all duration-100 active:scale-95 select-none
                  ${disabled
                    ? 'bg-zinc-900/30 text-zinc-700 cursor-not-allowed'
                    : 'bg-zinc-800/60 hover:bg-zinc-700/60 text-zinc-300 cursor-pointer'}
                  ${memoryActive && (label === 'MR' || label === 'MC') ? 'text-amber-400' : ''}
                `}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Main buttons */}
          <div className="grid grid-cols-4 gap-2">
            <Button label="AC" onClick={handleClear} variant="action" />
            <Button label="+/-" onClick={handleToggleSign} variant="action" />
            <Button label="%" onClick={handlePercent} variant="action" />
            <Button label="÷" onClick={() => handleOperator('/')} variant="operator" />

            <Button label="7" onClick={() => handleNumber('7')} />
            <Button label="8" onClick={() => handleNumber('8')} />
            <Button label="9" onClick={() => handleNumber('9')} />
            <Button label="×" onClick={() => handleOperator('*')} variant="operator" />

            <Button label="4" onClick={() => handleNumber('4')} />
            <Button label="5" onClick={() => handleNumber('5')} />
            <Button label="6" onClick={() => handleNumber('6')} />
            <Button label="−" onClick={() => handleOperator('-')} variant="operator" />

            <Button label="1" onClick={() => handleNumber('1')} />
            <Button label="2" onClick={() => handleNumber('2')} />
            <Button label="3" onClick={() => handleNumber('3')} />
            <Button label="+" onClick={() => handleOperator('+')} variant="operator" />

            <Button label="⌫" onClick={handleBackspace} variant="danger" />
            <Button label="0" onClick={() => handleNumber('0')} />
            <Button label="." onClick={handleDecimal} />
            <Button label="=" onClick={handleEquals} variant="equals" />
          </div>
        </div>

        {/* History Panel */}
        <div className="flex-1">
          {/* Toggle button */}
          <button
            onClick={() => setShowHistory(h => !h)}
            className="mb-3 flex items-center gap-2 text-zinc-500 hover:text-zinc-300 transition-colors text-sm"
          >
            <span className={`transition-transform duration-200 ${showHistory ? 'rotate-90' : ''}`}>▶</span>
            {showHistory ? 'Hide' : 'Show'} History
          </button>

          {showHistory && (
            <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800/50 rounded-3xl p-5 shadow-2xl h-[480px]">
              <HistoryPanel
                history={history}
                onDelete={handleDeleteHistory}
                onClearAll={handleClearAll}
                onUseResult={handleUseResult}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
