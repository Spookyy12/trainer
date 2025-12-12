import React, { useState, useEffect, useCallback } from 'react';
import { AppConfig, AppMode, Question, TestResult } from './types';
import { checkDerivative, toLatex, getDerivativeString } from './services/mathService';
import { MathInput } from './components/MathInput';
import { Settings } from './components/Settings';
import katex from 'https://esm.sh/katex@0.16.9';
import { Clock, CheckCircle, XCircle, Settings as SettingsIcon, BookOpen, GraduationCap, Play, RotateCcw } from 'lucide-react';

// Initial Database
const INITIAL_QUESTIONS: Question[] = [
  { id: '1', expression: 'x^2' },
  { id: '2', expression: '3x^3' },
  { id: '3', expression: 'sin(x)' },
  { id: '4', expression: 'cos(2x)' },
  { id: '5', expression: 'e^x' },
  { id: '6', expression: 'ln(x)' },
  { id: '7', expression: 'sqrt(x)' },
  { id: '8', expression: '1/x' },
  { id: '9', expression: 'x^2 + 2x' },
  { id: '10', expression: 'tan(x)' },
  { id: '11', expression: '5' },
  { id: '12', expression: 'x^0.5' },
];

const DEFAULT_CONFIG: AppConfig = {
  testTimeSeconds: 300, // 5 minutes
  passThresholdPercent: 80,
  questionsPerTest: 10,
};

// --- Helper Components ---

const RenderMath = ({ math, className = '' }: { math: string, className?: string }) => {
  const containerRef = React.useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (containerRef.current) {
      try {
        katex.render(toLatex(math), containerRef.current, { throwOnError: false });
      } catch (e) {
        // Fallback for quirks mode or other critical errors
        console.warn("KaTeX render error:", e);
        containerRef.current.textContent = math;
      }
    }
  }, [math]);
  return <span ref={containerRef} className={className} />;
};

