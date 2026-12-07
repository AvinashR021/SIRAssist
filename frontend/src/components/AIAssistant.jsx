import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import API from '../services/api';
import { Bot, X, Send, Trash2, Loader2 } from 'lucide-react';

export default function AIAssistant() {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const sendMessage = async (event) => {
    event?.preventDefault();
    const content = message.trim();
    if (!content || loading) return;
    const nextMessages = [...messages, { role: 'user', content }];
    setMessages(nextMessages);
    setMessage('');
    setLoading(true);
    try {
      const response = await API.post('/assistant/chat', {
        message: content,
        language: i18n.language,
        history: nextMessages
      });
      setMessages([...nextMessages, { role: 'assistant', content: response.data.message, source: response.data.source }]);
    } catch {
      setMessages([...nextMessages, { role: 'assistant', content: t('assistant.unavailable'), source: 'faq_fallback' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 z-30 rounded-full bg-indigo-600 text-white p-4 shadow-xl hover:bg-indigo-700 transition"
        aria-label={t('assistant.open')}
        title={t('assistant.open')}
      >
        <Bot className="w-6 h-6" />
      </button>

      {open && (
        <div className="fixed bottom-6 right-6 z-40 w-[min(92vw,380px)] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
          <div className="bg-indigo-700 text-white px-4 py-3 flex items-center justify-between">
            <div className="flex items-center gap-2"><Bot className="w-5 h-5" /><span className="font-semibold">{t('assistant.title')}</span></div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => setMessages([])} className="p-1.5 hover:bg-white/10 rounded" title={t('assistant.clear')}><Trash2 className="w-4 h-4" /></button>
              <button type="button" onClick={() => setOpen(false)} className="p-1.5 hover:bg-white/10 rounded" title={t('common.close')}><X className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="h-80 overflow-y-auto p-3 space-y-3 bg-slate-50">
            {messages.length === 0 && <p className="text-xs text-slate-500 bg-white rounded-xl p-3">{t('assistant.welcome')}</p>}
            {messages.map((item, index) => (
              <div key={`${item.role}-${index}`} className={`max-w-[88%] rounded-xl px-3 py-2 text-xs ${item.role === 'user' ? 'ml-auto bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-700'}`}>
                <p className="whitespace-pre-wrap">{item.content}</p>
                {item.source === 'faq_fallback' && <span className="block mt-1 text-[10px] opacity-70">{t('assistant.fallback')}</span>}
              </div>
            ))}
            {loading && <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-500 flex items-center gap-2"><Loader2 className="w-3.5 h-3.5 animate-spin" /> {t('assistant.thinking')}</div>}
          </div>
          <form onSubmit={sendMessage} className="p-3 border-t border-slate-200 flex gap-2">
            <input value={message} onChange={(event) => setMessage(event.target.value)} maxLength={1000} className="form-input text-xs flex-1" placeholder={t('assistant.placeholder')} />
            <button type="submit" disabled={!message.trim() || loading} className="btn btn-primary px-3 disabled:opacity-50" aria-label={t('common.submit')}><Send className="w-4 h-4" /></button>
          </form>
        </div>
      )}
    </>
  );
}
