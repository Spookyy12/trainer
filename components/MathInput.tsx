import React, { useState, useEffect, useRef } from 'react';
import katex from 'https://esm.sh/katex@0.16.9';
import { toLatex } from '../services/mathService';
import { Eraser, Delete } from 'lucide-react';

interface MathInputProps {
  value: string;
  onChange: (val: string) => void;
  onEnter?: () => void;
  label?: string;
}

export const MathInput: React.FC<MathInputProps> = ({ value, onChange, onEnter, label }) => {
  const previewRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Update LaTeX preview
  useEffect(() => {
    if (previewRef.current) {
      try {
        const latex = toLatex(value);
        katex.render(latex || '\\text{...}', previewRef.current, {
          throwOnError: false,
          displayMode: true,
        });
      } catch (e) {
        // Handle quirks mode error or other render failures gracefully
        // by falling back to simple text
        console.warn("KaTeX render error:", e);
        previewRef.current.textContent = value || "...";
      }
    }
  }, [value]);

  const insertSymbol = (symbol: string, cursorOffset = 0) => {
    if (!inputRef.current) return;
    
    const start = inputRef.current.selectionStart || 0;
    const end = inputRef.current.selectionEnd || 0;
    
    const newValue = value.substring(0, start) + symbol + value.substring(end);
    onChange(newValue);
    
    // Restore focus and move cursor
    setTimeout(() => {
        if(inputRef.current) {
            inputRef.current.focus();
            inputRef.current.setSelectionRange(start + symbol.length + cursorOffset, start + symbol.length + cursorOffset);
        }
    }, 10);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && onEnter) {
      onEnter();
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Visual Preview */}
      <div className="bg-white border-2 border-slate-200 rounded-xl p-6 min-h-[100px] flex items-center justify-center shadow-sm">
        <div ref={previewRef} className="text-2xl text-slate-800" />
      </div>

      {/* Input Field */}
      <div className="relative">
        {label && <label className="block text-sm font-medium text-slate-600 mb-1">{label}</label>}
        <input
          ref={inputRef}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Введите ответ (например: 2x^2)"
          className="w-full p-4 pl-4 pr-12 text-lg font-mono bg-slate-50 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
          autoComplete="off"
        />
        <button 
            onClick={() => onChange('')}
            className="absolute right-3 top-[calc(50%+2px)] -translate-y-1/2 text-slate-400 hover:text-red-500 p-1"
            title="Очистить"
        >
            <Eraser size={20} />
        </button>
      </div>

      {/* Virtual Keypad */}
      <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
        <KeyButton label="x" onClick={() => insertSymbol('x')} />
        <KeyButton label="^2" display={<span>x²</span>} onClick={() => insertSymbol('^2')} />
        <KeyButton label="^" display={<span>xⁿ</span>} onClick={() => insertSymbol('^')} />
        <KeyButton label="sqrt()" display={<span>√</span>} onClick={() => insertSymbol('sqrt()', -1)} />
        <KeyButton label="/" display={<span>÷</span>} onClick={() => insertSymbol('/')} />
        <KeyButton label="(" onClick={() => insertSymbol('(')} />
        <KeyButton label=")" onClick={() => insertSymbol(')')} />
        <KeyButton label="sin()" onClick={() => insertSymbol('sin()', -1)} />
        <KeyButton label="cos()" onClick={() => insertSymbol('cos()', -1)} />
        <KeyButton label="tan()" onClick={() => insertSymbol('tan()', -1)} />
        <KeyButton label="ln()" onClick={() => insertSymbol('ln()', -1)} />
        <KeyButton label="e^" onClick={() => insertSymbol('e^')} />
      </div>
    </div>
  );
};

const KeyButton: React.FC<{ label: string, display?: React.ReactNode, onClick: () => void }> = ({ label, display, onClick }) => (
  <button
    onClick={onClick}
    className="bg-white hover:bg-blue-50 active:bg-blue-100 border border-slate-200 text-slate-700 font-medium rounded-md py-2 px-1 shadow-sm transition-colors text-sm sm:text-base flex justify-center items-center"
  >
    {display || label}
  </button>
);