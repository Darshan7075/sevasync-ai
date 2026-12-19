import { createContext, useContext } from 'react';

export const SUPPORTED_LANGS = [
  { id: 'en', label: 'EN' },
  { id: 'hi', label: 'हिं' },
  { id: 'gu', label: 'ગુ' },
];

const DICT = {
  en: {
    nav_home: 'Home',
    nav_dashboard: 'Dashboard',
    nav_reports: 'Reports',
    nav_data_input: 'Report a Need',
    nav_volunteers: 'Volunteers',
    nav_matching: 'Matching',
    nav_map: 'Map View',
    nav_live_map: 'Live Monitor',
    nav_predictions: 'Predictions',
    nav_impact: 'Impact',
    nav_chat: 'AI Chat',
    nav_blood_bank: 'Blood Bank',
    nav_ngos: 'NGOs',
    nav_alerts: 'Alerts',
    nav_notifications: 'Notifications',
    tagline: 'From scattered reports to smart action',
  },
  hi: {
    nav_home: 'होम',
    nav_dashboard: 'डैशबोर्ड',
    nav_reports: 'रिपोर्ट्स',
    nav_data_input: 'ज़रूरत रिपोर्ट करें',
    nav_volunteers: 'स्वयंसेवक',
    nav_matching: 'मिलान',
    nav_map: 'मैप',
    nav_live_map: 'लाइव मॉनिटर',
    nav_predictions: 'पूर्वानुमान',
    nav_alerts: 'अलर्ट',
    nav_chat: 'AI चैट',
    nav_blood_bank: 'ब्लड बैंक',
    nav_ngos: 'NGOs',
    nav_notifications: 'सूचनाएं',
    tagline: 'बिखरी रिपोर्ट से स्मार्ट कार्रवाई',
  },
  gu: {
    nav_home: 'હોમ',
    nav_dashboard: 'ડેશબોર્ડ',
    nav_reports: 'રિપોર્ટ્સ',
    nav_data_input: 'જરૂરિયાત રિપોર્ટ કરો',
    nav_volunteers: 'સ્વયંસેવકો',
    nav_matching: 'મેચિંગ',
    nav_map: 'મેપ',
    nav_live_map: 'લાઈવ મોનિટર',
    nav_predictions: 'અનુમાન',
    nav_alerts: 'એલર્ટ્સ',
    nav_chat: 'AI ચેટ',
    nav_blood_bank: 'બ્લડ બેન્ક',
    nav_ngos: 'NGOs',
    nav_notifications: 'સૂચનાઓ',
    tagline: 'છૂટાછવાયા રિપોર્ટથી સ્માર્ટ કાર્યવાહી',
  },

};

export const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
});

export function useLang() {
  return useContext(LanguageContext);
}

export function t(lang, key) {
  const table = DICT[lang] || DICT.en;
  return table[key] ?? DICT.en[key] ?? key;
}