export default function App() {
  // --- State ---
  const [mode, setMode] = useState<AppMode>(AppMode.MENU);
  
  // Data Persistence
  const [questions, setQuestions] = useState<Question[]>(() => {
    const saved = localStorage.getItem('math_questions');
    return saved ? JSON.parse(saved) : INITIAL_QUESTIONS;
  });
  const [config, setConfig] = useState<AppConfig>(() => {
    const saved = localStorage.getItem('math_config');
    return saved ? JSON.parse(saved) : DEFAULT_CONFIG;
  });

  // Active Session State
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [currentTestQuestions, setCurrentTestQuestions] = useState<Question[]>([]);
  const [userAnswer, setUserAnswer] = useState('');
  const [timeLeft, setTimeLeft] = useState(0);
  const [testResult, setTestResult] = useState<TestResult | null>(null);
  
  // Training Feedback
  const [trainingFeedback, setTrainingFeedback] = useState<'correct' | 'incorrect' | null>(null);
  const [trainingHistory, setTrainingHistory] = useState<number>(0);

  // --- Persistence Handlers ---
  const saveConfig = (newConfig: AppConfig) => {
    setConfig(newConfig);
    localStorage.setItem('math_config', JSON.stringify(newConfig));
  };

  const saveQuestions = (newQuestions: Question[]) => {
    setQuestions(newQuestions);
    localStorage.setItem('math_questions', JSON.stringify(newQuestions));
  };

  // --- Logic ---

  const startTest = () => {
    // Shuffle and pick
    const shuffled = [...questions].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, config.questionsPerTest);
    
    if (selected.length === 0) {
      alert("В базе нет вопросов!");
      return;
    }

    setCurrentTestQuestions(selected);
    setCurrentQuestionIndex(0);
    setUserAnswer('');
    setTimeLeft(config.testTimeSeconds);
    setTestResult({ score: 0, total: selected.length, passed: false, history: [] });
    setMode(AppMode.TEST);
  };

  const startTraining = () => {
    if (questions.length === 0) {
      alert("В базе нет вопросов!");
      return;
    }
    const randomQ = questions[Math.floor(Math.random() * questions.length)];
    setCurrentTestQuestions([randomQ]); // Just store one in the array for simplicity
    setCurrentQuestionIndex(0);
    setUserAnswer('');
    setTrainingFeedback(null);
    setMode(AppMode.TRAINING);
  };

  const nextTrainingQuestion = () => {
    const randomQ = questions[Math.floor(Math.random() * questions.length)];
    setCurrentTestQuestions([randomQ]);
    setUserAnswer('');
    setTrainingFeedback(null);
  };

  const submitTrainingAnswer = () => {
    if (!currentTestQuestions[0]) return;
    const isCorrect = checkDerivative(currentTestQuestions[0].expression, userAnswer);
    setTrainingFeedback(isCorrect ? 'correct' : 'incorrect');
    if (isCorrect) setTrainingHistory(h => h + 1);
  };

  const submitTestAnswer = () => {
    if (!testResult) return;
    
    const currentQ = currentTestQuestions[currentQuestionIndex];
    const isCorrect = checkDerivative(currentQ.expression, userAnswer);

    const newHistory = [
      ...testResult.history,
      { question: currentQ.expression, userAnswer, correct: isCorrect }
    ];

    const newResult = {
      ...testResult,
      score: testResult.score + (isCorrect ? 1 : 0),
      history: newHistory,
    };
    
    setTestResult(newResult);

    if (currentQuestionIndex + 1 >= currentTestQuestions.length) {
      finishTest(newResult);
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
      setUserAnswer('');
    }
  };

  const finishTest = (finalResult: TestResult) => {
    const percentage = (finalResult.score / finalResult.total) * 100;
    const passed = percentage >= config.passThresholdPercent;
    setTestResult({ ...finalResult, passed });
    // Keep mode as TEST but show result screen (handled in render)
    setCurrentQuestionIndex(-1); // Indicator for "Results Screen"
  };

  // Timer Effect
  useEffect(() => {
    let timer: any;
    if (mode === AppMode.TEST && timeLeft > 0 && currentQuestionIndex !== -1) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            // Time ran out!
            if (testResult) finishTest(testResult);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [mode, timeLeft, currentQuestionIndex, testResult]);


  // --- Render Views ---

  if (mode === AppMode.SETTINGS) {
    return (
      <Settings 
        config={config} 
        questions={questions} 
        onSaveConfig={saveConfig} 
        onSaveQuestions={saveQuestions}
        onBack={() => setMode(AppMode.MENU)}
      />
    );
  }

  // --- Menu View ---
  if (mode === AppMode.MENU) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-100 to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-2xl w-full rounded-2xl shadow-xl p-8 border border-white/50">
          <header className="text-center mb-10">
            <h1 className="text-4xl font-extrabold text-slate-800 mb-2">Тренажер по производным</h1>
            <p className="text-slate-500">Система подготовки и тестирования знаний</p>
          </header>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <button 
              onClick={startTraining}
              className="group relative overflow-hidden bg-white border-2 border-blue-100 hover:border-blue-500 p-6 rounded-xl transition-all shadow-sm hover:shadow-md text-left"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition">
                <BookOpen size={64} className="text-blue-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-blue-600 transition">Тренировка</h3>
              <p className="text-sm text-slate-500">Свободный режим. Моментальная проверка ответов. Без ограничений по времени.</p>
            </button>

            <button 
              onClick={startTest}
              className="group relative overflow-hidden bg-white border-2 border-orange-100 hover:border-orange-500 p-6 rounded-xl transition-all shadow-sm hover:shadow-md text-left"
            >
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition">
                <GraduationCap size={64} className="text-orange-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-orange-600 transition">Тест</h3>
              <p className="text-sm text-slate-500">Экзаменационный режим. {Math.floor(config.testTimeSeconds/60)} минут. Проходной балл {config.passThresholdPercent}%.</p>
            </button>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100 flex justify-center">
            <button 
              onClick={() => setMode(AppMode.SETTINGS)}
              className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition px-4 py-2 rounded-lg hover:bg-slate-50"
            >
              <SettingsIcon size={18} /> Настройки и База данных
            </button>
          </div>
        </div>
      </div>
    );
  }

  // --- Test Results View ---
  if (mode === AppMode.TEST && currentQuestionIndex === -1 && testResult) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white max-w-2xl w-full rounded-2xl shadow-xl p-8">
          <div className={`text-center mb-8 p-6 rounded-xl ${testResult.passed ? 'bg-green-50' : 'bg-red-50'}`}>
            <h2 className={`text-3xl font-bold mb-2 ${testResult.passed ? 'text-green-700' : 'text-red-700'}`}>
              {testResult.passed ? 'ДОПУЩЕН' : 'НЕ ДОПУЩЕН'}
            </h2>
            <p className="text-slate-600">
              Вы набрали {testResult.score} из {testResult.total} ({Math.round(testResult.score/testResult.total*100)}%)
            </p>
          </div>

          <div className="space-y-3 mb-8 max-h-[400px] overflow-y-auto">
            {testResult.history.map((h, i) => (
              <div key={i} className="flex justify-between items-center p-3 bg-slate-50 rounded border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="font-mono text-lg font-bold text-slate-700">
                    (<RenderMath math={h.question} />)'
                  </div>
                  <span className="text-slate-400">→</span>
                  <div className="font-mono text-slate-600">
                     <RenderMath math={h.userAnswer || "?"} />
                  </div>
                </div>
                {h.correct ? <CheckCircle className="text-green-500" size={20} /> : <XCircle className="text-red-500" size={20} />}
              </div>
            ))}
          </div>

          <button 
            onClick={() => setMode(AppMode.MENU)}
            className="w-full bg-slate-800 text-white py-3 rounded-lg font-bold hover:bg-slate-900 transition"
          >
            Вернуться в меню
          </button>
        </div>
      </div>
    );
  }

  // --- Active Test/Training View ---
  const currentQ = currentTestQuestions[currentQuestionIndex];
  
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center pt-10 p-4">
      <div className="w-full max-w-3xl mb-4 flex justify-between items-center">
         <button onClick={() => setMode(AppMode.MENU)} className="text-slate-500 hover:text-slate-800">
            Выход
         </button>
         {mode === AppMode.TEST && (
            <div className={`flex items-center gap-2 font-mono text-xl font-bold ${timeLeft < 60 ? 'text-red-600 animate-pulse' : 'text-slate-700'}`}>
                <Clock size={20} />
                {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
            </div>
         )}
         {mode === AppMode.TRAINING && (
            <div className="text-slate-500 text-sm">Решено верно: {trainingHistory}</div>
         )}
      </div>

      <div className="w-full max-w-3xl bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
        {/* Progress Bar (Test Only) */}
        {mode === AppMode.TEST && (
            <div className="w-full bg-slate-100 h-2">
                <div 
                    className="bg-blue-600 h-2 transition-all duration-300" 
                    style={{ width: `${((currentQuestionIndex) / config.questionsPerTest) * 100}%` }}
                />
            </div>
        )}

        <div className="p-8 md:p-12">
            <h2 className="text-center text-slate-500 uppercase tracking-wider text-sm font-semibold mb-6">
                {mode === AppMode.TEST ? `Вопрос ${currentQuestionIndex + 1} из ${config.questionsPerTest}` : 'Режим Тренировки'}
            </h2>

            <div className="flex justify-center items-center mb-10">
                <div className="text-4xl md:text-5xl font-mono font-bold text-slate-800 bg-slate-50 px-8 py-6 rounded-xl border-2 border-slate-100">
                   ( <RenderMath math={currentQ?.expression || ''} /> )' = ?
                </div>
            </div>

            <div className="mb-8">
                <MathInput 
                    value={userAnswer}
                    onChange={setUserAnswer}
                    onEnter={mode === AppMode.TRAINING ? submitTrainingAnswer : submitTestAnswer}
                    label="Введите производную:"
                />
            </div>

            {/* Training Feedback */}
            {mode === AppMode.TRAINING && trainingFeedback && (
                <div className={`mb-6 p-4 rounded-lg flex items-center gap-3 ${trainingFeedback === 'correct' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                    {trainingFeedback === 'correct' ? <CheckCircle /> : <XCircle />}
                    <div>
                        <p className="font-bold">{trainingFeedback === 'correct' ? 'Верно!' : 'Неверно.'}</p>
                        {trainingFeedback === 'incorrect' && (
                            <p className="text-sm mt-1">Правильный ответ: <span className="font-mono font-bold">{getDerivativeString(currentQ.expression)}</span></p>
                        )}
                    </div>
                </div>
            )}

            <div className="flex justify-end gap-4">
                {mode === AppMode.TRAINING ? (
                    <>
                         {trainingFeedback === 'correct' ? (
                            <button 
                                onClick={nextTrainingQuestion}
                                className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 flex items-center gap-2"
                            >
                                Дальше <Play size={18} fill="currentColor" />
                            </button>
                         ) : (
                            <div className="flex gap-2 w-full justify-end">
                                <button 
                                    onClick={nextTrainingQuestion}
                                    className="px-4 py-3 text-slate-500 hover:text-slate-700"
                                >
                                    Пропустить
                                </button>
                                <button 
                                    onClick={submitTrainingAnswer}
                                    className="bg-slate-800 text-white px-8 py-3 rounded-lg font-bold hover:bg-slate-900"
                                >
                                    Проверить
                                </button>
                            </div>
                         )}
                    </>
                ) : (
                    <button 
                        onClick={submitTestAnswer}
                        className="bg-blue-600 text-white px-8 py-3 rounded-lg font-bold hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all w-full md:w-auto"
                    >
                        {currentQuestionIndex === config.questionsPerTest - 1 ? 'Завершить тест' : 'Следующий вопрос'}
                    </button>
                )}
            </div>
        </div>
      </div>
    </div>
  );
}