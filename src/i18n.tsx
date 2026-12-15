import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import Backend from 'i18next-http-backend'
import LanguageDetector from 'i18next-browser-languagedetector'

i18n
  .use(Backend)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    fallbackLng: 'en',
    debug: true,

    interpolation: {
      escapeValue: false,
    },

    // ADD THIS DETECTION BLOCK
    detection: {
      // Check the cookie first, then localStorage, then browser settings
      order: ['cookie', 'localStorage', 'navigator'],

      // Tell it to look for the cookie named 'locale' (which we set in the toolbar)
      lookupCookie: 'locale',

      // If it detects a language, save it back to the 'locale' cookie
      caches: ['cookie'],
      cookieOptions: { path: '/', sameSite: 'lax' }
    }
  }).then(() => {
  ;(window as any).i18n = i18n   // ← expose for debugging
})

export default i18n



