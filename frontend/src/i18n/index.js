import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './locales/en.json';
import kn from './locales/kn.json';
import hi from './locales/hi.json';
import te from './locales/te.json';
import ta from './locales/ta.json';

export const supportedLanguages = [
  { code: 'en', nativeName: 'English' },
  { code: 'kn', nativeName: 'ಕನ್ನಡ' },
  { code: 'hi', nativeName: 'हिन्दी' },
  { code: 'te', nativeName: 'తెలుగు' },
  { code: 'ta', nativeName: 'தமிழ்' }
];

const savedLanguage = localStorage.getItem('sirassist_language') || 'en';

i18n
  .use(initReactI18next)
  .init({
    resources: { en: { translation: en }, kn: { translation: kn }, hi: { translation: hi }, te: { translation: te }, ta: { translation: ta } },
    lng: supportedLanguages.some(({ code }) => code === savedLanguage) ? savedLanguage : 'en',
    fallbackLng: 'en',
    interpolation: { escapeValue: false },
    returnNull: false
  });

export default i18n;
