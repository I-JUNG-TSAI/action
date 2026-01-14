import React, { useState, useEffect, useRef } from 'react';
import { Play, Plus, RefreshCw, Clock, Trash2, Zap, Save, ChevronUp, ChevronDown } from 'lucide-react';

export default function App() {
  // --- 常數設定 ---
  const INITIAL_TIME = 60; // 需求 1: 時間改為 60 秒

  // --- 狀態管理 ---
  
  // 需求 2: 從 localStorage 初始化資料
  const [items, setItems] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('focus_list_items');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  // 根據是否有資料來決定初始狀態
  // 如果有舊資料，直接顯示結束畫面(清單頁)，避免資料被隱藏
  const [gameState, setGameState] = useState(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('focus_list_items');
      return saved && JSON.parse(saved).length > 0 ? 'finished' : 'idle';
    }
    return 'idle';
  });

  const [timeLeft, setTimeLeft] = useState(INITIAL_TIME);
  const [inputValue, setInputValue] = useState('');
  
  const inputRef = useRef(null);
  const listEndRef = useRef(null);

  // --- Effect 邏輯 ---

  // 新增：解決手機版上下白邊問題 (設定全域背景與 Theme Color)
  useEffect(() => {
    // 1. 設定全域背景色 (避免 iOS Safari 回彈或安全區域露出白色)
    // 使用 Slate-950 (#020617)
    const darkColor = '#020617';
    
    // 保存原始樣式以便 cleanup (雖然在這個單頁應用中通常不需要還原，但這是好習慣)
    const originalBodyBg = document.body.style.backgroundColor;
    const originalHtmlBg = document.documentElement.style.backgroundColor;

    document.body.style.backgroundColor = darkColor;
    document.documentElement.style.backgroundColor = darkColor;

    // 2. 動態設定 Meta Theme Color (讓瀏覽器網址列/狀態列變色)
    let metaTheme = document.querySelector('meta[name="theme-color"]');
    let createdMeta = false;
    
    if (!metaTheme) {
        metaTheme = document.createElement('meta');
        metaTheme.name = 'theme-color';
        document.head.appendChild(metaTheme);
        createdMeta = true;
    }
    const originalThemeColor = metaTheme.content;
    metaTheme.content = darkColor;

    return () => {
        document.body.style.backgroundColor = originalBodyBg;
        document.documentElement.style.backgroundColor = originalHtmlBg;
        if (createdMeta) {
            document.head.removeChild(metaTheme);
        } else {
            metaTheme.content = originalThemeColor;
        }
    };
  }, []);

  // 需求 2: 當 items 變動時，自動存入 localStorage
  useEffect(() => {
    localStorage.setItem('focus_list_items', JSON.stringify(items));
  }, [items]);

  // 倒數計時器邏輯
  useEffect(() => {
    let interval = null;
    if (gameState === 'running' && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setGameState('finished');
      if (interval) clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [gameState, timeLeft]);

  // 自動聚焦輸入框
  useEffect(() => {
    if (gameState === 'running' && inputRef.current) {
      inputRef.current.focus();
    }
  }, [gameState]);

  // 自動捲動到列表底部
  useEffect(() => {
    if (listEndRef.current) {
      listEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [items]);

  // --- 事件處理 ---

  const handleStart = () => {
    // 開始新的一輪，清空舊資料
    setItems([]);
    setTimeLeft(INITIAL_TIME);
    setGameState('running');
    setInputValue('');
  };

  const handleAddItem = (e) => {
    e.preventDefault();
    if (inputValue.trim()) {
      setItems([...items, { id: Date.now(), text: inputValue.trim() }]);
      setInputValue('');
    }
  };

  const handleReset = () => {
    // 重置回到首頁 (這也會清空畫面上的列表，因為回到 idle 狀態，但資料需手動清除或按開始才會真正清空)
    // 這裡我們選擇讓使用者回到 idle 狀態，準備下一次開始
    setGameState('idle');
    setTimeLeft(INITIAL_TIME);
    setItems([]); 
  };

  const handleDeleteItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  // 新增：上移項目
  const handleMoveUp = (index) => {
    if (index === 0) return;
    const newItems = [...items];
    [newItems[index - 1], newItems[index]] = [newItems[index], newItems[index - 1]];
    setItems(newItems);
  };

  // 新增：下移項目
  const handleMoveDown = (index) => {
    if (index === items.length - 1) return;
    const newItems = [...items];
    [newItems[index + 1], newItems[index]] = [newItems[index], newItems[index + 1]];
    setItems(newItems);
  };

  // 計算進度條
  const progressPercentage = (timeLeft / INITIAL_TIME) * 100;
  let progressColor = 'bg-blue-500';
  if (timeLeft < 20) progressColor = 'bg-yellow-500';
  if (timeLeft < 10) progressColor = 'bg-red-500';

  // --- 畫面元件 (Dark Mode) ---

  // 1. 閒置畫面 (開始頁)
  const renderIdle = () => (
    <div className="flex flex-col items-center justify-center h-full p-6 text-center space-y-8 animate-fade-in bg-slate-900">
      <div className="bg-slate-800 p-6 rounded-full ring-1 ring-slate-700 shadow-xl shadow-blue-900/20">
        <Zap size={64} className="text-blue-400" />
      </div>
      <div>
        <h1 className="text-3xl font-bold text-white mb-2">60秒專注清單</h1>
        <p className="text-slate-400">
          腦袋亂糟糟？<br/>
          給自己 60 秒，把所有雜事都倒出來。<br/>
          <span className="text-xs text-slate-500 mt-2 block">(資料會自動儲存於瀏覽器)</span>
        </p>
      </div>
      
      <button 
        onClick={handleStart}
        className="w-full max-w-xs bg-blue-600 hover:bg-blue-500 text-white text-xl font-bold py-4 px-8 rounded-2xl shadow-lg shadow-blue-900/50 transform transition active:scale-95 flex items-center justify-center gap-2"
      >
        <Play fill="currentColor" />
        開始計時
      </button>
    </div>
  );

  // 2. 進行中畫面
  const renderRunning = () => (
    <div className="flex flex-col h-full bg-slate-950">
      {/* 頂部計時器 */}
      <div className="bg-slate-900 shadow-lg border-b border-slate-800 p-4 sticky top-0 z-10">
        <div className="flex justify-between items-end mb-2">
          <span className="text-slate-400 font-medium">現在要做什麼？</span>
          <span className={`text-2xl font-mono font-bold ${timeLeft < 10 ? 'text-red-400' : 'text-blue-400'}`}>
            {Math.floor(timeLeft / 60)}:{(timeLeft % 60).toString().padStart(2, '0')}
          </span>
        </div>
        {/* 進度條 */}
        <div className="w-full bg-slate-800 rounded-full h-2.5 overflow-hidden">
          <div 
            className={`h-2.5 rounded-full transition-all duration-1000 ease-linear ${progressColor} shadow-[0_0_10px_rgba(0,0,0,0.3)]`} 
            style={{ width: `${progressPercentage}%` }}
          ></div>
        </div>
      </div>

      {/* 清單區域 */}
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {items.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-slate-700 space-y-2">
            <p>寫下第一件事...</p>
          </div>
        )}
        {items.map((item, index) => (
          <div key={item.id} className="bg-slate-900 p-3 rounded-xl border border-slate-800 flex items-center animate-slide-up shadow-sm">
            <span className="flex-shrink-0 w-6 h-6 bg-slate-800 text-blue-400 rounded-full flex items-center justify-center text-xs font-bold mr-3 border border-slate-700">
              {index + 1}
            </span>
            <span className="text-slate-200 text-lg break-all">{item.text}</span>
          </div>
        ))}
        <div ref={listEndRef} />
      </div>

      {/* 底部輸入框 */}
      <div className="p-4 bg-slate-900 border-t border-slate-800">
        <form onSubmit={handleAddItem} className="flex gap-2">
          <input
            ref={inputRef}
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            placeholder="輸入事項..."
            className="flex-1 bg-slate-950 text-white placeholder-slate-600 border border-slate-800 rounded-xl px-4 py-3 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition text-lg"
          />
          <button 
            type="submit" 
            disabled={!inputValue.trim()}
            className="bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white p-3 rounded-xl shadow-md transition active:scale-95"
          >
            <Plus size={28} />
          </button>
        </form>
      </div>
    </div>
  );

  // 3. 結束畫面
  const renderFinished = () => (
    <div className="flex flex-col h-full bg-slate-900">
      <div className="p-6 bg-slate-800 text-white text-center rounded-b-3xl shadow-lg relative overflow-hidden ring-1 ring-slate-700 border-b border-slate-700">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-500 to-purple-500"></div>
        <Clock className="mx-auto mb-2 text-blue-400" size={32} />
        <h2 className="text-2xl font-bold mb-1">
            {timeLeft === 0 ? "時間到！" : "已儲存"}
        </h2>
        <div className="flex justify-center items-center gap-2 text-slate-400">
            <Save size={14} />
            <p>資料已儲存於裝置</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-2">
        {items.length === 0 ? (
            <div className="text-center text-slate-600 mt-10">
                一片空白？沒關係，這也是一種整理。
            </div>
        ) : (
            items.map((item, index) => (
            <div key={item.id} className="flex items-center bg-slate-950 p-2 rounded-lg border border-slate-800 group hover:border-slate-700 transition-colors">
                {/* 排序按鈕區 */}
                <div className="flex flex-col gap-1 mr-2">
                    <button
                        onClick={() => handleMoveUp(index)}
                        disabled={index === 0}
                        className="text-slate-600 hover:text-blue-400 disabled:opacity-20 disabled:hover:text-slate-600 transition p-0.5"
                    >
                        <ChevronUp size={18} />
                    </button>
                    <button
                        onClick={() => handleMoveDown(index)}
                        disabled={index === items.length - 1}
                        className="text-slate-600 hover:text-blue-400 disabled:opacity-20 disabled:hover:text-slate-600 transition p-0.5"
                    >
                        <ChevronDown size={18} />
                    </button>
                </div>

                {/* 序號 */}
                <span className="text-slate-600 mr-2 text-sm font-mono w-6 text-center border-r border-slate-800 pr-2">
                    {index + 1}
                </span>

                {/* 內容 */}
                <span className="flex-1 text-slate-300 font-medium break-all px-1">
                    {item.text}
                </span>

                {/* 刪除按鈕 */}
                <button 
                    onClick={() => handleDeleteItem(item.id)}
                    className="text-slate-600 hover:text-red-400 p-2 opacity-100 sm:opacity-0 group-hover:opacity-100 transition"
                >
                <Trash2 size={18} />
                </button>
            </div>
            ))
        )}
      </div>

      <div className="p-4 bg-slate-900 border-t border-slate-800 space-y-3">
        {/* 需求 3: 移除複製按鈕，僅保留再來一次 */}
        <button 
          onClick={handleReset}
          className="w-full py-4 px-4 rounded-xl bg-blue-600 text-white font-bold hover:bg-blue-500 transition shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2"
        >
          <RefreshCw size={20} />
          再來一次 (清空並重新開始)
        </button>
      </div>
    </div>
  );

  return (
    // 修改外層 bg-black 為 bg-slate-950 以求一致
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-0 sm:p-4 font-sans">
      {/* 模擬手機外框 */}
      <div className="w-full max-w-md h-[100dvh] sm:h-[800px] bg-slate-950 sm:rounded-[2.5rem] sm:border-[8px] sm:border-slate-800 shadow-2xl shadow-blue-900/20 overflow-hidden relative">
        <div className="hidden sm:block absolute top-0 left-1/2 transform -translate-x-1/2 w-32 h-6 bg-slate-800 rounded-b-xl z-20 border-b border-x border-slate-900"></div>
        
        <div className="h-full pt-0 sm:pt-6">
            {gameState === 'idle' && renderIdle()}
            {gameState === 'running' && renderRunning()}
            {gameState === 'finished' && renderFinished()}
        </div>
      </div>
      
      <style>{`
        /* 全域樣式補強，防止回彈露出白色背景 */
        html, body {
            background-color: #020617; /* Slate-950 */
            overscroll-behavior-y: none; /* 阻止 iOS Safari 彈性捲動露出背景 */
        }
        @keyframes fade-in {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fade-in { animation: fade-in 0.5s ease-out; }
        .animate-slide-up { animation: slide-up 0.3s ease-out forwards; }
      `}</style>
    </div>
  );
}