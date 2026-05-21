import React from 'react';
import { Icons } from './Icon';
import { AppSettings, FontSize } from '../types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  onSave: (newSettings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, onSave }) => {
  const [localSettings, setLocalSettings] = React.useState(settings);

  React.useEffect(() => {
    setLocalSettings(settings);
  }, [settings, isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-[#09090b] border border-red-500/20 rounded-xl w-full max-w-lg shadow-2xl shadow-red-900/10 animate-slide-up overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between p-6 border-b border-white/5 shrink-0 bg-[#0a0a0a]">
          <h2 className="text-xl font-bold text-white flex items-center gap-2 font-mono">
            <Icons.Settings className="text-red-500" />
            WORMGPT Config
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <Icons.X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-8 overflow-y-auto">
          {/* Identity Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-widest font-mono border-b border-red-900/20 pb-2">
              Identity Protocol
            </h3>
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300">Operator Alias</label>
              <input 
                type="text"
                value={localSettings.userName}
                onChange={(e) => setLocalSettings({...localSettings, userName: e.target.value})}
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-red-500/50 transition-all placeholder-gray-700 font-mono text-sm"
                placeholder="Enter alias..."
              />
            </div>
          </div>

          {/* Intelligence Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-widest font-mono border-b border-red-900/20 pb-2">
              Intelligence Parameters
            </h3>

            {/* Model Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                <Icons.Cpu size={16} /> Neural Core (Model)
              </label>
              <select
                value={localSettings.model}
                onChange={(e) => setLocalSettings({...localSettings, model: e.target.value})}
                className="w-full bg-black border border-white/10 rounded-lg px-4 py-3 text-white focus:outline-none focus:ring-1 focus:ring-red-500/50 transition-all font-mono text-sm appearance-none cursor-pointer"
              >
                <optgroup label="DeepSeek (New)">
                  <option value="deepseek-v4-flash">Worm v6 (DeepSeek Flash)</option>
                </optgroup>
              </select>
            </div>
            
            {/* Creativity / Temperature */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                   <Icons.Sparkles size={14} className="text-red-400" /> Creativity (Temperature)
                </label>
                <span className="text-xs font-mono text-red-400">{localSettings.temperature.toFixed(1)}</span>
              </div>
              <input 
                type="range" 
                min="0" 
                max="2" 
                step="0.1"
                value={localSettings.temperature}
                onChange={(e) => setLocalSettings({...localSettings, temperature: parseFloat(e.target.value)})}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-600 hover:accent-red-500"
              />
              <div className="flex justify-between text-[10px] text-gray-500 font-mono uppercase">
                <span>Precise</span>
                <span>Balanced</span>
                <span>Creative</span>
              </div>
            </div>

             {/* Max Output Tokens */}
             <div className="space-y-3">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                   <Icons.MoreHorizontal size={14} className="text-red-400" /> Max Response Length
                </label>
                <span className="text-xs font-mono text-red-400">{localSettings.maxOutputTokens}</span>
              </div>
              <input 
                type="range" 
                min="1024" 
                max="32768" 
                step="1024"
                value={localSettings.maxOutputTokens}
                onChange={(e) => setLocalSettings({...localSettings, maxOutputTokens: parseInt(e.target.value)})}
                className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-red-600 hover:accent-red-500"
              />
            </div>
          </div>

          {/* Interface Section */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-red-500 uppercase tracking-widest font-mono border-b border-red-900/20 pb-2">
              Interface Protocol
            </h3>
            
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Font Size */}
              <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <Icons.Type size={16} /> Font Size
                  </label>
                  <div className="flex bg-black rounded-lg border border-white/10 p-1">
                      {(['small', 'medium', 'large'] as FontSize[]).map((size) => (
                          <button
                              key={size}
                              onClick={() => setLocalSettings({...localSettings, fontSize: size})}
                              className={`flex-1 capitalize text-xs py-1.5 rounded-md transition-all ${localSettings.fontSize === size ? 'bg-red-600 text-white shadow-md' : 'text-gray-500 hover:text-white'}`}
                          >
                              {size}
                          </button>
                      ))}
                  </div>
              </div>

              {/* Layout Width */}
              <div className="space-y-2">
                  <label className="text-sm font-medium text-gray-300 flex items-center gap-2">
                      <Icons.Maximize2 size={16} /> Viewport Mode
                  </label>
                  <button
                      onClick={() => setLocalSettings(prev => ({ ...prev, isFullWidth: !prev.isFullWidth }))}
                      className={`w-full flex items-center justify-between px-4 py-2 rounded-lg border transition-all ${localSettings.isFullWidth ? 'bg-red-900/20 border-red-500/30 text-red-400' : 'bg-black border-white/10 text-gray-400 hover:border-white/20'}`}
                  >
                      <span className="text-sm">{localSettings.isFullWidth ? 'Panoramic' : 'Focused'}</span>
                      {localSettings.isFullWidth && <Icons.Check size={16} />}
                  </button>
              </div>
            </div>
          </div>
        </div>

        <div className="p-6 border-t border-white/5 bg-[#0a0a0a] flex justify-end gap-3 shrink-0">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-500 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => {
              onSave(localSettings);
              onClose();
            }}
            className="px-6 py-2 text-sm font-medium bg-red-600 text-white rounded-lg hover:bg-red-500 active:scale-95 transition-all shadow-lg shadow-red-900/20"
          >
            Apply Config
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;