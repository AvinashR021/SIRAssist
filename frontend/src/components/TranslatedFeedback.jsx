import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import i18n from '../i18n';
import API from '../services/api';

export default function TranslatedFeedback({ message, compact = false }) {
  const { t } = useTranslation();
  const [translated, setTranslated] = useState(message);
  const [source, setSource] = useState('original');
  const [showOriginal, setShowOriginal] = useState(false);

  useEffect(() => {
    let active = true;
    setTranslated(message);
    setSource('original');
    setShowOriginal(false);
    if (!message || i18n.language === 'en') return () => { active = false; };
    API.post('/translation', { message, language: i18n.language })
      .then((response) => {
        if (active) { setTranslated(response.data.translated); setSource(response.data.source); }
      })
      .catch(() => {});
    return () => { active = false; };
  }, [message, i18n.language]);

  if (compact) {
    return (
      <span>
        {showOriginal ? message : translated}
        {source !== 'original' && <button type="button" onClick={(event) => { event.stopPropagation(); setShowOriginal((value) => !value); }} className="ml-2 text-blue-600 hover:underline">{showOriginal ? t('translation.viewTranslated') : t('documents.viewOriginal')}</button>}
      </span>
    );
  }

  return (
    <div className="space-y-1">
      <p className="text-slate-700 italic bg-white p-2 rounded-lg border border-rose-100 text-[11px]">“{showOriginal ? message : translated}”</p>
      {source !== 'original' && <div className="flex items-center justify-between text-[10px] text-slate-500"><span>{t('translation.machine')}</span><button type="button" onClick={() => setShowOriginal((value) => !value)} className="text-blue-600 hover:underline">{showOriginal ? t('translation.viewTranslated') : t('documents.viewOriginal')}</button></div>}
    </div>
  );
}
