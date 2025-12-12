import React, { useState } from 'react';
import { AppConfig, Question } from '../types';
import { Save, Plus, Trash2, Download, Upload, RefreshCw } from 'lucide-react';
import { isValidExpression } from '../services/mathService';

interface SettingsProps {
  config: AppConfig;
  questions: Question[];
  onSaveConfig: (cfg: AppConfig) => void;
  onSaveQuestions: (qs: Question[]) => void;
  onBack: () => void;
}

export const Settings: React.FC<SettingsProps> = ({ config, questions, onSaveConfig, onSaveQuestions, onBack }) => {
  const [localConfig, setLocalConfig] = useState<AppConfig>({ ...config });
  const [localQuestions, setLocalQuestions] = useState<Question[]>([...questions]);
  const [newQExpression, setNewQExpression] = useState('');
  const [jsonImport, setJsonImport] = useState('');

  const handleAddQuestion = () => {
    if (!newQExpression.trim()) return;
    if (!isValidExpression(newQExpression)) {
        alert("Некорректное выражение (проверьте скобки и операторы)");
        return;
    }

    const newQ: Question = {
      id: Date.now().toString(),
      expression: newQExpression.trim(),
    };
    setLocalQuestions([...localQuestions, newQ]);
    setNewQExpression('');
  };

  const handleRemoveQuestion = (id: string) => {
    setLocalQuestions(localQuestions.filter(q => q.id !== id));
  };

  const handleSave = () => {
    onSaveConfig(localConfig);
    onSaveQuestions(localQuestions);
    alert('Настройки и база данных сохранены!');
  };

  const exportData = () => {
    const data = { config: localConfig, questions: localQuestions };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'math-trainer-backup.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = () => {
    try {
        const data = JSON.parse(jsonImport);
        if(data.config && data.questions) {
            setLocalConfig(data.config);
            setLocalQuestions(data.questions);
            alert("Данные успешно загружены. Нажмите 'Сохранить изменения' чтобы применить.");
        } else {
            alert("Неверный формат JSON");
        }
    } catch (e) {
        alert("Ошибка чтения JSON");
    }
  };

  return (
    <div className="max-w-4xl mx-auto p-4 pb-20">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800">Настройки и База данных</h2>
        <button onClick={onBack} className="text-blue-600 hover:underline">← Назад в меню</button>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Config Section */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 space-y-4">
          <h3 className="text-lg font-semibold text-slate-700 border-b pb-2">Параметры Теста</h3>
          
          <div>
            <label className="block text-sm font-medium text-slate-600">Время теста (секунды)</label>
            <input 
              type="number" 
              value={localConfig.testTimeSeconds}
              onChange={(e) => setLocalConfig({...localConfig, testTimeSeconds: parseInt(e.target.value) || 60})}
              className="mt-1 w-full p-2 border rounded-md"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-600">Порог прохождения (%)</label>
            <input 
              type="number" 
              max="100"
              min="1"
              value={localConfig.passThresholdPercent}
              onChange={(e) => setLocalConfig({...localConfig, passThresholdPercent: parseInt(e.target.value) || 80})}
              className="mt-1 w-full p-2 border rounded-md"
            />
          </div>
          
          <div>
             <label className="block text-sm font-medium text-slate-600">Количество вопросов</label>
            <input 
              type="number" 
              max="50"
              min="1"
              value={localConfig.questionsPerTest}
              onChange={(e) => setLocalConfig({...localConfig, questionsPerTest: parseInt(e.target.value) || 10})}
              className="mt-1 w-full p-2 border rounded-md"
            />
          </div>
        </div>

        {/* Database Management */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col h-[500px]">
          <h3 className="text-lg font-semibold text-slate-700 border-b pb-2 mb-4">База заданий ({localQuestions.length})</h3>
          
          <div className="flex gap-2 mb-4">
            <input 
              type="text" 
              value={newQExpression}
              onChange={(e) => setNewQExpression(e.target.value)}
              placeholder="f(x), например: x^2 + 5x"
              className="flex-1 p-2 border rounded-md font-mono text-sm"
            />
            <button 
              onClick={handleAddQuestion}
              className="bg-green-600 text-white p-2 rounded-md hover:bg-green-700 transition"
            >
              <Plus size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2 pr-2">
            {localQuestions.map((q) => (
              <div key={q.id} className="flex justify-between items-center bg-slate-50 p-3 rounded border border-slate-100">
                <code className="text-sm font-mono text-blue-800">{q.expression}</code>
                <button 
                  onClick={() => handleRemoveQuestion(q.id)}
                  className="text-red-400 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      {/* Import/Export */}
       <div className="mt-8 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-semibold text-slate-700 border-b pb-2 mb-4">Перенос данных (JSON)</h3>
          <div className="flex gap-4 items-start">
             <button onClick={exportData} className="flex items-center gap-2 px-4 py-2 border border-slate-300 rounded hover:bg-slate-50">
                <Download size={18}/> Экспорт на диск
             </button>
             <div className="flex-1 flex gap-2">
                <input 
                    type="text" 
                    value={jsonImport}
                    onChange={(e) => setJsonImport(e.target.value)}
                    placeholder="Вставьте JSON строку здесь..."
                    className="flex-1 p-2 border rounded text-xs font-mono"
                />
                <button onClick={importData} className="flex items-center gap-2 px-4 py-2 bg-slate-200 rounded hover:bg-slate-300">
                    <Upload size={18}/> Импорт
                </button>
             </div>
          </div>
       </div>

      {/* Floating Save Button */}
      <div className="fixed bottom-6 right-6">
        <button 
          onClick={handleSave}
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-4 rounded-full shadow-lg hover:bg-blue-700 hover:scale-105 transition-all font-bold text-lg"
        >
          <Save size={24} /> Сохранить изменения
        </button>
      </div>
    </div>
  );
};