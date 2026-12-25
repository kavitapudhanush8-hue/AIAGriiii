/**
 * LanguageContext — Global English / Telugu (తెలుగు) localization for AgriBot.
 * Persists selected language in localStorage and drives both UI text and AI chat language.
 */

import { createContext, useContext, useEffect, useState } from 'react';
import type { ReactNode } from 'react';

export type Language = 'en' | 'te';

const STORAGE_KEY = 'agribot_language_v1';

const translations = {
  en: {
    brandSubtitle: 'INDIAN FARMER ASSISTANT',
    farmerServices: 'FARMER SERVICES',
    madeForIndia: 'Made for Indian farms',
    madeForIndiaDesc: 'Crop guidance and useful farm information in one place.',
    madeForIndiaFooter: 'AgriBot · Farmer support',
    closeNav: 'Close navigation',
    openNav: 'Open navigation',

    servicesConnected: 'Services connected',
    serviceUnavailable: 'Service unavailable',
    checkingServices: 'Checking services',

    nav: {
      overview: 'Overview',
      chat: 'Ask AgriBot',
      cropRecommendation: 'Crop guidance',
      diseaseDetection: 'Plant health',
      weather: 'Weather updates',
      market: 'Mandi prices',
      cropInfo: 'Crop library',
      profile: 'My profile',
    },

    pageTitles: {
      '/': 'Farm overview',
      '/chat': 'Ask AgriBot',
      '/crop-recommendation': 'Crop guidance',
      '/disease-detection': 'Plant health',
      '/weather': 'Weather updates',
      '/market': 'Mandi prices',
      '/crop-info': 'Crop library',
      '/profile': 'My profile',
    } as Record<string, string>,

    dashboard: {
      badge: 'YOUR FARMING COMPANION',
      greeting: 'Namaskaram, Farmer',
      heroTitle: 'Better decisions begin in your field.',
      heroDesc: 'Practical crop guidance, plant health support, weather information and market updates — brought together for Indian farmers.',
      askBtn: 'Ask AgriBot',
      guidanceBtn: 'Get crop guidance',
      languagesLabel: 'English · తెలుగు · हिन्दी',
      farmerFocused: 'Farmer-focused information',
      deskEyebrow: 'YOUR FARM DESK',
      deskTitle: 'What would you like to do today?',
      deskHint: 'Choose a service to get started',
      tools: [
        { title: 'Ask AgriBot', subtitle: 'Get practical answers in your language', tag: 'AI farming help' },
        { title: 'Choose the right crop', subtitle: 'Recommendations from soil and climate inputs', tag: 'Soil-based guidance' },
        { title: 'Check a leaf for disease', subtitle: 'Upload a crop photo for an assessment', tag: 'Crop health' },
        { title: 'Local weather', subtitle: 'Open forecasts and farming advisories', tag: 'Plan field work' },
        { title: 'Mandi prices', subtitle: 'Explore available commodity prices', tag: 'Market watch' },
        { title: 'Crop knowledge', subtitle: 'Browse cultivation and crop-care guides', tag: 'Field reference' },
      ],
      guideEyebrow: 'CROP FIELD GUIDE',
      guideTitle: 'Crops grown across Andhra Pradesh',
      guideDesc: 'Open a crop guide for cultivation and care information.',
      crops: [
        { name: 'Paddy', local: 'Rice', note: 'Water and nutrient management' },
        { name: 'Chilli', local: 'Mirchi', note: 'Nursery, pests and disease care' },
        { name: 'Cotton', local: 'Patti', note: 'Crop protection and field practices' },
        { name: 'Groundnut', local: 'Verusenaga', note: 'Soil health and irrigation' },
      ],
      localUpdatesLabel: 'Local farm updates',
      localUpdatesTitle: 'Information for your area',
      localUpdatesDesc: 'Choose your location in the relevant service to view local weather and nearby market information. No location has been assumed.',
      weatherBtn: 'Weather',
      marketBtn: 'Mandi prices',
      routineTitle: 'A simple field routine',
      routineItems: [
        'Check soil moisture before irrigation.',
        'Inspect leaves and stems regularly.',
        'Review local weather before field spraying.',
        'Keep notes of field activities and inputs.',
      ],
      footer: 'AgriBot · Practical information for healthier crops and informed farming decisions.',
    },

    chat: {
      title: 'AgriBot Chat',
      online: 'Online',
      thinking: 'Thinking...',
      retry: 'Retry last message',
      clearChat: 'Clear conversation',
      history: 'History',
      historyTitle: 'Question History',
      clearHistory: 'Clear',
      noHistory: 'No questions yet',
      noHistoryDesc: 'Every question you ask will appear here for quick access.',
      jump: 'Jump',
      askAgain: 'Ask again',
      remove: 'Remove',
      welcomeTitle: "Hello! I'm AgriBot",
      welcomeDesc: 'Your AI farming assistant. Ask me anything about crops, soil, fertilizers, irrigation, pests, diseases, and more!',
      tryAsking: 'Try asking:',
      suggested: [
        '🌾 What soil is best for rice cultivation?',
        '💧 How often should I irrigate tomatoes?',
        '🐛 How to control pests in cotton crops?',
        '🌱 Best fertilizer for sugarcane?',
      ],
      inputPlaceholder: 'Ask your farming question...',
      disclaimer: 'AgriBot provides general agricultural information. Always verify with local agricultural professionals.',
    },

    cropRec: {
      title: '🌱 Crop Recommendation',
      subtitle: 'Enter your soil and climate parameters to get personalized crop recommendations.',
      quickPresets: '⚡ Quick Presets',
      paramsTitle: '🔬 Soil & Climate Parameters',
      submit: 'Get Recommendations',
      analyzing: 'Analyzing...',
      readyTitle: 'Ready for Recommendations',
      readyDesc: 'Adjust the soil & climate parameters on the left and click "Get Recommendations" to see the best crops for your land.',
      loadingText: 'Analyzing your soil conditions...',
      errorText: 'Failed to get recommendations. Please check your connection.',
      topRec: 'TOP RECOMMENDATION',
      suitability: 'suitability',
      tipsTitle: '💡 Cultivation Tips',
      matchSuffix: 'match',
    },

    disease: {
      title: '🔬 Disease Detection',
      subtitle: 'Upload a leaf photo to identify plant diseases and get management recommendations.',
      dropHere: 'Drop leaf image here',
      orClick: 'or click to browse',
      formats: 'JPG, PNG, JPEG supported',
      detectBtn: 'Detect Disease',
      analyzing: 'Analyzing...',
      tipsTitle: '📸 Photo Tips for Best Results',
      tips: [
        'Take a clear, focused photo of the affected leaf',
        'Ensure good lighting — avoid shadows',
        'Capture the entire leaf with symptoms visible',
        'Avoid blurry or very dark images',
        'Multiple photos? Use the clearest one',
      ],
      resultsTitle: 'Analysis Results',
      resultsDesc: 'Upload a leaf image and click "Detect Disease" to see AI-powered disease identification.',
      loadingTitle: 'Analyzing leaf image...',
      loadingSub: 'This may take a few seconds',
      cropLabel: 'Crop:',
      confidence: 'confidence',
      severitySuffix: 'Severity',
      causeLabel: 'Cause:',
      symptoms: '🔍 Symptoms',
      treatment: '💊 Treatment & Management',
      prevention: '🛡️ Prevention',
      invalidFile: 'Please upload an image file (JPG, PNG, JPEG)',
      failed: 'Analysis failed. Please try again with a clearer image.',
    },

    weather: {
      title: '🌦️ Weather Forecast',
      subtitle: 'Farming advisories & 7-day forecast',
      searchPlaceholder: 'Search city...',
      searchBtn: 'Search',
      loading: 'Loading weather data...',
      error: 'Failed to load weather data. Please try again.',
      retry: 'Retry',
      india: 'India',
      feelsLike: 'Feels like',
      humidity: 'Humidity',
      wind: 'Wind',
      rainChance: 'Rain Chance',
      visibility: 'Visibility',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      dewPoint: 'Dew point',
      uv: 'UV',
      updated: 'Updated',
      advisoriesTitle: 'Farming Advisories',
      forecastTitle: '📅 7-Day Forecast',
      today: 'Today',
      pressure: 'Pressure',
      windSpeed: 'Wind Speed',
    },

    market: {
      title: '💰 Market Prices',
      subtitleLoading: 'Loading...',
      updated: 'Updated',
      entries: 'price entries',
      refresh: 'Refresh',
      avgPrice: 'Avg Price',
      perQuintal: 'per quintal',
      rising: 'Rising',
      falling: 'Falling',
      total: 'Total',
      commodities: 'commodities',
      searchPlaceholder: 'Search crop or market...',
      sortCrop: 'Sort: Crop Name',
      sortPrice: 'Sort: Price (High)',
      sortChange: 'Sort: Change %',
      loading: 'Loading market prices...',
      headers: ['Crop', 'Market', 'Price (₹)', 'MSP (₹)', 'Change', 'Quality', 'Arrivals'],
    },

    cropInfo: {
      title: '📚 Crop Information',
      subtitle: 'Browse detailed guides for crops including soil, fertilizers, pests, and more.',
      searchPlaceholder: 'Search crops...',
      loadingList: 'Loading crops...',
      noCrops: 'No crops found',
      loadingDetail: 'Loading crop data...',
      selectTitle: 'Select a Crop',
      selectDesc: 'Click on a crop from the list to view detailed information.',
    },

    profile: {
      title: '👤 My Profile',
      subtitle: 'Personalize AgriBot with your farming details.',
      farmerFallback: 'AgriBot Farmer',
      farmlandSuffix: 'of farmland',
      personalInfo: 'Personal Information',
      fullName: 'Full Name',
      namePlaceholder: 'Your name',
      phone: 'Phone Number',
      location: 'Location',
      state: 'State',
      district: 'District',
      districtPlaceholder: 'Your district',
      farmInfo: 'Farm Information',
      landSize: 'Land Size',
      primaryCrops: 'Primary Crops Grown (select all that apply)',
      appSettings: 'App Settings',
      language: 'Language',
      languageDesc: 'Choose preferred language',
      notifications: 'Notifications',
      notificationsDesc: 'Weather and market alerts',
      saveBtn: 'Save Profile',
      savedBtn: 'Profile Saved!',
      langSwitchedNotice: 'Language updated across the entire app!',
    },
  },

  te: {
    brandSubtitle: 'భారతీయ రైతు సహాయకుడు',
    farmerServices: 'రైతు సేవలు',
    madeForIndia: 'భారతీయ వ్యవసాయానికి ప్రత్యేకంగా',
    madeForIndiaDesc: 'పంట సలహాలు మరియు ఉపయోగకరమైన వ్యవసాయ సమాచారం ఒకే చోట.',
    madeForIndiaFooter: 'AgriBot · రైతు సహాయం',
    closeNav: 'మెనూ మూసివేయండి',
    openNav: 'మెనూ తెరవండి',

    servicesConnected: 'సేవలు అనుసంధానించబడ్డాయి',
    serviceUnavailable: 'సేవ అందుబాటులో లేదు',
    checkingServices: 'సేవలను తనిఖీ చేస్తోంది',

    nav: {
      overview: 'అవలోకనం',
      chat: 'AgriBot ను అడగండి',
      cropRecommendation: 'పంట సలహా',
      diseaseDetection: 'పంట ఆరోగ్యం',
      weather: 'వాతావరణ సమాచారం',
      market: 'మార్కెట్ ధరలు',
      cropInfo: 'పంటల సమాచారం',
      profile: 'నా ప్రొఫైల్',
    },

    pageTitles: {
      '/': 'పొలం అవలోకనం',
      '/chat': 'AgriBot ను అడగండి',
      '/crop-recommendation': 'పంట సలహా',
      '/disease-detection': 'పంట ఆరోగ్యం',
      '/weather': 'వాతావరణ సమాచారం',
      '/market': 'మార్కెట్ ధరలు',
      '/crop-info': 'పంటల సమాచారం',
      '/profile': 'నా ప్రొఫైల్',
    } as Record<string, string>,

    dashboard: {
      badge: 'మీ వ్యవసాయ సహచరుడు',
      greeting: 'నమస్కారం, రైతు మిత్రమా',
      heroTitle: 'మెరుగైన నిర్ణయాలు మీ పొలం నుండే మొదలవుతాయి.',
      heroDesc: 'పంటల మార్గదర్శకత్వం, పంట ఆరోగ్య సహాయం, వాతావరణ సమాచారం మరియు మార్కెట్ ధరలు — భారతీయ రైతుల కోసం ఒకే చోట.',
      askBtn: 'AgriBot ను అడగండి',
      guidanceBtn: 'పంట సలహా పొందండి',
      languagesLabel: 'English · తెలుగు · हिन्दी',
      farmerFocused: 'రైతులకు ఉపయోగపడే సమాచారం',
      deskEyebrow: 'మీ వ్యవసాయ డెస్క్',
      deskTitle: 'ఈరోజు మీరు ఏమి చేయాలనుకుంటున్నారు?',
      deskHint: 'ప్రారంభించడానికి ఒక సేవను ఎంచుకోండి',
      tools: [
        { title: 'AgriBot ను అడగండి', subtitle: 'మీ భాషలో సులభమైన వ్యవసాయ సమాధానాలు పొందండి', tag: 'AI వ్యవసాయ సహాయం' },
        { title: 'సరైన పంటను ఎంచుకోండి', subtitle: 'నేల మరియు వాతావరణ వివరాల ఆధారంగా పంట సిఫార్సులు', tag: 'నేల ఆధారిత సలహా' },
        { title: 'ఆకు వ్యాధిని తనిఖీ చేయండి', subtitle: 'వ్యాధి నిర్ధారణ కోసం పంట ఆకు ఫోటోను అప్‌లోడ్ చేయండి', tag: 'పంట ఆరోగ్యం' },
        { title: 'స్థానిక వాతావరణం', subtitle: 'వాతావరణ సూచనలు మరియు వ్యవసాయ సలహాలు చూడండి', tag: 'పొలం పనుల ప్రణాళిక' },
        { title: 'మార్కెట్ ధరలు', subtitle: 'అందుబాటులో ఉన్న పంటల మార్కెట్ ధరలను తెలుసుకోండి', tag: 'మార్కెట్ పరిశీలన' },
        { title: 'పంటల జ్ఞానం', subtitle: 'సాగు మరియు పంట సంరక్షణ మార్గదర్శకాలను చూడండి', tag: 'పొలం రిఫరెన్స్' },
      ],
      guideEyebrow: 'పంట సాగు మార్గదర్శి',
      guideTitle: 'ఆంధ్రప్రదేశ్‌లో పండే ప్రధాన పంటలు',
      guideDesc: 'సాగు మరియు సంరక్షణ సమాచారం కోసం పంట గైడ్‌ను తెరవండి.',
      crops: [
        { name: 'వరి', local: 'Paddy', note: 'నీరు మరియు పోషకాల నిర్వహణ' },
        { name: 'మిర్చి', local: 'Chilli', note: 'నారు, పురుగులు మరియు వ్యాధుల సంరక్షణ' },
        { name: 'పత్తి', local: 'Cotton', note: 'పంట రక్షణ మరియు సాగు పద్ధతులు' },
        { name: 'వేరుశనగ', local: 'Groundnut', note: 'నేల ఆరోగ్యం మరియు నీటిపారుదల' },
      ],
      localUpdatesLabel: 'స్థానిక వ్యవసాయ సమాచారం',
      localUpdatesTitle: 'మీ ప్రాంతానికి సంబంధించిన సమాచారం',
      localUpdatesDesc: 'స్థానిక వాతావరణం మరియు దగ్గరి మార్కెట్ ధరలను చూడటానికి సంబంధిత సేవలో మీ ప్రాంతాన్ని ఎంచుకోండి.',
      weatherBtn: 'వాతావరణం',
      marketBtn: 'మార్కెట్ ధరలు',
      routineTitle: 'రోజువారీ సాధారణ పొలం పనులు',
      routineItems: [
        'నీరు పెట్టే ముందు నేల తేమను పరిశీలించండి.',
        'ఆకులు మరియు కాండాలను క్రమంగా తనిఖీ చేయండి.',
        'మందులు పిచికారీ చేసే ముందు స్థానిక వాతావరణం చూడండి.',
        'పొలం పనులు మరియు ఖర్చుల వివరాలు నమోదు చేయండి.',
      ],
      footer: 'AgriBot · ఆరోగ్యకరమైన పంటలు మరియు మెరుగైన వ్యవసాయ నిర్ణయాల కోసం ఉపయోగకరమైన సమాచారం.',
    },

    chat: {
      title: 'AgriBot చాట్',
      online: 'ఆన్‌లైన్',
      thinking: 'ఆలోచిస్తోంది...',
      retry: 'చివరి సందేశాన్ని మళ్ళీ పంపండి',
      clearChat: 'సంభాషణను క్లియర్ చేయండి',
      history: 'చరిత్ర',
      historyTitle: 'ప్రశ్నల చరిత్ర',
      clearHistory: 'క్లియర్',
      noHistory: 'ఇంకా ప్రశ్నలు లేవు',
      noHistoryDesc: 'మీరు అడిగే ప్రతి ప్రశ్న త్వరిత పరిశీలన కోసం ఇక్కడ కనిపిస్తుంది.',
      jump: 'చూడండి',
      askAgain: 'మళ్ళీ అడగండి',
      remove: 'తొలగించండి',
      welcomeTitle: 'నమస్కారం! నేను AgriBot',
      welcomeDesc: 'మీ AI వ్యవసాయ సహాయకుడిని. పంటలు, నేల, ఎరువులు, నీటిపారుదల, పురుగులు, వ్యాధులు మరియు మరిన్నింటి గురించి అడగండి!',
      tryAsking: 'ఇవి అడిగి చూడండి:',
      suggested: [
        '🌾 వరి సాగుకు ఏ నేల ఉత్తమమైనది?',
        '💧 టమోటా పంటకు ఎన్ని రోజులకు ఒకసారి నీరు పెట్టాలి?',
        '🐛 పత్తి పంటలో పురుగులను ఎలా నియంత్రించాలి?',
        '🌱 చెరకు పంటకు ఉత్తమ ఎరువులు ఏవి?',
      ],
      inputPlaceholder: 'మీ వ్యవసాయ ప్రశ్నను ఇక్కడ టైప్ చేయండి...',
      disclaimer: 'AgriBot సాధారణ వ్యవసాయ సమాచారాన్ని మాత్రమే అందిస్తుంది. నిర్ణయాలకు ముందు స్థానిక వ్యవసాయ అధికారులను సంప్రదించండి.',
    },

    cropRec: {
      title: '🌱 పంట సిఫార్సు',
      subtitle: 'మీ నేల మరియు వాతావరణ వివరాలను నమోదు చేసి సరైన పంటల సిఫార్సులు పొందండి.',
      quickPresets: '⚡ త్వరిత ఎంపికలు',
      paramsTitle: '🔬 నేల & వాతావరణ వివరాలు',
      submit: 'సిఫార్సులు పొందండి',
      analyzing: 'విశ్లేషిస్తోంది...',
      readyTitle: 'సిఫార్సులకు సిద్ధం',
      readyDesc: 'ఎడమ వైపున ఉన్న నేల & వాతావరణ వివరాలను సర్దుబాటు చేసి "సిఫార్సులు పొందండి" నొక్కండి.',
      loadingText: 'మీ నేల పరిస్థితులను విశ్లేషిస్తోంది...',
      errorText: 'సిఫార్సులు పొందడంలో విఫలమైంది. దయచేసి కనెక్షన్‌ను తనిఖీ చేయండి.',
      topRec: 'ఉత్తమ సిఫార్సు',
      suitability: 'అనుకూలత',
      tipsTitle: '💡 సాగు సూచనలు',
      matchSuffix: 'సరిపోలిక',
    },

    disease: {
      title: '🔬 పంట వ్యాధి గుర్తింపు',
      subtitle: 'పంట వ్యాధులను గుర్తించి నివారణ సూచనలు పొందడానికి ఆకు ఫోటోను అప్‌లోడ్ చేయండి.',
      dropHere: 'ఆకు ఫోటోను ఇక్కడ వదలండి',
      orClick: 'లేదా ఎంచుకోవడానికి క్లిక్ చేయండి',
      formats: 'JPG, PNG, JPEG ఫైళ్లు మాత్రమే',
      detectBtn: 'వ్యాధిని గుర్తించండి',
      analyzing: 'విశ్లేషిస్తోంది...',
      tipsTitle: '📸 మంచి ఫలితాల కోసం ఫోటో సూచనలు',
      tips: [
        'వ్యాధి సోకిన ఆకు యొక్క స్పష్టమైన ఫోటో తీయండి',
        'మంచి వెలుతురు ఉండేలా చూసుకోండి — నీడలు లేకుండా',
        'వ్యాధి లక్షణాలు కనిపించే పూర్తి ఆకును ఫోటో తీయండి',
        'మసకగా లేదా చీకటిగా ఉన్న ఫోటోలను నివారించండి',
        'ఒకటి కంటే ఎక్కువ ఫోటోలు ఉంటే స్పష్టమైనదాన్ని ఎంచుకోండి',
      ],
      resultsTitle: 'విశ్లేషణ ఫలితాలు',
      resultsDesc: 'ఆకు ఫోటోను అప్‌లోడ్ చేసి "వ్యాధిని గుర్తించండి" నొక్కండి.',
      loadingTitle: 'ఆకు ఫోటోను విశ్లేషిస్తోంది...',
      loadingSub: 'దీనికి కొన్ని సెకన్లు పట్టవచ్చు',
      cropLabel: 'పంట:',
      confidence: 'నమ్మకం',
      severitySuffix: 'తీవ్రత',
      causeLabel: 'కారణం:',
      symptoms: '🔍 లక్షణాలు',
      treatment: '💊 చికిత్స & నిర్వహణ',
      prevention: '🛡️ నివారణ',
      invalidFile: 'దయచేసి ఫోటో ఫైల్‌ను మాత్రమే అప్‌లోడ్ చేయండి (JPG, PNG, JPEG)',
      failed: 'విశ్లేషణ విఫలమైంది. దయచేసి మరింత స్పష్టమైన ఫోటోతో ప్రయత్నించండి.',
    },

    weather: {
      title: '🌦️ వాతావరణ సూచన',
      subtitle: 'వ్యవసాయ సలహాలు & 7 రోజుల వాతావరణ సమాచారం',
      searchPlaceholder: 'నగరాన్ని వెతకండి...',
      searchBtn: 'వెతకండి',
      loading: 'వాతావరణ సమాచారం లోడ్ అవుతోంది...',
      error: 'వాతావరణ సమాచారం లోడ్ కాలేదు. మళ్ళీ ప్రయత్నించండి.',
      retry: 'మళ్ళీ ప్రయత్నించండి',
      india: 'భారతదేశం',
      feelsLike: 'అనిపించే ఉష్ణోగ్రత',
      humidity: 'తేమ',
      wind: 'గాలి',
      rainChance: 'వర్షం అవకాశం',
      visibility: 'దృశ్యమానత',
      sunrise: 'సూర్యోదయం',
      sunset: 'సూర్యాస్తమయం',
      dewPoint: 'మంచు బిందువు',
      uv: 'UV',
      updated: 'తాజా సమాచారం',
      advisoriesTitle: 'వ్యవసాయ సలహాలు',
      forecastTitle: '📅 రాబోయే రోజుల వాతావరణం',
      today: 'ఈరోజు',
      pressure: 'వాయు పీడనం',
      windSpeed: 'గాలి వేగం',
    },

    market: {
      title: '💰 మార్కెట్ ధరలు',
      subtitleLoading: 'లోడ్ అవుతోంది...',
      updated: 'తాజా సమాచారం',
      entries: 'ధరల వివరాలు',
      refresh: 'రిఫ్రెష్',
      avgPrice: 'సగటు ధర',
      perQuintal: 'క్వింటాల్‌కు',
      rising: 'పెరుగుతున్నవి',
      falling: 'తగ్గుతున్నవి',
      total: 'మొత్తం',
      commodities: 'పంటలు',
      searchPlaceholder: 'పంట లేదా మార్కెట్‌ను వెతకండి...',
      sortCrop: 'క్రమం: పంట పేరు',
      sortPrice: 'క్రమం: ధర (ఎక్కువ నుండి తక్కువ)',
      sortChange: 'క్రమం: మార్పు %',
      loading: 'మార్కెట్ ధరలు లోడ్ అవుతున్నాయి...',
      headers: ['పంట', 'మార్కెట్', 'ధర (₹)', 'MSP (₹)', 'మార్పు', 'నాణ్యత', 'రాబడి'],
    },

    cropInfo: {
      title: '📚 పంటల సమాచారం',
      subtitle: 'నేల, ఎరువులు, పురుగులు మరియు ఇతర వివరాలతో కూడిన పంట గైడ్‌లను చూడండి.',
      searchPlaceholder: 'పంటలను వెతకండి...',
      loadingList: 'పంటలు లోడ్ అవుతున్నాయి...',
      noCrops: 'పంటలు కనుగొనబడలేదు',
      loadingDetail: 'పంట వివరాలు లోడ్ అవుతున్నాయి...',
      selectTitle: 'పంటను ఎంచుకోండి',
      selectDesc: 'పూర్తి వివరాలు చూడటానికి జాబితాలోని ఏదైనా పంటపై క్లిక్ చేయండి.',
    },

    profile: {
      title: '👤 నా ప్రొఫైల్',
      subtitle: 'మీ వ్యవసాయ వివరాలతో AgriBot ను వ్యక్తిగతీకరించండి.',
      farmerFallback: 'AgriBot రైతు',
      farmlandSuffix: 'వ్యవసాయ భూమి',
      personalInfo: 'వ్యక్తిగత వివరాలు',
      fullName: 'పూర్తి పేరు',
      namePlaceholder: 'మీ పేరు',
      phone: 'ఫోన్ నంబర్',
      location: 'ప్రాంతం',
      state: 'రాష్ట్రం',
      district: 'జిల్లా',
      districtPlaceholder: 'మీ జిల్లా',
      farmInfo: 'పొలం వివరాలు',
      landSize: 'భూమి విస్తీర్ణం',
      primaryCrops: 'ప్రధానంగా పండించే పంటలు (అన్నింటినీ ఎంచుకోవచ్చు)',
      appSettings: 'యాప్ సెట్టింగ్స్',
      language: 'భాష',
      languageDesc: 'మీకు నచ్చిన భాషను ఎంచుకోండి',
      notifications: 'నోటిఫికేషన్లు',
      notificationsDesc: 'వాతావరణ మరియు మార్కెట్ హెచ్చరికలు',
      saveBtn: 'ప్రొఫైల్ సేవ్ చేయండి',
      savedBtn: 'ప్రొఫైల్ సేవ్ అయింది!',
      langSwitchedNotice: 'మొత్తం యాప్ భాష తెలుగులోకి మార్చబడింది!',
    },
  },
} as const;

export type TranslationSet = (typeof translations)['en'] | (typeof translations)['te'];

interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: TranslationSet;
}

const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

function getInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'te' || saved === 'en') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(getInitialLanguage);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage errors
    }
  };

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t: translations[language] }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error('useLanguage must be used within a LanguageProvider');
  }
  return ctx;
}
