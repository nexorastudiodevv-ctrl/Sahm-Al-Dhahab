// استيراد مكتبات Firebase بشكل صحيح
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getDatabase, ref, set, onValue, remove, query, orderByKey, limitToLast } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-database.js";

// مراقب الأخطاء العالمي
window.addEventListener('error', (event) => {
    console.error(`🔴 خطأ برمجي: ${event.message} \nفي الملف: ${event.filename} \nالسطر: ${event.lineno}`);
});

// مراقب أخطاء الوعود
window.addEventListener('unhandledrejection', (event) => {
    console.error('🔴 خطأ في الوعود (Promise):', event.reason);
    if (typeof showToast === 'function') showToast("حدث خطأ غير متوقع: " + event.reason.message);
});

// إعدادات Firebase الحقيقية
const firebaseConfig = {
    apiKey: "AIzaSyBLHuPTH3RhwDTdxTDcgFRYPfvXZM3gco8",
    authDomain: "goldhub-1fdb1.firebaseapp.com",
    projectId: "goldhub-1fdb1",
    storageBucket: "goldhub-1fdb1.firebasestorage.app",
    messagingSenderId: "646245822812",
    appId: "1:646245822812:web:bc5baf69c7ffaa6c391199",
    measurementId: "G-SRGBQY4JM3",
    databaseURL: "https://goldhub-1fdb1-default-rtdb.firebaseio.com/"
};

// تهيئة Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

// ابدأ تحميل التحليلات بعد إتاحة إطارين للرسم الأولي.
window.requestAnimationFrame(() => {
    window.requestAnimationFrame(async () => {
        try {
            const { getAnalytics } = await import(
                "https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js"
            );
            getAnalytics(app);
        } catch (error) {
            console.warn("⚠️ Firebase Analytics initialization failed:", error);
        }
    });
});

const pricesRef = ref(db, 'market_prices');
const historyRef = ref(db, 'price_history');
const articlesRef = ref(db, 'articles');
const recentArticlesQuery = query(articlesRef, orderByKey(), limitToLast(3));
let allArticlesData = {};
let fullArticlesListenerAttached = false;
let recentArticlesListenerAttached = false;

// إعدادات API Ninjas (أدخل مفتاحك هنا لاحقاً)
const NINJA_API_KEY = 'inmE8YUxP8omD7Ln9aA4xv1JaL3EVB47MJ3yQKyi';

// إعدادات الروابط الخارجية (APIs) لسهولة التحديث والصيانة
const EXTERNAL_APIS = {
    CURRENCY: 'https://us-central1-goldhub-1fdb1.cloudfunctions.net/getCurrencyRates',
    CURRENCY_FALLBACK: 'https://open.er-api.com/v6/latest/USD',
    PROXY_BASE: 'https://api.allorigins.win/raw?url=',
    NINJA_COMMODITY: 'https://api.api-ninjas.com/v1/commodityprice?name=',
    IRON: null // تم تعطيل الرابط القديم (404). يرجى إدخال رابط JSON جديد هنا لاحقاً.
};

// ربط رموز العملات برموز الدول للحصول على الأعلام
const currencyToCountryCode = {
    "USD": "US", "EUR": "EU", "EGP": "EG", "SAR": "SA", "GBP": "GB",
    "XAU": "gold", "XAG": "silver", "XPT": "platinum",
    "JPY": "JP", "AED": "AE", "KWD": "KW", "QAR": "QA", "BHD": "BH",
    "OMR": "OM", "JOD": "JO", "TRY": "TR", "CAD": "CA", "AUD": "AU",
    "CHF": "CH", "CNY": "CN", "INR": "IN", "RUB": "RU", "BRL": "BR",
    "MXN": "MX", "ZAR": "ZA", "KRW": "KR", "SGD": "SG", "HKD": "HK",
    "NZD": "NZ", "SEK": "SE", "NOK": "NO", "DKK": "DK", "PLN": "PL",
    "THB": "TH", "IDR": "ID", "MYR": "MY", "PHP": "PH", "VND": "VN",
    "PKR": "PK", "BDT": "BD", "NGN": "NG", "UAH": "UA", "ILS": "IL",
    "CZK": "CZ", "HUF": "HU", "RON": "RO",
    "XAF": "CM", "XOF": "SN", "XPF": "PF", "XCD": "LC", "ANG": "CW"
};

// نظام الترجمة
const translations = {
    ar: {
        gold_oz: "سعر أونصة الذهب بالدولار", gold_g: "سعر جرام الذهب بالدولار", silver_oz: "أوقية فضة", platinum_oz: "أوقية بلاتين", iron_ezz: "حديد عز (طن)", iron_egyptians: "حديد المصريين (طن)", iron_garhy: "حديد الجارحي (طن)",
        home: "الرئيسية", gold_markets: "أسواق الذهب", currency_markets: "أسعار العملات",
about: "من نحن", contact: "اتصل بنا",
        privacy: "سياسة الخصوصية", live_market: "سوق المال المباشر", sub_heading: "تحديثات فورية لأسعار الذهب العالمية والمعادن",
        up: "صعود", down: "هبوط", stable: "ثابت", live_update: "تحديث مباشر", share: "مشاركة السعر",
        converter: "محول العملات السريع", result: "النتيجة التقريبية", search: "ابحث عن عملة أو عيار...", search_currency: "ابحث عن عملة..."
    },
    en: {
        gold_oz: "Gold Price per Ounce (USD)", gold_g: "Gold Price per Gram (USD)", silver_oz: "Silver Ounce", platinum_oz: "Platinum Ounce", iron_ezz: "Ezz Steel (Ton)", iron_egyptians: "Egyptian Steel (Ton)", iron_garhy: "El Garhy Steel (Ton)",
        home: "Home", gold_markets: "Gold Markets", currency_markets: "Currencies",
        about: "About Us", contact: "Contact Us",
        privacy: "Privacy Policy", live_market: "Live Market Hub", sub_heading: "Real-time updates for global gold and metal prices",
        up: "Up", down: "Down", stable: "Stable", live_update: "Live Update", share: "Share Price",
        converter: "Currency Converter", result: "Approximate Result", search: "Search currency or carat...", search_currency: "Search currencies..."
    }
};

const currentUrl = new URL(window.location.href);
if (currentUrl.searchParams.has('lang')) {
    const requestedLang = currentUrl.searchParams.get('lang');
    if (requestedLang === 'ar' || requestedLang === 'en') {
        localStorage.setItem('site_lang', requestedLang);
    }

    currentUrl.searchParams.delete('lang');
    window.history.replaceState(
        window.history.state,
        '',
        `${currentUrl.pathname}${currentUrl.search}${currentUrl.hash}`
    );
}

let currentLang = localStorage.getItem('site_lang') || 'ar';

// كاش لعناصر DOM
const domElements = {
    mainGoldPrice: document.getElementById('mainGoldPrice'),
    price24k: document.getElementById('price-24k'),
    price21k: document.getElementById('price-21k'),
    price18k: document.getElementById('price-18k'),
    price14k: document.getElementById('price-14k'),
    price12k: document.getElementById('price-12k'),
    making24kDisplay: document.getElementById('making-24k-display'),
    making21kDisplay: document.getElementById('making-21k-display'),
    making18kDisplay: document.getElementById('making-18k-display'),
    copperPrice: document.getElementById('copperPrice'),
    copperTrend: document.getElementById('copperTrend'),
    manualRefreshBtn: document.getElementById('manualRefreshBtn'),
    making14kDisplay: document.getElementById('making-14k-display'),
    making12kDisplay: document.getElementById('making-12k-display'),
    trend24k: document.getElementById('trend-24k'),
    trend21k: document.getElementById('trend-21k'),
    trend18k: document.getElementById('trend-18k'),
    trend14k: document.getElementById('trend-14k'),
    trend12k: document.getElementById('trend-12k'),
    silverPrice: document.getElementById('silverPrice'),
    platinumPrice: document.getElementById('platinumPrice'),
    silverTrend: document.getElementById('silverTrend'),
    platinumTrend: document.getElementById('platinumTrend'),
    ironEzzPrice: document.getElementById('ironEzzPrice'),
    ironEzzTrend: document.getElementById('ironEzzTrend'),
    ironEgyptiansPrice: document.getElementById('ironEgyptiansPrice'),
    ironEgyptiansTrend: document.getElementById('ironEgyptiansTrend'),
    ironGarhyPrice: document.getElementById('ironGarhyPrice'),
    ironGarhyTrend: document.getElementById('ironGarhyTrend'),
    currencyList: document.getElementById('currencyList'),
    currencySearchInput: document.getElementById('currencySearchInput'),
    historicalSection: document.getElementById('historicalSection'),
    historicalTableBody: document.getElementById('historicalTableBody'),
    marketTabs: document.getElementById('marketTabs'),
    nearbySection: document.getElementById('nearbySection'),
    nearbyExchangesList: document.getElementById('nearbyExchangesList'),
    conversionResult: document.getElementById('conversionResult'),
    amountInput: document.getElementById('amountInput'),
    sourceCurrency: document.getElementById('sourceCurrency'),
    searchNewAreaBtn: document.getElementById('searchNewAreaBtn'),
    searchNewAreaText: document.getElementById('searchNewAreaText'),
    displayCurrency: document.getElementById('displayCurrency'),
    targetCurrency: document.getElementById('targetCurrency'),
    apiLogs: document.getElementById('apiLogs'),
    articleModal: document.getElementById('articleModal'),
    articleModalTitle: document.getElementById('articleModalTitle'),
    articleModalImage: document.getElementById('articleModalImage'),
    articleModalDate: document.getElementById('articleModalDate'),
    articleModalContent: document.getElementById('articleModalContent'),
    articleModalPromotion: document.getElementById('articleModalPromotion'),
    scrollToTopBottomBtn: document.getElementById('scrollToTopBottomBtn'),
    scrollIcon: document.getElementById('scrollIcon'),
    searchInput: document.getElementById('searchInput'),
    notificationsBell: document.getElementById('notificationsBell'),
    notificationsDropdown: document.getElementById('notificationsDropdown'),
    notificationsList: document.getElementById('notificationsList'),
    bellDot: document.getElementById('bellDot'),
    lastUpdateTime: document.getElementById('lastUpdateTime'),
    unitToggleBtn: document.getElementById('unitToggleBtn'),
    goldPriceLabel: document.getElementById('goldPriceLabel'),
    alertThreshold: document.getElementById('alertThreshold'),
    setAlertBtn: document.getElementById('setAlertBtn'),
    soundSelect: document.getElementById('soundSelect'),
    alertDirection: document.getElementById('alertDirection'), // إضافة عنصر اتجاه التنبيه
    mobileMoreBtn: document.getElementById('mobileMoreBtn'),
    mobileMoreModal: document.getElementById('mobileMoreModal'),
    closeMobileMoreModalBtn: document.getElementById('closeMobileMoreModalBtn'),
    mobileMoreNearbyLink: document.getElementById('mobileMoreNearbyLink'),
    mobileMoreArticlesLink: document.getElementById('mobileMoreArticlesLink'),
    mobileMoreFaqLink: document.getElementById('mobileMoreFaqLink'),
    mobileMoreAboutLink: document.getElementById('mobileMoreAboutLink'),
    mobileMoreContactLink: document.getElementById('mobileMoreContactLink')
};

// تحسين الأداء: إنشاء كائنات تنسيق الأرقام مرة واحدة وإعادة استخدامها
const formatters = {
    usd: new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 }),
    egp: new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
    metal: new Intl.NumberFormat('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 4 }),
    crypto: new Intl.NumberFormat('en-US', { minimumFractionDigits: 6 })
};

// وظيفة تحريك الأرقام (Number Ticker) لإعطاء إحساس بالحيوية
function animateNumber(element, start, end, formatter) {
    if (!element) return;
    const duration = 1000;
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOutQuad = t => t * (2 - t);
        const current = start + (end - start) * easeOutQuad(progress);
        element.textContent = formatter.format(current);
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// نظام التبويبات (Tabs) لتنظيم الواجهة
let activeMarketTab = 'gold';

window.switchMarketTab = (tabId) => {
    activeMarketTab = tabId;

    // 1. إضافة Haptic Feedback (اهتزاز لمسي خفيف جداً) للهواتف
    if ("vibrate" in navigator) {
        navigator.vibrate(15); // اهتزاز قصير جداً (15 ملي ثانية) لمحاكاة نقرة حقيقية
    }

    // 2. تشغيل صوت نقرة بسيطة (UI Click Sound)
    try {
        // تم تقليل جلب الملفات الصوتية لتحسين الأداء
    } catch (e) { }

    // تحديث شكل أزرار التبويبات
    document.querySelectorAll('.market-tab-btn').forEach(btn => {
        const isActive = btn.dataset.marketTab === tabId;
        btn.classList.toggle('bg-cyan-500/10', isActive);
        btn.classList.toggle('text-cyan-400', isActive);
        btn.classList.toggle('border', isActive);
        btn.classList.toggle('border-cyan-500/20', isActive);
        btn.classList.toggle('text-slate-500', !isActive);
        btn.setAttribute('aria-selected', isActive);
    });

    // جلب العناصر الأساسية
    const goldSection = document.getElementById('goldSection');
    const currencySection = document.getElementById('currencySection');
    const goldMainCard = document.getElementById('goldMainCard');
    const goldCaratsGrid = document.getElementById('goldCaratsGrid');
    const metalsGrid = document.getElementById('metalsGrid');
    const converter = document.getElementById('currencyConverterContainer');
    const historicalSection = document.getElementById('historicalSection');

    const isDesktop = window.innerWidth >= 1024;

    if (!isDesktop) {
        // منطق الهواتف: إخفاء الأقسام غير المطلوبة تماماً
        goldSection.classList.toggle('hidden', tabId !== 'gold' && tabId !== 'metals' && tabId !== 'history');
        currencySection.classList.toggle('hidden', tabId !== 'currencies' && tabId !== 'favorites');
        historicalSection?.classList.toggle('hidden', tabId !== 'history');

        if (tabId === 'gold') {
            goldMainCard.classList.remove('hidden');
            goldCaratsGrid.classList.remove('hidden');
            metalsGrid.classList.add('hidden');
        } else if (tabId === 'metals') {
            goldMainCard.classList.add('hidden');
            goldCaratsGrid.classList.add('hidden');
            metalsGrid.classList.remove('hidden');
        } else if (tabId === 'history') {
            goldMainCard.classList.add('hidden');
            goldCaratsGrid.classList.add('hidden');
            renderHistoricalTable();
        }

        if (converter) converter.classList.toggle('hidden', tabId === 'favorites');
    } else {
        // منطق الكمبيوتر: توسيع القسم النشط وتوزيع المساحات
        goldSection.classList.remove('hidden', 'lg:col-span-2', 'lg:col-span-3');
        currencySection.classList.remove('hidden', 'lg:col-span-1', 'lg:col-span-3');
        historicalSection?.classList.add('hidden');

        if (tabId === 'gold' || tabId === 'metals' || tabId === 'history') {
            goldSection.classList.add('lg:col-span-3');
            currencySection.classList.add('hidden');
            goldMainCard.classList.toggle('hidden', tabId !== 'gold');
            goldCaratsGrid.classList.toggle('hidden', tabId !== 'gold');
            metalsGrid.classList.toggle('hidden', tabId !== 'metals');
            if (tabId === 'history') {
                historicalSection?.classList.remove('hidden');
                renderHistoricalTable();
            }
        } else {
            currencySection.classList.add('lg:col-span-3');
            goldSection.classList.add('hidden');
            if (converter) converter.classList.toggle('hidden', tabId === 'favorites');
        }
    }

    // تفعيل تأثير الانتقال للعناصر المرئية
    const activeContainers = [goldSection, currencySection, goldMainCard, goldCaratsGrid, metalsGrid, converter, historicalSection];
    const visibleContainers = activeContainers.filter(el => el && !el.classList.contains('hidden'));
    visibleContainers.forEach(el => el.classList.remove('tab-switch-anim'));
    // انتظر إطاراً مرسوماً قبل إعادة الحركة، من دون فرض إعادة تخطيط متزامنة.
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            visibleContainers.forEach(el => {
                if (el.isConnected && !el.classList.contains('hidden')) {
                    el.classList.add('tab-switch-anim');
                }
            });
        });
    });

    // إعادة رسم القوائم بناءً على الفلتر الجديد
    renderCurrencies();
};

// دالة Debounce لتحسين أداء البحث والمدخلات
function debounce(func, timeout = 300) {
    let timer;
    return (...args) => {
        clearTimeout(timer);
        timer = setTimeout(() => {
            func.apply(this, args);
        }, timeout);
    };
}

// دالة لإظهار إشعار حقيقي في المتصفح باستخدام شعار سهم الذهب
function triggerBrandNotification(title, body, type = 'article') {
    const iconPath = './icon.webp';
    if ('Notification' in window && Notification.permission === 'granted') {
        new Notification(title, {
            body,
            icon: iconPath,
            badge: iconPath,
            tag: `${type}-${Date.now()}`
        });
    }
}

// وظيفة لإضافة إشعار جديد إلى القائمة
window.addInternalNotification = (title, id, type = 'article', body = '') => {
    const list = domElements.notificationsList;
    const dot = domElements.bellDot;
    if (!list || !dot) return;

    // إظهار النقطة الحمراء
    dot.classList.remove('hidden');

    // إزالة رسالة "لا توجد إشعارات"
    const emptyMsg = list.querySelector('p.italic');
    if (emptyMsg) emptyMsg.remove();

    // منع التكرار
    const uniqueId = `noti-${id}`;
    if (document.getElementById(uniqueId)) return;

    const entry = document.createElement('div');
    entry.id = uniqueId;
    entry.className = "p-3 bg-slate-900/60 border border-slate-800/50 rounded-xl hover:border-cyan-500/30 transition cursor-pointer flex gap-3 items-center text-right";
    entry.onclick = () => {
        if (type === 'article') window.openArticleModal(id);
        if (domElements.notificationsDropdown) domElements.notificationsDropdown.classList.add('hidden');
    };

    const icon = type === 'article' ? 'fa-newspaper' : 'fa-chart-line';
    const subtitle = type === 'article' ? (body || 'مقال جديد متاح الآن') : (body || 'تحديث جديد في الأسعار');
    entry.innerHTML = `
        <div class="w-8 h-8 rounded-lg bg-cyan-500/10 flex items-center justify-center text-cyan-400 shrink-0">
            <i class="fa-solid ${icon} text-xs"></i>
        </div>
        <div class="overflow-hidden">
            <p class="text-[11px] font-bold text-slate-200 truncate">${title}</p>
            <p class="text-[9px] text-slate-500 mt-0.5">${subtitle}</p>
        </div>
    `;
    list.prepend(entry);

    triggerBrandNotification(type === 'article' ? 'سهم الذهب | مقال جديد' : 'سهم الذهب | تحديث الأسعار', title, type);
};

// دالة مساعدة للحصول على رابط العلم بشكل آمن لتجنب أخطاء 404
function getSafeFlagUrl(code) {
    const country = currencyToCountryCode[code];
    if (['gold', 'silver', 'platinum'].includes(country)) {
        return 'icon.webp';
    }
    const finalCode = country || (code.startsWith('X') ? null : code.substring(0, 2));
    if (!finalCode) return 'icon.webp';
    return `https://flagcdn.com/w40/${finalCode.toLowerCase()}.png`;
}

// دالة مساعدة لتحويل رمز الدولة أو العملة إلى Emoji مناسب للأعلام (تصلح خطأ ReferenceError)
function getFlagEmoji(code) {
    const countryCode = currencyToCountryCode[code];
    if (!countryCode || ['gold', 'silver', 'platinum'].includes(countryCode)) {
        if (code === 'XAU') return '💰';
        if (code === 'XAG') return '🥈';
        if (code === 'XPT') return '💍';
        return '🏳️';
    }
    return countryCode
        .toUpperCase()
        .replace(/./g, char => String.fromCodePoint(char.charCodeAt(0) + 127397));
}

// ثابت الأونصة (أونصة تروي) بدقة عالية لاستخدامه في التحويلات (جرام ⇄ أونصة)
const OUNCE_TO_GRAM = 31.1034768;
let exchangeRates = JSON.parse(localStorage.getItem('last_rates')) || {
    "USD": 1, "EUR": 0.92, "EGP": 48.50, "SAR": 3.75, "AED": 3.67, "GBP": 0.79,
    "KWD": 0.31, "QAR": 3.64, "TRY": 32.50, "JPY": 156.0, "CAD": 1.36,
    "BHD": 0.37, "OMR": 0.38, "JOD": 0.71, "AUD": 1.50, "CHF": 0.91,
    "CNY": 7.24, "TRY": 32.50
};
let currencyListDisplayCurrency = localStorage.getItem('currency_list_display_currency') === 'USD' ? 'USD' : 'EGP';

const readStoredMarketPrice = (key) => {
    const price = Number(localStorage.getItem(key));
    return Number.isFinite(price) && price > 0 ? price : 0;
};
const readPriceFromStoredRate = (currencyCode) => {
    const rate = Number(exchangeRates[currencyCode]);
    return Number.isFinite(rate) && rate > 0 ? 1 / rate : 0;
};

let goldPrice = parseFloat(localStorage.getItem('last_gold_price')) || 2350.75;
let silverPrice = readStoredMarketPrice('last_silver_price') || readPriceFromStoredRate('XAG');
let platinumPrice = readStoredMarketPrice('last_platinum_price') || readPriceFromStoredRate('XPT');
let copperPrice = readStoredMarketPrice('last_copper_price');
let previousCopperPrice = copperPrice;
let ironEzzPrice = 0;
let ironEgyptiansPrice = 0;
let ironGarhyPrice = 0;

// أضف أسعار المعادن إلى المحول فقط عند وجود سعر محفوظ صالح.
exchangeRates["XAU"] = 1 / goldPrice;
if (silverPrice > 0) exchangeRates["XAG"] = 1 / silverPrice;
else delete exchangeRates["XAG"];
if (platinumPrice > 0) exchangeRates["XPT"] = 1 / platinumPrice;
else delete exchangeRates["XPT"];

// تقارن الطوابع الزمنية الصادرة عن المصدرين، لا وقت الطلب المحلي لكل جهاز.
let manualLastUpdate = 0;
let apiLastUpdate = 0;
let latestApiGoldPrice = null;
let caratPrices = { k24: goldPrice / OUNCE_TO_GRAM, k21: (goldPrice / OUNCE_TO_GRAM) * 0.875, k18: (goldPrice / OUNCE_TO_GRAM) * 0.75, k14: (goldPrice / OUNCE_TO_GRAM) * (14 / 24), k12: (goldPrice / OUNCE_TO_GRAM) * 0.5 };
let previousSilverPrice = silverPrice;
let previousPlatinumPrice = platinumPrice;
let previousIronEzzPrice = ironEzzPrice;
let previousIronEgyptiansPrice = ironEgyptiansPrice;
let previousIronGarhyPrice = ironGarhyPrice;
let makingCharges = { k24: 0, k21: 0, k18: 0, k14: 0, k12: 0 };
let priceHistory = [goldPrice];
let timeLabels = [new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })];
let goldChart;

function loadScriptOnce(id, src) {
    const existing = document.getElementById(id);
    if (existing) return existing.dataset.loaded === 'true'
        ? Promise.resolve()
        : new Promise((resolve, reject) => {
            existing.addEventListener('load', resolve, { once: true });
            existing.addEventListener('error', reject, { once: true });
        });

    return new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.id = id;
        script.src = src;
        script.async = true;
        script.onload = () => { script.dataset.loaded = 'true'; resolve(); };
        script.onerror = reject;
        document.head.appendChild(script);
    });
}

async function loadChart() {
    if (goldChart) return;
    await loadScriptOnce('chartjs-script', 'https://cdn.jsdelivr.net/npm/chart.js@4.4.2/dist/chart.umd.min.js');
    initChart();
    if (priceHistory[priceHistory.length - 1] !== goldPrice) {
        updateChart(goldPrice);
    }
}

let previousGoldPrice = goldPrice;
let previousCaratPrices = { k24: 0, k21: 0, k18: 0, k14: 0, k12: 0 };
// وحدة العرض الافتراضية: 'oz' للأونصة أو 'g' للجرام
let displayUnit = localStorage.getItem('displayUnit') || 'oz';
function addApiLog(msg) {
    const container = domElements.apiLogs;
    if (!container) return;
    const time = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const entry = document.createElement('div');
    entry.className = "flex justify-between border-b border-slate-800/50 pb-1 animate-fade-in";
    entry.innerHTML = `<span>${msg}</span><span class="text-slate-600">${time}</span>`;
    const placeholder = container.querySelector('p.italic');
    if (placeholder) placeholder.remove();
    container.prepend(entry);
    if (container.children.length > 20) container.lastElementChild.remove();
}

// تطبيق الترجمة على العناصر التي تحمل data-i18n
window.applyTranslations = () => {
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[currentLang][key]) {
            if (el.tagName === 'INPUT') el.placeholder = translations[currentLang][key];
            else el.textContent = translations[currentLang][key];
        }
    });
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLang;
};

// تحديث خيارات محول العملات مع ميزة البحث
function renderConverterOptions() {
    const sourceEl = document.getElementById('sourceCurrency');
    const targetEl = document.getElementById('targetCurrency');

    if (!sourceEl && !targetEl) return;

    const searchTerm = "";
    const currentSource = sourceEl?.value || "USD";
    const currentTarget = targetEl?.value || "EGP";

    // دمج العملات والمعادن في قائمة واحدة مرتبة
    let availableCurrencies = [...new Set(["USD", "XAU", "XAG", "XPT", ...Object.keys(exchangeRates)])];
    availableCurrencies = availableCurrencies.sort();

    const favorites = JSON.parse(localStorage.getItem('favoriteCurrencies')) || [];

    const filteredFavorites = favorites.filter(code =>
        availableCurrencies.includes(code) && code.toLowerCase().includes(searchTerm)
    );
    const filteredNonFavorites = availableCurrencies.filter(code =>
        !favorites.includes(code) && code.toLowerCase().includes(searchTerm)
    );

    let optionsHtml = '';

    if (filteredFavorites.length > 0) {
        optionsHtml += `<optgroup label="⭐ المفضلة">`;
        optionsHtml += filteredFavorites.map(code =>
            `<option value="${code}">${getFlagEmoji(code)} ${code}</option>`
        ).join('');
        optionsHtml += `</optgroup>`;
    }

    if (filteredNonFavorites.length > 0) {
        if (filteredFavorites.length > 0) {
            optionsHtml += `<optgroup label="العملات الأخرى">`;
        }
        optionsHtml += filteredNonFavorites.map(code =>
            `<option value="${code}">${getFlagEmoji(code)} ${code}</option>`
        ).join('');
        if (filteredFavorites.length > 0) {
            optionsHtml += `</optgroup>`;
        }
    }

    if (sourceEl) {
        sourceEl.innerHTML = optionsHtml;
        sourceEl.value = availableCurrencies.includes(currentSource) ? currentSource : "USD";
    }
    if (targetEl) {
        targetEl.innerHTML = optionsHtml;
        targetEl.value = availableCurrencies.includes(currentTarget) ? currentTarget : "USD";
    }
}

// عرض قائمة العملات في الواجهة
function renderCurrencies() {
    if (!domElements.currencyList) return;
    const searchTerm = normalizeSearchText(domElements.currencySearchInput?.value || domElements.searchInput?.value || "");
    const locale = currentLang === 'ar' ? 'ar' : 'en';
    const currencyNames = new Intl.DisplayNames([locale], { type: 'currency' });
    const countryNames = new Intl.DisplayNames([locale], { type: 'region' });
    const quoteRate = Number(exchangeRates[currencyListDisplayCurrency]);
    const currencyQuoteLabel = document.getElementById('currencyQuoteLabel');
    const currencyQuoteToggle = document.getElementById('currencyQuoteToggle');
    const quoteName = currentLang === 'ar'
        ? (currencyListDisplayCurrency === 'EGP' ? 'الجنيه المصري' : 'الدولار')
        : (currencyListDisplayCurrency === 'EGP' ? 'Egyptian pounds' : 'US dollars');

    if (currencyQuoteLabel) {
        currencyQuoteLabel.textContent = currentLang === 'ar'
            ? `قيمة كل وحدة من العملة بـ ${quoteName}`
            : `Value of 1 currency unit in ${quoteName}`;
    }
    if (currencyQuoteToggle) {
        currencyQuoteToggle.textContent = currentLang === 'ar'
            ? (currencyListDisplayCurrency === 'EGP' ? 'عرض بالدولار' : 'عرض بالجنيه')
            : (currencyListDisplayCurrency === 'EGP' ? 'Show in USD' : 'Show in EGP');
        currencyQuoteToggle.setAttribute('aria-label', currentLang === 'ar'
            ? `عرض قيمة العملات بـ ${currencyListDisplayCurrency === 'EGP' ? 'الدولار' : 'الجنيه المصري'}`
            : `Show currency values in ${currencyListDisplayCurrency === 'EGP' ? 'US dollars' : 'Egyptian pounds'}`);
        currencyQuoteToggle.setAttribute('aria-pressed', String(currencyListDisplayCurrency === 'USD'));
    }

    const favorites = JSON.parse(localStorage.getItem('favoriteCurrencies')) || [];

    // تصفية العملات بناءً على التبويب النشط والبحث
    const filteredRates = Object.entries(exchangeRates).filter(([code]) => {
        const isMetal = ['XAU', 'XAG', 'XPT'].includes(code);
        const countryCode = currencyToCountryCode[code];
        const currencyName = /^[A-Z]{3}$/.test(code) ? currencyNames.of(code) : '';
        const countryName = /^[A-Z]{2}$/.test(countryCode) ? countryNames.of(countryCode) : '';
        const matchesSearch = !searchTerm ||
            normalizeSearchText(code).includes(searchTerm) ||
            matchesSearchName(currencyName, searchTerm) ||
            matchesSearchName(countryName, searchTerm);

        if (activeMarketTab === 'favorites') {
            return matchesSearch && favorites.includes(code) && !isMetal;
        }
        return matchesSearch && !isMetal;
    });

    const numberFormatter = new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    const smallRateFormatter = new Intl.NumberFormat(locale, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 6
    });

    domElements.currencyList.innerHTML = filteredRates.map(([code, rate]) => {
        const flagUrl = getSafeFlagUrl(code);
        const isFavorite = favorites.includes(code);
        const currencyRate = Number(rate);
        const displayedRate = Number.isFinite(quoteRate) && quoteRate > 0 && Number.isFinite(currencyRate) && currencyRate > 0
            ? quoteRate / currencyRate
            : null;
        const starIconClass = isFavorite ? 'fa-solid fa-star text-yellow-400' : 'fa-regular fa-star text-slate-500 group-hover:text-yellow-400';
        const favoriteButtonLabel = currentLang === 'ar'
            ? (isFavorite ? `إزالة ${code} من المفضلة` : `إضافة ${code} إلى المفضلة`)
            : (isFavorite ? `Remove ${code} from favorites` : `Add ${code} to favorites`);

        return `
            <div class="flex items-center justify-between p-3 bg-slate-900/40 border border-slate-800 rounded-xl hover:border-cyan-500/30 transition-all group">
                <div class="flex items-center gap-2.5">
<img src="${flagUrl}" class="w-8 h-6 rounded object-cover shadow-sm" alt="${code}" width="32" height="24" loading="lazy" onerror="this.src='https://cdn-icons-png.flaticon.com/512/272/272525.png'">
                    <div>
                        <div class="text-xs font-bold text-slate-100">${code}</div>
                        <div class="flex items-center gap-1.5 text-[9px] text-emerald-500/90 font-bold uppercase tracking-wider">
                            <span class="relative flex h-1.5 w-1.5">
                                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span class="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                            </span>
                            ${translations[currentLang].live_update}
                        </div>
                    </div>
                </div>
                <div class="flex items-center gap-2">
                    <button class="text-lg p-1 focus:outline-none" aria-label="${favoriteButtonLabel}" aria-pressed="${isFavorite}" onclick="toggleFavoriteCurrency('${code}')">
                        <i class="${starIconClass}" aria-hidden="true"></i>
                    </button>
                    <div class="text-sm font-mono font-bold text-cyan-400 group-hover:scale-105 transition-transform">${displayedRate === null ? '—' : (displayedRate < 0.01 ? smallRateFormatter : numberFormatter).format(displayedRate)}</div>
                </div>
            </div>
        `;
    }).join('');
}

function normalizeSearchText(value) {
    return value.toLowerCase()
        .normalize('NFD')
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/(^|\s)ال/g, '$1')
        .replace(/ى/g, 'ي')
        .replace(/ة/g, 'ه')
        .trim();
}

function matchesSearchName(name, searchTerm) {
    const normalizedName = normalizeSearchText(name || '');
    return normalizedName.split(/\s+/).some(term =>
        term === searchTerm || (searchTerm.length >= 4 && term.startsWith(searchTerm))
    ) || (searchTerm.includes(' ') && normalizedName.includes(searchTerm));
}

// دالة لتبديل حالة العملة كمفضلة
window.toggleFavoriteCurrency = (currencyCode) => {
    let favorites = JSON.parse(localStorage.getItem('favoriteCurrencies')) || [];
    if (favorites.includes(currencyCode)) favorites = favorites.filter(code => code !== currencyCode);
    else favorites.push(currencyCode);
    localStorage.setItem('favoriteCurrencies', JSON.stringify(favorites));
    showToast(favorites.includes(currencyCode) ? `${currencyCode} أضيفت للمفضلة` : `${currencyCode} أزيلت من المفضلة`);
    renderConverterOptions(); // تحديث قوائم المحول
    renderCurrencies(); // تحديث قائمة العملات الرئيسية (لتغيير أيقونة النجمة)
};

// طلب الإذن بالإشعارات والحصول على التوكن
async function initPushNotifications(registration) {
    if (!("Notification" in window)) return;

    // التحقق مما إذا كان المستخدم قد حظر الإشعارات مسبقاً لتجنب إرسال طلب مرفوض
    if (Notification.permission === 'denied') {
        console.warn('🔔 الإشعارات محظورة من قبل المستخدم. يمكن إعادة تفعيلها من إعدادات المتصفح.');
        return;
    }

    try {
        const permission = await Notification.requestPermission();
        if (permission === 'granted') {
            // استبدل المفتاح أدناه بمفتاح VAPID من: Firebase Console -> Project Settings -> Cloud Messaging -> Web Push certificates
            const vapidKey = 'REPLACE_WITH_YOUR_ACTUAL_KEY';

            if (vapidKey === 'REPLACE_WITH_YOUR_ACTUAL_KEY') {
                return; // إخفاء التنبيه في القنصل لحين وضع المفتاح الحقيقي
            }

            // حمّل Firebase Messaging فقط عند تفعيل الإشعارات.
            const { getMessaging, getToken } = await import(
                "https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging.js"
            );
            const messaging = getMessaging(app);
            const token = await getToken(messaging, {
                vapidKey: vapidKey,
                serviceWorkerRegistration: registration
            });

            if (token) {
                console.log('✅ FCM Token:', token);
                const tokenPath = `fcm_tokens/${token.replace(/\./g, '_')}`;
                set(ref(db, tokenPath), {
                    token: token,
                    lastUpdated: Date.now(),
                    active: true
                });
            }
        }
    } catch (error) {
        console.warn('⚠️ Push Notifications setup failed:', error.message);
    }
}

domElements.manualRefreshBtn?.addEventListener('click', async () => {
    if (!domElements.manualRefreshBtn) return;

    const btn = domElements.manualRefreshBtn;
    btn.disabled = true;
    btn.classList.add('animate-spin');
    btn.setAttribute('title', 'جارٍ تحديث الأسعار...');

    try {
        await fetchApiPrices();
        showToast('تم فحص أحدث مصدر للسعر');
        addApiLog('✅ تم التحديث اليدوي المباشر بنجاح.');
    } catch (error) {
        console.error('❌ فشل التحديث اليدوي:', error);
        showToast('فشل تحديث الأسعار، حاول مرة أخرى');
        addApiLog(`❌ فشل التحديث اليدوي: ${error?.message || 'خطأ غير معروف'}`);
    } finally {
        btn.disabled = false;
        btn.classList.remove('animate-spin');
        btn.setAttribute('title', 'تحديث الأسعار الآن');
    }
});

function applyApiGoldPrice(price) {
    previousGoldPrice = goldPrice;
    previousCaratPrices = { ...caratPrices };
    goldPrice = price;
    exchangeRates["XAU"] = 1 / goldPrice;
    updateCaratPrices(goldPrice);
    localStorage.setItem('last_gold_price', goldPrice);
    localStorage.setItem('last_rates', JSON.stringify(exchangeRates));
    renderConverterOptions();
}

function isApiPriceNewer(apiUpdatedAt, dashboardUpdatedAt) {
    return apiUpdatedAt > dashboardUpdatedAt;
}

async function fetchApiPrices() {
    addApiLog("📡 جاري جلب البيانات من API...");

    // Telemetry سريع لسبب الثبات (يظهر داخل apiLogs)
    const startedAt = Date.now();
    const before = {
        gold: goldPrice,
        silver: silverPrice,
        platinum: platinumPrice
    };

    try {
        const apiRequests = [];
        const apiKeys = [];
        let apiGoldPrice = null;
        let apiGoldUpdatedAt = 0;
        let hasNewApiGoldPrice = false;
        let hasGoldApiPrice = false;

        // إضافة timestamp لمنع الكاش من البروكسي
        const ts = Date.now();

        apiRequests.push((async () => {
            try {
                const response = await fetch(`${EXTERNAL_APIS.CURRENCY}?ts=${ts}`, { cache: 'no-store' });
                if (!response.ok) throw new Error(`خادم الأسعار أعاد الحالة ${response.status}`);
                return response;
            } catch (functionError) {
                addApiLog("⚠️ خادم مفاتيح الأسعار غير متاح؛ جارٍ استخدام مصدر العملات المجاني.");
                const response = await fetch(`${EXTERNAL_APIS.CURRENCY_FALLBACK}?ts=${ts}`, { cache: 'no-store' });
                if (!response.ok) {
                    throw new Error(`تعذّر جلب العملات من المصدر الاحتياطي (${response.status}): ${functionError.message}`);
                }
                return response;
            }
        })().catch(err => {
            console.error("❌ فشل جلب العملات:", err);
            addApiLog(`❌ فشل جلب العملات: ${err.message || 'خطأ غير معروف'}`);
            return { status: 'rejected', reason: err };
        }));
        apiKeys.push('CURRENCY');


        // جلب أسعار المعادن من API Ninjas إذا توفر المفتاح
        if (NINJA_API_KEY) {
            const headers = { 'X-Api-Key': NINJA_API_KEY };
            // الأسماء بالصيغة الصحيحة لـ API Ninjas (lowercase)
            const metals = [
                { name: 'gold', key: 'GOLD' },
                { name: 'silver', key: 'SILVER' },
                { name: 'platinum', key: 'PLATINUM' },
                { name: 'copper', key: 'COPPER' }
            ];

            await Promise.all(metals.map(async (metal) => {
                try {
                    const res = await fetch(EXTERNAL_APIS.NINJA_COMMODITY + metal.name, {
                        headers,
                        cache: 'no-store'
                    });
                    if (!res.ok) {
                        addApiLog(`⚠️ استجابة ${metal.key} غير صحيحة (${res.status}).`);
                        return;
                    }
                    const data = await res.json();
                    // API Ninjas تعيد {name, price, updated} أو [{name, price, updated}]
                    const record = Array.isArray(data) ? data[0] : data;
                    const price = Number(record?.price);
                    if (Number.isFinite(price) && price > 0) {
                        if (metal.key === 'GOLD') {
                            const updatedAt = Number(record.updated) * 1000;
                            if (Number.isFinite(updatedAt) && updatedAt > 0) {
                                apiGoldPrice = price;
                                apiGoldUpdatedAt = updatedAt;
                            } else {
                                addApiLog("⚠️ تعذر تحديد وقت تحديث سعر الذهب من API Ninjas.");
                            }
                        } else if (metal.key === 'SILVER') {
                            previousSilverPrice = silverPrice > 0 ? silverPrice : price;
                            silverPrice = price;
                            exchangeRates["XAG"] = 1 / silverPrice;
                            localStorage.setItem('last_silver_price', silverPrice);
                        } else if (metal.key === 'PLATINUM') {
                            previousPlatinumPrice = platinumPrice > 0 ? platinumPrice : price;
                            platinumPrice = price;
                            exchangeRates["XPT"] = 1 / platinumPrice;
                            localStorage.setItem('last_platinum_price', platinumPrice);
                        } else if (metal.key === 'COPPER') {
                            previousCopperPrice = copperPrice > 0 ? copperPrice : price;
                            copperPrice = price;
                            localStorage.setItem('last_copper_price', copperPrice);
                        }
                        addApiLog(`✅ تم تحديث ${metal.key} من API Ninjas.`);
                    } else {
                        addApiLog(`⚠️ بيانات ${metal.key} غير متوفرة في الرد.`);
                    }
                } catch (e) {
                    addApiLog(`❌ فشل جلب ${metal.key} من API Ninjas.`);
                }
            }));
        }

        if (EXTERNAL_APIS.IRON) {
            apiRequests.push(fetch(EXTERNAL_APIS.IRON).catch(err => {
                console.error("❌ فشل جلب سعر الحديد:", err);
                addApiLog(`❌ فشل جلب الحديد: ${err.message || 'خطأ غير معروف'}`);
                return { status: 'rejected', reason: err };
            }));
            apiKeys.push('IRON');
        }

        const results = await Promise.allSettled(apiRequests);

        const processedResults = {};
        results.forEach((result, index) => {
            processedResults[apiKeys[index]] = result;
        });

        const currRes = processedResults.CURRENCY;
        if (currRes && currRes.status === 'fulfilled' && currRes.value.ok) {
            const currData = await currRes.value.json();
            if (currData?.rates) {
                if (currData.warning) {
                    addApiLog(`⚠️ تعذّر استخدام FastForex: ${currData.warning}. تم استخدام المصدر المجاني الاحتياطي.`);
                } else if (currData.source === 'fastforex') {
                    addApiLog('✅ تم تحديث أسعار العملات من FastForex.');
                }
                // تحديث كائن الأسعار بجميع العملات التي يوفرها الـ API
                exchangeRates = { ...exchangeRates, ...currData.rates };

                if (
                    Number.isFinite(Number(currData.goldOzUsd)) &&
                    Number(currData.goldOzUsd) > 0 &&
                    Number.isFinite(Number(currData.goldUpdatedAt)) &&
                    Number(currData.goldUpdatedAt) > 0
                ) {
                    apiGoldPrice = Number(currData.goldOzUsd);
                    apiGoldUpdatedAt = Number(currData.goldUpdatedAt);
                    hasGoldApiPrice = true;
                    addApiLog('✅ تم تحديث سعر الذهب من GoldAPI.io.');
                } else if (currData.goldWarning) {
                    addApiLog(`⚠️ تعذّر استخدام GoldAPI.io: ${currData.goldWarning}. يستمر الموقع بالمصدر الاحتياطي.`);
                }

                // التأكد من وجود الدولار كقاعدة
                exchangeRates["USD"] = 1;

                const platinumRate = Number(currData.rates.XPT);
                if (Number.isFinite(platinumRate) && platinumRate > 0) {
                    const price = 1 / platinumRate;
                    previousPlatinumPrice = platinumPrice > 0 ? platinumPrice : price;
                    platinumPrice = price;
                    localStorage.setItem('last_platinum_price', platinumPrice);
                }
                // استخدم سعر العملات احتياطياً فقط إذا كان تحديثه أحدث من API Ninjas.
                const currencyUpdatedAt = Number(currData.time_last_update_unix) * 1000;
                const fallbackGoldPrice = Number(currData.rates.XAU) > 0
                    ? 1 / Number(currData.rates.XAU)
                    : 0;
                if (
                    !hasGoldApiPrice &&
                    fallbackGoldPrice > 0 &&
                    Number.isFinite(currencyUpdatedAt) &&
                    currencyUpdatedAt > apiGoldUpdatedAt
                ) {
                    apiGoldPrice = fallbackGoldPrice;
                    apiGoldUpdatedAt = currencyUpdatedAt;
                }

                const silverRate = Number(currData.rates.XAG);
                if (!processedResults.SILVER || processedResults.SILVER.status === 'rejected' || !processedResults.SILVER.value.ok) {
                    if (Number.isFinite(silverRate) && silverRate > 0) {
                        const price = 1 / silverRate;
                        previousSilverPrice = silverPrice > 0 ? silverPrice : price;
                        silverPrice = price;
                        exchangeRates["XAG"] = 1 / silverPrice;
                        localStorage.setItem('last_silver_price', silverPrice);
                        addApiLog("✅ تم تحديث سعر الفضة من OpenExchangeRates (كخيار احتياطي).");
                    } else {
                        addApiLog("⚠️ فشل جلب الفضة من OpenExchangeRates أيضاً.");
                    }
                }
            }
        } else if (currRes && currRes.status === 'rejected') {
            // Error already logged in the catch block of the fetch call
        } else {
            let message = "استجابة غير صالحة.";
            if (currRes?.status === 'fulfilled') {
                try {
                    const errorData = await currRes.value.json();
                    if (errorData?.error) message = errorData.error;
                } catch {
                    // Keep the generic message when the endpoint response is not JSON.
                }
            }
            addApiLog(`⚠️ فشل جلب العملات: ${message}`);
        }

        // معالجة بيانات الحديد من المصدر المجاني
        const ironRes = processedResults.IRON;
        if (ironRes && ironRes.status === 'fulfilled' && ironRes.value.ok) {
            const ironData = await ironRes.value.json();
            const record = ironData?.record || ironData;
            const ironEzz = Number(record?.ezz);
            const ironEgyptians = Number(record?.egyptians);
            const ironGarhy = Number(record?.garhy);
            if (Number.isFinite(ironEzz) && ironEzz > 0) {
                previousIronEzzPrice = ironEzzPrice > 0 ? ironEzzPrice : ironEzz;
                ironEzzPrice = ironEzz;
            }
            if (Number.isFinite(ironEgyptians) && ironEgyptians > 0) {
                previousIronEgyptiansPrice = ironEgyptiansPrice > 0 ? ironEgyptiansPrice : ironEgyptians;
                ironEgyptiansPrice = ironEgyptians;
            }
            if (Number.isFinite(ironGarhy) && ironGarhy > 0) {
                previousIronGarhyPrice = ironGarhyPrice > 0 ? ironGarhyPrice : ironGarhy;
                ironGarhyPrice = ironGarhy;
            }
        } else if (ironRes && ironRes.status === 'rejected') {
            // Error already logged in the catch block of the fetch call
        } else {
addApiLog("⚠️ أسعار الحديد تستخدم البيانات المحلية (رابط API غير متاح أو استجابة غير صالحة).");
        }

        if (hasGoldApiPrice && apiGoldPrice !== null && apiGoldUpdatedAt > manualLastUpdate) {
            apiLastUpdate = Math.max(apiLastUpdate, apiGoldUpdatedAt);
            latestApiGoldPrice = apiGoldPrice;
            hasNewApiGoldPrice = true;
        } else if (!hasGoldApiPrice && apiGoldPrice !== null && apiGoldUpdatedAt > apiLastUpdate) {
            apiLastUpdate = apiGoldUpdatedAt;
            latestApiGoldPrice = apiGoldPrice;
            hasNewApiGoldPrice = true;
        }

        if (hasGoldApiPrice && hasNewApiGoldPrice) {
            applyApiGoldPrice(latestApiGoldPrice);
        } else if (hasNewApiGoldPrice && isApiPriceNewer(apiLastUpdate, manualLastUpdate)) {
            applyApiGoldPrice(latestApiGoldPrice);
        }

        if (goldPrice > 0) exchangeRates["XAU"] = 1 / goldPrice;
        localStorage.setItem('last_rates', JSON.stringify(exchangeRates));
        renderConverterOptions();

        updateUI();
    } catch (error) {
        addApiLog(`❌ فشل التحديث: ${error.message}`);
    }
}

let apiPriceFetchScheduled = false;
function scheduleApiPriceFetch() {
    if (apiPriceFetchScheduled) return;
    apiPriceFetchScheduled = true;

    // إتاحة إطار للرسم لعرض الأسعار المحفوظة قبل بدء طلبات الشبكة.
    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            fetchApiPrices()
                .catch(error => console.error("❌ تعذر بدء جلب الأسعار:", error))
                .finally(() => { apiPriceFetchScheduled = false; });
        });
    });
}

// دالة مساعدة لتحديث أسعار العيارات بناءً على سعر الأونصة
function updateCaratPrices(ozPrice) {
    const gram24USD = ozPrice / OUNCE_TO_GRAM;
    caratPrices = {
        k24: gram24USD,
        k21: gram24USD * 0.875,
        k18: gram24USD * 0.75,
        k14: gram24USD * (14 / 24),
        k12: gram24USD * 0.5
    };
}

function initChart() {
    if (goldChart || typeof Chart === 'undefined') return;
    const ctx = document.getElementById('goldChart').getContext('2d');
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, 'rgba(6, 182, 212, 0.3)');
    gradient.addColorStop(1, 'rgba(6, 182, 212, 0)');
    goldChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: timeLabels,
            datasets: [{
                data: priceHistory,
                borderColor: '#06b6d4',
                borderWidth: 3,
                fill: true,
                backgroundColor: gradient,
                tension: 0.4,
                pointRadius: (context) => context.dataset.data.length === 1 ? 2 : 0,
                borderJoinStyle: 'round',
                spanGaps: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            animation: false, // تعطيل الأنميشن الافتراضي لزيادة سرعة التحديث اللحظي
            normalized: true, // إخبار المكتبة أن البيانات مرتبة زمنياً لتسريع البحث
            plugins: {
                legend: { display: false },
                tooltip: { enabled: false } // تعطيل التلميحات لتقليل استهلاك المعالج عند تحريك الماوس
            },
            scales: {
                x: { display: false },
                y: { ticks: { color: '#64748b', font: { size: 10 }, maxTicksLimit: 5 } }
            }
        },
        plugins: [{
            id: 'glow',
            beforeDatasetsDraw: (chart) => {
                const { ctx } = chart;
                ctx.save();
                ctx.shadowBlur = 8; // تقليل نصف قطر التوهج لتخفيف الحمل على كرت الشاشة
                ctx.shadowColor = chart.data.datasets[0].borderColor;
            },
            afterDatasetsDraw: (chart) => {
                chart.ctx.restore();
            }
        }]
    });
}

function updateChart(newPrice) {
    if (!goldChart) return;

    // تحديد لون التوهج بناءً على الاتجاه (أخضر للصعود، أحمر للهبوط)
    const isUp = newPrice >= previousGoldPrice;
    const color = isUp ? '#10b981' : '#ef4444'; // Emerald-500 أو Red-500
    const rgba = isUp ? '16, 185, 129' : '239, 68, 68';

    const dataset = goldChart.data.datasets[0];
    dataset.borderColor = color;

    // تحديث التدرج اللوني للحقن (Fill) ليتناسب مع الاتجاه الجديد
    const ctx = goldChart.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, 200);
    gradient.addColorStop(0, `rgba(${rgba}, 0.3)`);
    gradient.addColorStop(1, `rgba(${rgba}, 0)`);
    dataset.backgroundColor = gradient;

    priceHistory.push(newPrice);
    timeLabels.push(new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }));
    if (priceHistory.length > 20) { priceHistory.shift(); timeLabels.shift(); }
    goldChart.update('none'); // تحديث الرسم بدون أنميشن (Mode: none) لتوفير موارد الجهاز
}

// مستمع Firebase لقراءة سعر الأونصة اليدوي وتطبيقه على الموقع
// يعرض السعر الأحدث حسب التوقيت بين الـ API واليدوي
onValue(pricesRef, (snapshot) => {
    const data = snapshot.val();
    if (!data) {
        // لا توجد بيانات Firebase -> العودة للوضع التلقائي
        manualLastUpdate = 0;
        if (latestApiGoldPrice !== null) {
            applyApiGoldPrice(latestApiGoldPrice);
            updateUI();
        } else {
            scheduleApiPriceFetch();
        }
        return;
    }

    const firebaseGoldPrice = Number(data.gold);
    const hasFirebaseGold = Number.isFinite(firebaseGoldPrice) && firebaseGoldPrice > 0;
    if (!hasFirebaseGold && latestApiGoldPrice === null) scheduleApiPriceFetch();

    const serverTime = hasFirebaseGold ? (Number(data.lastUpdated) || 0) : 0;
    manualLastUpdate = serverTime;
    const apiPriceIsNewer = latestApiGoldPrice !== null
        && (!hasFirebaseGold || isApiPriceNewer(apiLastUpdate, serverTime));

    previousGoldPrice = goldPrice;
    previousCaratPrices = { ...caratPrices };

    // حدّث الذهب من المصدر الأحدث، مع تطبيق بقية قيم Firebase كالمعتاد.
    goldPrice = apiPriceIsNewer ? latestApiGoldPrice : (hasFirebaseGold ? firebaseGoldPrice : goldPrice);
    exchangeRates = { ...(data.rates || exchangeRates) };
    exchangeRates["USD"] = 1;
    exchangeRates["XAU"] = 1 / goldPrice;

    // إعادة حساب العيارات بناءً على سعر الأونصة المحدث يدوياً لضمان الربط
    const gram24USD = goldPrice / OUNCE_TO_GRAM;
    caratPrices = apiPriceIsNewer ? {
        k24: gram24USD,
        k21: gram24USD * 0.875,
        k18: gram24USD * 0.75,
        k14: gram24USD * (14 / 24),
        k12: gram24USD * 0.5
    } : {
        k24: data.carats?.k24 || gram24USD,
        k21: data.carats?.k21 || (gram24USD * 0.875),
        k18: data.carats?.k18 || (gram24USD * 0.75),
        k14: data.carats?.k14 || (gram24USD * (14 / 24)),
        k12: data.carats?.k12 || (gram24USD * 0.5)
    };

    // تحديث سعر الفضة من Firebase فقط إذا كان موجوداً، وإلا فسيتم الاحتفاظ بآخر قيمة من API أو القيمة الافتراضية
    const silverPriceFromFirebase = Number(data.silver);
    if (Number.isFinite(silverPriceFromFirebase) && silverPriceFromFirebase > 0) {
        previousSilverPrice = silverPrice > 0 ? silverPrice : silverPriceFromFirebase;
        silverPrice = silverPriceFromFirebase;
        localStorage.setItem('last_silver_price', silverPrice);
    }
    const copperPriceFromFirebase = Number(data.copper);
    if (Number.isFinite(copperPriceFromFirebase) && copperPriceFromFirebase > 0) {
        previousCopperPrice = copperPrice > 0 ? copperPrice : copperPriceFromFirebase;
        copperPrice = copperPriceFromFirebase;
        localStorage.setItem('last_copper_price', copperPrice);
    }
    const platinumPriceFromFirebase = Number(data.platinum);
    if (Number.isFinite(platinumPriceFromFirebase) && platinumPriceFromFirebase > 0) {
        previousPlatinumPrice = platinumPrice > 0 ? platinumPrice : platinumPriceFromFirebase;
        platinumPrice = platinumPriceFromFirebase;
        localStorage.setItem('last_platinum_price', platinumPrice);
    }
    const ironEzzFromFirebase = Number(data.ironEzz);
    if (Number.isFinite(ironEzzFromFirebase) && ironEzzFromFirebase > 0) {
        previousIronEzzPrice = ironEzzPrice > 0 ? ironEzzPrice : ironEzzFromFirebase;
        ironEzzPrice = ironEzzFromFirebase;
    }
    const ironEgyptiansFromFirebase = Number(data.ironEgyptians);
    if (Number.isFinite(ironEgyptiansFromFirebase) && ironEgyptiansFromFirebase > 0) {
        previousIronEgyptiansPrice = ironEgyptiansPrice > 0 ? ironEgyptiansPrice : ironEgyptiansFromFirebase;
        ironEgyptiansPrice = ironEgyptiansFromFirebase;
    }
    const ironGarhyFromFirebase = Number(data.ironGarhy);
    if (Number.isFinite(ironGarhyFromFirebase) && ironGarhyFromFirebase > 0) {
        previousIronGarhyPrice = ironGarhyPrice > 0 ? ironGarhyPrice : ironGarhyFromFirebase;
        ironGarhyPrice = ironGarhyFromFirebase;
    }
    if (data.makingCharges) makingCharges = data.makingCharges;

    localStorage.setItem('last_gold_price', goldPrice);
    localStorage.setItem('last_rates', JSON.stringify(exchangeRates));
    renderConverterOptions();
    updateUI();
});

// تشغيل الـ APIs فوراً لضمان مقارنة المصدرين دون انتظار Firebase.
window.requestAnimationFrame(updateUI);
scheduleApiPriceFetch();

// دالة عرض جدول البيانات التاريخية (مقتبس من الموقع المطلوب)
function renderHistoricalTable() {
    const container = domElements.historicalTableBody;
    if (!container) return;

    onValue(historyRef, (snapshot) => {
        const data = snapshot.val();
        if (!data) {
            container.innerHTML = '<tr><td colspan="5" class="py-10 text-center text-slate-500 italic">لا توجد بيانات تاريخية متاحة حالياً</td></tr>';
            return;
        }

        const historyArray = Object.entries(data).sort((a, b) => b[1].timestamp - a[1].timestamp).slice(0, 10);
        const displayRate = exchangeRates[domElements.displayCurrency?.value || "EGP"] || 1;

        container.innerHTML = historyArray.map(([id, entry]) => {
            const ozPrice = entry.gold_price;
            const g24 = (ozPrice / OUNCE_TO_GRAM) * displayRate;
            const g21 = g24 * 0.875;
            const g18 = g24 * 0.75;

            return `
                <tr class="hover:bg-slate-800/30 transition-colors">
                    <td class="py-4 px-4 font-mono text-cyan-400">${entry.date}</td>
                    <td class="py-4 px-4 text-white font-bold">${formatters.egp.format(g24)}</td>
                    <td class="py-4 px-4 text-white font-bold">${formatters.egp.format(g21)}</td>
                    <td class="py-4 px-4 text-white font-bold">${formatters.egp.format(g18)}</td>
                    <td class="py-4 px-4 text-slate-400 font-mono">$${formatters.egp.format(ozPrice)}</td>
                </tr>`;
        }).join('');
    });
}

function escapeArticleHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, (character) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;',
    })[character]);
}

function resolveArticleImage(article) {
    const configuredImage = typeof article?.image === 'string' ? article.image.trim() : '';
    if (configuredImage) {
        if (
            configuredImage.startsWith('http://')
            || configuredImage.startsWith('https://')
            || configuredImage.startsWith('/')
            || configuredImage.startsWith('./')
            || configuredImage.startsWith('data:image/')
        ) {
            return configuredImage;
        }
    }

    if (typeof article?.content === 'string') {
        const contentElement = document.createElement('div');
        contentElement.innerHTML = article.content;
        const embeddedImage = contentElement.querySelector('img[src]');
        const embeddedSource = embeddedImage?.getAttribute('src')?.trim();
        if (embeddedSource) {
            try {
                const url = new URL(embeddedSource, window.location.origin);
                if (['http:', 'https:', 'data:'].includes(url.protocol)) return url.href;
            } catch {
                // Ignore invalid embedded image URLs.
            }
        }
    }

    return `${window.location.origin}/icon.png`;
}

function formatArticleDate(timestamp) {
    if (!timestamp) return '';
    const numericTimestamp = Number(timestamp);
    const date = new Date(numericTimestamp < 100000000000 ? numericTimestamp * 1000 : numericTimestamp);
    if (Number.isNaN(date.getTime())) return '';
    return new Intl.DateTimeFormat('ar-EG', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    }).format(date);
}

function renderArticles(data, { renderFullList = false, notifyNewArticles = false } = {}) {
    if (!data) {
        if (notifyNewArticles && domElements.notificationsList) {
            domElements.notificationsList.innerHTML = `<p class="text-[10px] text-slate-500 text-center py-6 italic">لا توجد إشعارات جديدة حالياً</p>`;
        }
        return;
    }
    allArticlesData = renderFullList ? data : { ...allArticlesData, ...data };
    const articlesArray = Object.entries(data).reverse();

    if (notifyNewArticles) {
        const seenArticles = JSON.parse(localStorage.getItem('goldhub_seen_articles') || '[]');
        const newArticleEntries = articlesArray.filter(([id]) => !seenArticles.includes(id));

        newArticleEntries.slice(0, 3).forEach(([id, art]) => {
            addInternalNotification(art.title, id, 'article', art.summary || 'مقال جديد متاح الآن');
        });

        if (newArticleEntries.length) {
            const latestIds = [...seenArticles, ...newArticleEntries.map(([id]) => id)].slice(-50);
            localStorage.setItem('goldhub_seen_articles', JSON.stringify(latestIds));
        }
    }

    const articleHTML = (id, art) => {
        const safeId = escapeArticleHTML(id);
        const safeTitle = escapeArticleHTML(art.title);
        const safeSummary = escapeArticleHTML(art.summary || 'اقرأ المزيد حول هذا الموضوع...');
        const image = resolveArticleImage(art);
        const safeImage = escapeArticleHTML(image);

        return `
        <div class="bg-slate-900/50 border border-slate-800 rounded-2xl overflow-hidden hover:border-cyan-500/50 transition-all cursor-pointer group" onclick="openArticleModal('${safeId}')">
            <div class="relative overflow-hidden h-48">
                <img src="${safeImage}" class="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt="${safeTitle}" width="600" height="300" loading="lazy" onerror="this.onerror=null;this.src='/icon.png'">
            </div>
            <div class="p-6">
                <h3 class="text-xl font-bold mb-2 text-slate-100">${safeTitle}</h3>
                <p class="text-slate-400 text-sm line-clamp-2">${safeSummary}</p>
            </div>
        </div>`;
    };

    if (renderFullList) {
        const fullList = document.getElementById('articlesList');
        if (fullList) {
            fullList.innerHTML = articlesArray.map(([id, art]) => articleHTML(id, art)).join('');
        }
    }

    const latestList = document.getElementById('latestArticlesList');
    if (latestList) {
        latestList.innerHTML = articlesArray.slice(0, 3).map(([id, art]) => articleHTML(id, art)).join('');
    }
}

function loadRecentArticles() {
    if (recentArticlesListenerAttached) return;
    recentArticlesListenerAttached = true;
    onValue(
        recentArticlesQuery,
        snapshot => renderArticles(snapshot.val(), { notifyNewArticles: true }),
        error => {
            recentArticlesListenerAttached = false;
            console.error('تعذر تحميل أحدث المقالات:', error);
            showToast('تعذر تحميل أحدث المقالات الآن.');
        }
    );
}

// حمّل المحتوى الكامل عند فتح صفحة المقالات، وآخر ثلاثة مقالات عند الاقتراب من قسمها.
function loadAllArticles() {
    if (fullArticlesListenerAttached) return;
    fullArticlesListenerAttached = true;
    onValue(
        articlesRef,
        snapshot => renderArticles(snapshot.val(), { renderFullList: true }),
        error => {
            fullArticlesListenerAttached = false;
            console.error('تعذر تحميل المقالات الكاملة:', error);
            showToast('تعذر تحميل المقالات الآن.');
        }
    );
}

function observeLatestArticles() {
    const latestArticlesHome = document.getElementById('latestArticlesHome');
    if (!latestArticlesHome || !('IntersectionObserver' in window)) {
        window.addEventListener('load', loadRecentArticles, { once: true });
        return;
    }

    const observer = new IntersectionObserver(entries => {
        if (entries.some(entry => entry.isIntersecting)) {
            observer.disconnect();
            loadRecentArticles();
        }
    }, { rootMargin: '800px 0px' });
    observer.observe(latestArticlesHome);
}

function calculateConversion() {
    // استخدام العناصر المخزنة في domElements لتحسين الأداء
    const amount = parseFloat(domElements.amountInput?.value) || 0;
    const fromCurrency = domElements.sourceCurrency?.value || "USD";
    const toCurrency = domElements.targetCurrency?.value || "EGP";

    // مزامنة أسعار المعادن الحالية قبل إجراء عملية التحويل
    if (goldPrice > 0) exchangeRates["XAU"] = 1 / goldPrice;
    if (silverPrice > 0) exchangeRates["XAG"] = 1 / silverPrice;
    if (platinumPrice > 0) exchangeRates["XPT"] = 1 / platinumPrice;

    // تأكيد وجود العملات المرجعية لتجنب الأخطاء الحسابية
    exchangeRates["USD"] = 1;

    const fromRate = exchangeRates[fromCurrency] || 0;
    const toRate = exchangeRates[toCurrency] || 0;

    if (fromRate === 0 || toRate === 0) {
        if (domElements.conversionResult) domElements.conversionResult.textContent = "---";
        return;
    }

    // العملية الحسابية الأساسية: تحويل المبلغ للعملة الأساسية (الدولار) ثم للعملة المستهدفة
    const result = amount * (toRate / fromRate);
    const isMetal = ['XAU', 'XAG', 'XPT'].includes(toCurrency);

    // استخدام الفورمات المجهز مسبقاً حسب نوع العملة
    const formatted = isMetal ? formatters.metal.format(result) : formatters.egp.format(result);

    if (domElements.conversionResult) domElements.conversionResult.textContent = `${formatted} ${toCurrency}`;
}

function updateMarketPriceCardVisibility() {
    const cards = [
        ['silverPriceCard', silverPrice],
        ['platinumPriceCard', platinumPrice],
        ['copperPriceCard', copperPrice],
        ['ironEzzPriceCard', ironEzzPrice],
        ['ironEgyptiansPriceCard', ironEgyptiansPrice],
        ['ironGarhyPriceCard', ironGarhyPrice]
    ];

    cards.forEach(([id, price]) => {
        const card = document.getElementById(id);
        if (card) card.hidden = !Number.isFinite(price) || price <= 0;
    });
}

function updateUI() {
    const previousGoldSnapshot = previousGoldPrice || goldPrice;

    // جلب العملة المختارة للعرض (EGP, USD, SAR, etc.)
    const selectedDisplayCurrency = domElements.displayCurrency?.value || "EGP";
    const displayRate = exchangeRates[selectedDisplayCurrency] || 1;
    const currencySymbol = selectedDisplayCurrency;

    if (previousGoldSnapshot && goldPrice && Math.abs(goldPrice - previousGoldSnapshot) > 0.05 && Date.now() - (Number(localStorage.getItem('goldhub_last_price_notification')) || 0) > 60000) {
        const trendText = goldPrice > previousGoldSnapshot ? 'ارتفع' : 'انخفض';
        const headline = `سعر الذهب ${trendText} إلى ${formatters.usd.format(goldPrice)}`;
        addInternalNotification(headline, `price-${Date.now()}`, 'price', `${trendText} السعر خلال آخر تحديث`);
        triggerBrandNotification('سهم الذهب | تحديث السعر', headline, 'price');
        localStorage.setItem('goldhub_last_price_notification', Date.now().toString());
    }

    // تحديث وقت آخر تحديث للسعر في الواجهة
    if (domElements.lastUpdateTime) {
        const now = new Date();
        const timeStr = now.toLocaleTimeString(currentLang === 'ar' ? 'ar-EG' : 'en-GB', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
        });
        domElements.lastUpdateTime.textContent = `(${timeStr})`;
    }

    // تحسين الأداء: تحديث الرسم البياني فقط إذا كان تبويب الذهب نشطاً ومرئياً
    const isGoldVisible = !document.getElementById('goldMainCard').classList.contains('hidden');
    if (isGoldVisible && goldPrice !== previousGoldPrice) {
        updateChart(goldPrice);
    }

    // تحديث السعر الرئيسي بالدولار
    if (domElements.mainGoldPrice) {
        const prevMain = displayUnit === 'oz' ? previousGoldPrice : (previousGoldPrice / OUNCE_TO_GRAM);
        const currMain = displayUnit === 'oz' ? goldPrice : (goldPrice / OUNCE_TO_GRAM);
        const mainFormatter = displayUnit === 'oz' ? formatters.usd : formatters.metal;
        animateNumber(domElements.mainGoldPrice, prevMain, currMain, mainFormatter);
    }

    // الربط الرياضي النهائي: اشتقاق الأسعار المحلية من سعر الأونصة العالمي الحالي والسابقة
    const currentGram24USD = goldPrice / OUNCE_TO_GRAM;
    const prevGram24USD = previousGoldPrice / OUNCE_TO_GRAM;

    const currentPrices = { k24: currentGram24USD, k21: currentGram24USD * 0.875, k18: currentGram24USD * 0.75, k14: currentGram24USD * (14 / 24), k12: currentGram24USD * 0.5 };
    const prevPrices = { k24: prevGram24USD, k21: prevGram24USD * 0.875, k18: prevGram24USD * 0.75, k14: prevGram24USD * (14 / 24), k12: prevGram24USD * 0.5 };

    // حساب المصنعية بناءً على العملة المختارة (تحويل من الجنيه للعملة الحالية)
    const m24 = selectedDisplayCurrency === 'EGP' ? (makingCharges?.k24 || 0) : (makingCharges?.k24 || 0) * (displayRate / (exchangeRates.EGP || 1));
    const m21 = selectedDisplayCurrency === 'EGP' ? (makingCharges?.k21 || 0) : (makingCharges?.k21 || 0) * (displayRate / (exchangeRates.EGP || 1));
    const m18 = selectedDisplayCurrency === 'EGP' ? (makingCharges?.k18 || 0) : (makingCharges?.k18 || 0) * (displayRate / (exchangeRates.EGP || 1));
    const m14 = selectedDisplayCurrency === 'EGP' ? (makingCharges?.k14 || 0) : (makingCharges?.k14 || 0) * (displayRate / (exchangeRates.EGP || 1));
    const m12 = selectedDisplayCurrency === 'EGP' ? (makingCharges?.k12 || 0) : (makingCharges?.k12 || 0) * (displayRate / (exchangeRates.EGP || 1));

    // تحديث أسعار الذهب (الخام بدون مصنعية)
    if (domElements.price24k) animateNumber(domElements.price24k, prevPrices.k24 * displayRate, currentPrices.k24 * displayRate, formatters.egp);
    if (domElements.price21k) animateNumber(domElements.price21k, prevPrices.k21 * displayRate, currentPrices.k21 * displayRate, formatters.egp);
    if (domElements.price18k) animateNumber(domElements.price18k, prevPrices.k18 * displayRate, currentPrices.k18 * displayRate, formatters.egp);
    if (domElements.price14k) animateNumber(domElements.price14k, prevPrices.k14 * displayRate, currentPrices.k14 * displayRate, formatters.egp);
    if (domElements.price12k) animateNumber(domElements.price12k, prevPrices.k12 * displayRate, currentPrices.k12 * displayRate, formatters.egp);

    // عرض المصنعية بشكل منفصل
    const updateMakingDisplay = (el, val) => {
        if (!el) return;
        const label = currentLang === 'ar' ? '+ مصنعية: ' : '+ Making: ';
        el.textContent = val > 0 ? `${label}${formatters.egp.format(val)} ${currencySymbol}` : "";
    };
    updateMakingDisplay(domElements.making24kDisplay, m24);
    updateMakingDisplay(domElements.making21kDisplay, m21);
    updateMakingDisplay(domElements.making18kDisplay, m18);
    updateMakingDisplay(domElements.making14kDisplay, m14);
    updateMakingDisplay(domElements.making12kDisplay, m12);

    // تحديث أسعار المعادن الأخرى
    if (domElements.silverPrice) domElements.silverPrice.textContent = formatters.usd.format(silverPrice);
    if (domElements.platinumPrice) domElements.platinumPrice.textContent = formatters.usd.format(platinumPrice);
    if (domElements.copperPrice) domElements.copperPrice.textContent = formatters.usd.format(copperPrice);

    if (domElements.ironEzzPrice) domElements.ironEzzPrice.textContent = `${formatters.egp.format(ironEzzPrice)} ${currencySymbol}`;
    if (domElements.ironEgyptiansPrice) domElements.ironEgyptiansPrice.textContent = `${formatters.egp.format(ironEgyptiansPrice)} ${currencySymbol}`;
    if (domElements.ironGarhyPrice) domElements.ironGarhyPrice.textContent = `${formatters.egp.format(ironGarhyPrice)} ${currencySymbol}`;
    updateMarketPriceCardVisibility();

    // تحديث عيارات الفضة بالعملة المختارة
    const silverGramDisplay = (silverPrice / OUNCE_TO_GRAM) * displayRate;
    const silverElements = {
        'silver-999': 0.999, 'silver-925': 0.925, 'silver-900': 0.900, 'silver-800': 0.800
    };

    Object.entries(silverElements).forEach(([id, multiplier]) => {
        const el = document.getElementById(id);
        if (el) el.textContent = `${formatters.egp.format(silverGramDisplay * multiplier)} ${currencySymbol}`;
    });

    // تحديث مؤشرات التغيير
    const updateTrend = (el, current, previous) => {
        if (!el) return;
        const isUp = current >= previous;
        el.innerHTML = `<i class="fa-solid fa-caret-${isUp ? 'up text-green-500' : 'down text-red-500'}"></i>`;
    };

    updateTrend(domElements.trend24k, currentPrices.k24, prevPrices.k24);
    updateTrend(domElements.trend21k, currentPrices.k21, prevPrices.k21);
    updateTrend(domElements.trend18k, currentPrices.k18, prevPrices.k18);
    updateTrend(domElements.trend14k, currentPrices.k14, prevPrices.k14);
    updateTrend(domElements.trend12k, currentPrices.k12, prevPrices.k12);
    updateTrend(domElements.silverTrend, silverPrice, previousSilverPrice);
    updateTrend(domElements.platinumTrend, platinumPrice, previousPlatinumPrice);
    updateTrend(domElements.copperTrend, copperPrice, previousCopperPrice);
    updateTrend(domElements.ironEzzTrend, ironEzzPrice, previousIronEzzPrice);
    updateTrend(domElements.ironEgyptiansTrend, ironEgyptiansPrice, previousIronEgyptiansPrice);
    updateTrend(domElements.ironGarhyTrend, ironGarhyPrice, previousIronGarhyPrice);

    if (domElements.targetCurrency && !domElements.targetCurrency.options.length) renderConverterOptions();
    renderCurrencies();
    calculateConversion();

    // تحديث تسمية وحدة السعر وزر التبديل
    if (domElements.goldPriceLabel) {
        domElements.goldPriceLabel.textContent = displayUnit === 'oz' ? translations[currentLang].gold_oz : translations[currentLang].gold_g;
    }
    if (domElements.unitToggleBtn) {
        domElements.unitToggleBtn.textContent = displayUnit === 'oz' ? (currentLang === 'ar' ? 'عرض بالجرام' : 'Show per gram') : (currentLang === 'ar' ? 'عرض بالأونصة' : 'Show per ounce');
        domElements.unitToggleBtn.onclick = () => {
            displayUnit = displayUnit === 'oz' ? 'g' : 'oz';
            localStorage.setItem('displayUnit', displayUnit);
            updateUI();
        };
    }
}

function simulateMarket() {
    let alertThreshold = localStorage.getItem('goldPriceAlert') ? parseFloat(localStorage.getItem('goldPriceAlert')) : null;
    let alertSound = localStorage.getItem('selectedNotificationSound');
    let alertDirection = localStorage.getItem('alertDirection') || 'above'; // 'above' or 'below'

    // التحقق من شرط التنبيه بناءً على الاتجاه
    if (alertThreshold !== null && ((alertDirection === 'above' && goldPrice >= alertThreshold) || (alertDirection === 'below' && goldPrice <= alertThreshold))) {
        // 1. تشغيل نغمة التنبيه المختارة
        if (alertSound) {
            const audio = new Audio(alertSound);
            audio.play().catch(e => console.warn("Audio playback failed:", e));
        }

        // 2. إرسال إشعار النظام
        if (Notification.permission === "granted") {
            new Notification("تنبيه الذهب | سهم الذهب", {
                body: `وصل سعر الذهب الآن إلى $${goldPrice}`,
                icon: './icon.webp',
                badge: './icon.webp'
            });
        }

        // إضافة الاهتزاز للهواتف لتعزيز التنبيه "الحقيقي"
        if ("vibrate" in navigator) {
            navigator.vibrate([200, 100, 200]);
        }

        // 3. عرض رسالة Toast وتصفير التنبيه بعد إطلاقه
        showToast(`تم الوصول للسعر المستهدف: $${goldPrice}`);
        addApiLog(`🔔 تنبيه: وصل السعر للهدف $${alertThreshold}`);
        localStorage.removeItem('goldPriceAlert');

        // مسح قيمة المدخل في الواجهة
        if (domElements.alertThreshold) domElements.alertThreshold.value = '';
        // إعادة شكل الزر للوضع الافتراضي (أزرق)
        domElements.setAlertBtn?.classList.remove('bg-amber-500/20', 'text-amber-400', 'border-amber-500/40');
        domElements.setAlertBtn?.classList.add('bg-cyan-500/10', 'text-cyan-400', 'border-cyan-500/20');
    }
}

window.showToast = (msg) => {
    const toast = document.getElementById('alertToast');
    document.getElementById('toastMessage').textContent = msg;
    toast.classList.remove('-translate-y-32', 'opacity-0');
    toast.classList.add('translate-y-0', 'opacity-100');
    setTimeout(() => { toast.classList.add('-translate-y-32', 'opacity-0'); toast.classList.remove('translate-y-0', 'opacity-100'); }, 4000);
};

// التنقل بين الأقسام
window.showSection = (sectionName) => {
    // العودة للأعلى تلقائياً عند تغيير القسم
    window.scrollTo({ top: 0, behavior: 'smooth' });

   if (sectionName === 'articles') loadAllArticles();

   const sections = ['goldSection', 'currencySection', 'aboutSection', 'contactSection', 'privacySection', 'faqSection', 'nearbySection'];
    sections.forEach(s => document.getElementById(s)?.classList.add('hidden'));

    if (sectionName === 'home') {
       document.getElementById('goldSection')?.classList.remove('hidden');
       document.getElementById('currencySection')?.classList.remove('hidden');
       document.getElementById('articlesSection')?.classList.remove('hidden');
       document.getElementById('latestArticlesHome')?.classList.remove('hidden');
   } else {
       document.getElementById(sectionName + 'Section')?.classList.remove('hidden');
       document.getElementById('latestArticlesHome')?.classList.toggle('hidden', sectionName !== 'home');
       if (sectionName !== 'articles') {
           document.getElementById('articlesSection')?.classList.add('hidden');
       }
    }

   if (sectionName === 'nearby') {
       initMap();
   }

    // تحديث الحالة النشطة في أزرار التنقل للهواتف
    const primaryMobileSections = ['home', 'gold', 'currency', 'about', 'contact'];
const moreModalSections = ['nearby', 'articles', 'faq'];

    // Reset all mobile nav links (primary and More button)
    document.querySelectorAll('#mobileBottomNav a, #mobileBottomNav button').forEach(link => {
        link.classList.remove('text-cyan-400');
        link.classList.add('text-slate-500');
    });

    // Set active state for primary links
    if (primaryMobileSections.includes(sectionName)) {
        const activeLink = document.getElementById('mobile' + sectionName.charAt(0).toUpperCase() + sectionName.slice(1) + 'Link');
        if (activeLink) {
            activeLink.classList.remove('text-slate-500');
            activeLink.classList.add('text-cyan-400');
        }
    } else if (moreModalSections.includes(sectionName)) {
        // Highlight the More button while one of its sections is active.
        const mobileMoreBtn = document.getElementById('mobileMoreBtn');
        if (mobileMoreBtn) {
            mobileMoreBtn.classList.remove('text-slate-500');
            mobileMoreBtn.classList.add('text-cyan-400');
        }
    }

    // Highlight the specific item within the modal if it's open
    document.querySelectorAll('#mobileMoreModal button').forEach(el => {
        if (el) {
            el.classList.remove('text-cyan-400', 'border-cyan-500/30');
            el.classList.add('text-slate-400', 'border-slate-800');
        }
    });
    const activeMoreLink = document.getElementById('mobileMore' + sectionName.charAt(0).toUpperCase() + sectionName.slice(1) + 'Link');
    if (activeMoreLink) {
        activeMoreLink.classList.remove('text-slate-400', 'border-slate-800');
        activeMoreLink.classList.add('text-cyan-400', 'border-cyan-500/30');
    }
};

// دالة حساب المسافة بين نقطتين (صيغة هافرسين)
function calculateDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // نصف قطر الأرض بالكيلومتر
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c; // المسافة بالكيلومتر
}

// --- منطق الخريطة ---
let initialUserLat = 0; // لتخزين خط العرض الأولي للمستخدم/مصر
let initialUserLon = 0; // لتخزين خط الطول الأولي للمستخدم/مصر
let isSelectingNewArea = false; // لتحديد ما إذا كان المستخدم في وضع اختيار منطقة جديدة
let currentSearchCenterMarker = null; // العلامة التي تشير إلى مركز البحث الحالي

// كائنات الخريطة والعلامات
let leafletMap = null;
let mapMarkers = [];
let exchangeIcon = null;
let leafletResourcesPromise = null;

function loadLeafletResources() {
    if (window.L) return Promise.resolve();
    if (!leafletResourcesPromise) {
        leafletResourcesPromise = Promise.all([
            loadStyleOnce('leaflet-style', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
            loadScriptOnce('leaflet-script', 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js')
        ]);
    }
    return leafletResourcesPromise;
}

async function initMap() {
    if (!document.getElementById('map')) return;

    // إذا كانت الخريطة موجودة بالفعل، لا ننشئها من جديد
    if (leafletMap) return;

    addApiLog("🗺️ جاري تهيئة الخريطة...");
    try {
        await loadLeafletResources();
        if (!window.L) throw new Error('Leaflet لم يكتمل تحميله');
    } catch (error) {
        addApiLog("❌ تعذر تحميل الخريطة.");
        console.error('تعذر تحميل Leaflet:', error);
        return;
    }

    // إحداثيات وسط جمهورية مصر العربية للعرض الشامل
    const egyptLat = 26.8206;
    const egyptLon = 30.8025;

    navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        initialUserLat = lat;
        initialUserLon = lon;
        setupMap(lat, lon, 14); // تقريب عالي لموقع المستخدم
    }, () => {
        showToast("يتم الآن عرض خريطة جمهورية مصر العربية.");
        initialUserLat = egyptLat;
        initialUserLon = egyptLon;
        setupMap(egyptLat, egyptLon, 6); // تقريب منخفض لعرض خريطة مصر بالكامل
    });
}

function setupMap(lat, lon, zoom = 14) {
    const L = window.L;
    if (!L) {
        console.error('تم طلب تهيئة الخريطة قبل تحميل Leaflet.');
        return;
    }
    exchangeIcon = L.divIcon({
        className: 'custom-exchange-icon',
        html: '<div class="bg-cyan-500/80 border border-cyan-500 rounded-full w-8 h-8 flex items-center justify-center text-white text-sm shadow-lg"><i class="fa-solid fa-money-bill-transfer"></i></div>',
        iconSize: [32, 32],
        iconAnchor: [16, 32],
        popupAnchor: [0, -32]
    });
    leafletMap = L.map('map', { scrollWheelZoom: false }).setView([lat, lon], zoom);
    // إنشاء pane مخصص لطبقة التسميات لضمان ظهورها فوق كل شيء آخر (بما في ذلك العلامات)
    leafletMap.createPane('labelsPane');
    leafletMap.getPane('labelsPane').style.zIndex = 650; // أعلى من العلامات (600)
    leafletMap.getPane('labelsPane').style.pointerEvents = 'none'; // السماح بالنقرات بالمرور من خلالها

    // تعريف طبقات الخريطة
    const layers = {
        osm: L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }),
        satellite: L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
            attribution: 'Tiles &copy; Esri &mdash; Source: Esri, Maxar'
        }),
        labels: L.tileLayer('https://{s}.basemaps.cartocdn.com/light_only_labels/{z}/{x}/{y}.png', {
            attribution: '© CartoDB',
            pane: 'labelsPane' // استخدام الـ pane المخصص
        })
    };

    // البدء بخريطة القمر الصناعي مع طبقة التسميات افتراضياً
    layers.satellite.addTo(leafletMap);
    layers.labels.addTo(leafletMap);
    let activeLayerKey = 'satellite';

    // منطق تبديل الطبقات عند النقر على الزر
    const toggleBtn = document.getElementById('toggleMapLayerBtn');
    const toggleText = document.getElementById('mapLayerText');
    if (toggleText) toggleText.textContent = "خريطة عادية"; // النص الأولي للزر

    if (toggleBtn) {
        toggleBtn.onclick = () => {
            if (activeLayerKey === 'satellite') {
                // التبديل إلى خريطة عادية (OSM)
                leafletMap.removeLayer(layers.satellite);
                leafletMap.removeLayer(layers.labels);
                layers.osm.addTo(leafletMap);
                activeLayerKey = 'osm';
                if (toggleText) toggleText.textContent = "قمر صناعي";
            } else {
                // التبديل إلى قمر صناعي + تسميات
                leafletMap.removeLayer(layers.osm);
                layers.satellite.addTo(leafletMap);
                layers.labels.addTo(leafletMap); // إضافة التسميات مرة أخرى
                activeLayerKey = 'satellite';
                if (toggleText) toggleText.textContent = "خريطة عادية";
            }
        };
    }

    // إضافة مستمع لحدث النقر على الخريطة
    leafletMap.on('click', handleMapClick);
    // إضافة مستمع لحدث حركة الماوس لتغيير المؤشر
    leafletMap.on('mousemove', handleMapMouseMove);

    // جلب مكاتب الصرافة القريبة بناءً على الموقع الحالي
    fetchNearbyExchanges(lat, lon);
}

function clearMapMarkers() {
    mapMarkers.forEach(marker => {
        if (leafletMap && leafletMap.hasLayer(marker)) {
            leafletMap.removeLayer(marker);
        }
    });
    mapMarkers = [];

    if (currentSearchCenterMarker && leafletMap && leafletMap.hasLayer(currentSearchCenterMarker)) {
        leafletMap.removeLayer(currentSearchCenterMarker);
        currentSearchCenterMarker = null;
    }
}

function handleMapClick(e) {
    if (isSelectingNewArea) {
        isSelectingNewArea = false;
        leafletMap.getContainer().style.cursor = ''; // إعادة المؤشر الافتراضي
        if (domElements.searchNewAreaText) domElements.searchNewAreaText.textContent = "بحث في منطقة أخرى";
        showToast("جاري البحث في المنطقة الجديدة...");
        fetchNearbyExchanges(e.latlng.lat, e.latlng.lng);
    }
}

function handleMapMouseMove() {
    if (isSelectingNewArea) {
        leafletMap.getContainer().style.cursor = 'crosshair'; // تغيير المؤشر إلى علامة زائد
    } else {
        leafletMap.getContainer().style.cursor = ''; // إعادة المؤشر الافتراضي
    }
}

async function fetchNearbyExchanges(lat, lon) {
    const radius = 5000; // 5 كيلومتر

    // مسح العلامات القديمة قبل جلب الجديدة
    clearMapMarkers();

    // إضافة علامة لمركز البحث الحالي
    currentSearchCenterMarker = L.marker([lat, lon]).addTo(leafletMap)
        .bindPopup('<b>مركز البحث الحالي</b>').openPopup();

    const query = `[out:json];node(around:${radius},${lat},${lon})["amenity"="bureau_de_change"];out;`;
    const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

    try {
        const res = await fetch(url);
        const data = await res.json();

        if (domElements.nearbyExchangesList) domElements.nearbyExchangesList.innerHTML = ""; // مسح القائمة الجانبية

        data.elements.forEach(el => {
            const name = el.tags['name:ar'] || el.tags.name || "مكتب صرافة";
            const dist = calculateDistance(lat, lon, el.lat, el.lon).toFixed(2);

            // إنشاء محتوى النافذة المنبثقة مع زر الاتجاهات
            const popupContent = `
                <div class="text-right font-sans">
                    <b class="text-slate-900 block mb-1">${name}</b>
                    <span class="text-[10px] text-cyan-600 font-bold"><i class="fa-solid fa-location-dot"></i> يبعد عنك ${dist} كم</span>
                    <div class="mt-3 border-t border-slate-100 pt-2">
                        <button onclick="window.openDirections(${el.lat}, ${el.lon})" 
                                class="bg-cyan-500 hover:bg-cyan-600 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg transition-all flex items-center gap-2 w-full justify-center">
                            <i class="fa-solid fa-diamond-turn-right"></i> الحصول على الاتجاهات
                        </button>
                    </div>
                </div>
            `;
            const marker = L.marker([el.lat, el.lon], { icon: exchangeIcon }).addTo(leafletMap);
            marker.bindPopup(popupContent);
            mapMarkers.push(marker);

            // إضافة المكتب إلى القائمة النصية الجانبية
            if (domElements.nearbyExchangesList) {
                const item = document.createElement('div');
                item.className = "p-3 bg-slate-900/40 border border-slate-800 rounded-xl hover:border-cyan-500/30 transition cursor-pointer group";
                item.innerHTML = `
                    <div class="flex justify-between items-start gap-2">
                        <div class="overflow-hidden">
                            <p class="text-xs font-bold text-white group-hover:text-cyan-400 transition-colors truncate">${name}</p>
                            <p class="text-[10px] text-slate-500 mt-1"><i class="fa-solid fa-location-dot"></i> يبعد ${dist} كم</p>
                        </div>
                    </div>
                `;
                item.onclick = () => {
                    leafletMap.setView([el.lat, el.lon], 16);
                    marker.openPopup();
                };
                domElements.nearbyExchangesList.appendChild(item);
            }
        });

        if (data.elements.length === 0) {
            showToast("لم يتم العثور على مكاتب صرافة قريبة جداً.");
            if (domElements.nearbyExchangesList) domElements.nearbyExchangesList.innerHTML = '<p class="text-xs text-slate-500 italic text-center py-10">لم يتم العثور على مكاتب قريبة</p>';
        } else {
            addApiLog(`✅ تم العثور على ${data.elements.length} مكتب صرافة.`);
        }
    } catch (err) {
        addApiLog("❌ فشل جلب بيانات المكاتب.");
    }
}

// وظيفة عالمية لفتح خرائط جوجل بالاتجاهات
window.openDirections = (lat, lon) => {
    // استخدام رابط Universal Link لفتح خرائط جوجل مباشرة
    const url = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lon}`;
    window.open(url, '_blank');
};

document.addEventListener('DOMContentLoaded', () => {
    // تغليف التهيئة بـ try-catch لضمان عمل التنقل حتى لو فشل الرسم البياني
    try {
        applyTranslations();
        // 1. بناء القوائم أولاً
        renderConverterOptions();
        // 2. تحميل الرسم بعد أول شاشة حتى لا يؤخر ظهور المحتوى الرئيسي.
        const scheduleChart = () => loadChart().catch(() => console.warn('تعذر تحميل الرسم البياني.'));
        if ('requestIdleCallback' in window) {
            window.requestIdleCallback(scheduleChart, { timeout: 2500 });
        } else {
            window.setTimeout(scheduleChart, 800);
        }
        // 3. تحديث واجهة المستخدم والحسابات
        updateUI();
        handleScrollToTopBottom();
        observeLatestArticles();

        // إضافة تأثير Parallax بسيط عند تحريك الماوس
        document.addEventListener('mousemove', (e) => {
            const moveX = (e.clientX - window.innerWidth / 2) * 0.01;
            const moveY = (e.clientY - window.innerHeight / 2) * 0.01;
            const blobs = document.querySelectorAll('.bg-blob');
            blobs.forEach((blob, index) => {
                const factor = (index + 1) * 0.5;
                blob.style.transform = `translate(${moveX * factor}px, ${moveY * factor}px)`;
            });
        });
    } catch (err) {
        console.error("⚠️ فشل في تهيئة بعض الخصائص البصرية:", err);
    }

    // --- أحداث مركز الإشعارات ---
    domElements.notificationsBell?.addEventListener('click', (e) => {
        e.stopPropagation();
        loadRecentArticles();
        domElements.notificationsDropdown?.classList.toggle('hidden');
        domElements.bellDot?.classList.add('hidden'); // إخفاء النقطة عند فتح القائمة
    });

    // إغلاق الإشعارات عند النقر في الخارج
    document.addEventListener('click', (e) => {
        if (!domElements.notificationsDropdown?.contains(e.target) && e.target !== domElements.notificationsBell) {
            domElements.notificationsDropdown?.classList.add('hidden');
        }
    });

    document.getElementById('clearNotifications')?.addEventListener('click', () => {
        if (domElements.notificationsList) {
            domElements.notificationsList.innerHTML = `<p class="text-[10px] text-slate-500 text-center py-6 italic">لا توجد إشعارات جديدة حالياً</p>`;
        }
        domElements.bellDot?.classList.add('hidden');
    });

    document.getElementById('enableNotificationsBtn')?.addEventListener('click', async () => {
        if (!('Notification' in window)) {
            showToast('متصفحك لا يدعم الإشعارات');
            return;
        }

        const permission = await Notification.requestPermission();
        const prompt = document.getElementById('notificationPrompt');
        if (prompt) prompt.classList.add('hidden');

        if (permission === 'granted') {
            showToast('تم تفعيل إشعارات سهم الذهب بنجاح ✅');
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('./sw.js').then(reg => initPushNotifications(reg)).catch(() => {});
            }
            triggerBrandNotification('سهم الذهب', 'تم تفعيل إشعارات أسعار الذهب والمقالات بنجاح', 'article');
        } else {
            showToast('تم رفض الإشعارات، يمكنك تفعيلها لاحقاً من إعدادات المتصفح');
        }
    });

    // إظهار القسم الرئيسي افتراضياً
    showSection('home');

    // --- أحداث نافذة المزيد للهواتف ---
    domElements.mobileMoreBtn?.addEventListener('click', () => {
        domElements.mobileMoreModal?.classList.remove('hidden');
        domElements.mobileMoreModal?.classList.add('flex');
    });

    domElements.closeMobileMoreModalBtn?.addEventListener('click', () => {
        domElements.mobileMoreModal?.classList.add('hidden');
        domElements.mobileMoreModal?.classList.remove('flex');
    });

    // تهيئة التبويبات
    document.querySelectorAll('.market-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => switchMarketTab(btn.dataset.marketTab));
    });

    document.getElementById('currencyQuoteToggle')?.addEventListener('click', () => {
        currencyListDisplayCurrency = currencyListDisplayCurrency === 'EGP' ? 'USD' : 'EGP';
        localStorage.setItem('currency_list_display_currency', currencyListDisplayCurrency);
        renderCurrencies();
    });

    // تسجيل الـ Service Worker وطلب إذن الإشعارات
    if ('serviceWorker' in navigator) {
        // استخدام المسار النسبي الصحيح للـ Service Worker
        navigator.serviceWorker.register('./sw.js')
            .then((registration) => {
                console.log('✅ Service Worker جاهز');
                initPushNotifications(registration);
            })
            .catch((error) => {
                console.error('❌ Service Worker registration failed:', error);
            });
    }

    setInterval(simulateMarket, 5000);
    // تحديث كل 5 دقائق (300,000ms) بدلاً من دقيقة واحدة لتوفير استهلاك الـ API
    setInterval(fetchApiPrices, 300000);

    // أحداث إضافية للواجهة
    // استخدام Debounce للبحث لتقليل العمليات الحسابية المتكررة أثناء الكتابة السريعة
    const debouncedRenderCurrencies = debounce(() => renderCurrencies());
    [domElements.searchInput, domElements.currencySearchInput].forEach((input) => {
        input?.addEventListener('input', () => {
            const otherInput = input === domElements.searchInput
                ? domElements.currencySearchInput
                : domElements.searchInput;
            if (otherInput && otherInput.value !== input.value) {
                otherInput.value = input.value;
            }
            debouncedRenderCurrencies();
        });
    });
    document.getElementById('amountInput')?.addEventListener('input', calculateConversion);
    document.getElementById('sourceCurrency')?.addEventListener('change', calculateConversion);
    document.getElementById('targetCurrency')?.addEventListener('change', calculateConversion);
    document.getElementById('amountInput')?.addEventListener('change', calculateConversion);

    // حدث التحديد التلقائي للموقع والدولة
    document.getElementById('autoDetectBtn')?.addEventListener('click', async () => {
        addApiLog("📍 جاري تحديد موقعك...");
        try {
            const res = await fetch('https://ipapi.co/json/');
            const data = await res.json();

            if (data.currency) {
                const detectedCurrency = data.currency;
                const select = domElements.displayCurrency;

                // إضافة العملة للقائمة إذا لم تكن موجودة
                const optionExists = Array.from(select.options).some(opt => opt.value === detectedCurrency);
                if (!optionExists) {
                    const newOpt = new Option(`عرض بـ (${detectedCurrency})`, detectedCurrency);
                    select.add(newOpt);
                }
                select.value = detectedCurrency;

                // تحديد اللغة بناءً على قائمة الدول العربية
                const arabCountries = ['EG', 'SA', 'AE', 'KW', 'QA', 'BH', 'OM', 'JO', 'LB', 'SY', 'IQ', 'MA', 'DZ', 'TN', 'LY', 'SD', 'YE', 'PS'];
                currentLang = arabCountries.includes(data.country_code) ? 'ar' : 'en';

                localStorage.setItem('site_lang', currentLang);
                applyTranslations();
                updateUI();

                showToast(`تم التحديد: ${data.country_name} (${detectedCurrency})`);
                addApiLog(`✅ تم تحديد الموقع: ${data.country_name}`);
            }
        } catch (error) {
            addApiLog("❌ فشل تحديد الموقع تلقائياً");
            showToast("عذراً، تعذر تحديد الموقع");
        }
    });

    // تحديث الواجهة عند تغيير عملة العرض يدوياً
    domElements.displayCurrency?.addEventListener('change', () => {
        updateUI();
    });

    // إغلاق مودال المقال
    document.getElementById('closeArticleModalBtn')?.addEventListener('click', () => domElements.articleModal.classList.add('hidden'));

    // ربط أزرار نافذة "المزيد" بالأقسام المناسبة
    const moreLinks = [
        { id: 'mobileMoreNearbyLink', section: 'nearby' },
{ id: 'mobileMoreArticlesLink', section: 'articles' },
        { id: 'mobileMoreFaqLink', section: 'faq' },
        { id: 'mobileMoreAboutLink', section: 'about' },
        { id: 'mobileMoreContactLink', section: 'contact' }
    ];

    moreLinks.forEach(item => {
        document.getElementById(item.id)?.addEventListener('click', () => {
            showSection(item.section);
            domElements.mobileMoreModal?.classList.add('hidden');
        });
    });

    // أحداث التنقل (Desktop & Mobile)
    const navMapping = [
        { id: 'homeLink', section: 'home' }, { id: 'mobileHomeLink', section: 'home' },
        { id: 'goldMarketsLink', section: 'gold' }, { id: 'mobileGoldLink', section: 'gold' },
        { id: 'currencyMarketsLink', section: 'currency' }, { id: 'mobileCurrencyLink', section: 'currency' },
        { id: 'nearbyLink', section: 'nearby' }, { id: 'mobileNearbyLink', section: 'nearby' },
        { id: 'articlesLink', section: 'articles' }, { id: 'mobileArticlesLink', section: 'articles' },
{ id: 'faqLink', section: 'faq' },
        { id: 'aboutLink', section: 'about' }, { id: 'mobileAboutLink', section: 'about' },
        { id: 'contactLink', section: 'contact' }, { id: 'mobileContactLink', section: 'contact' },
        { id: 'privacyLink', section: 'privacy' }
    ];

    navMapping.forEach(nav => {
        document.getElementById(nav.id)?.addEventListener('click', (e) => {
            e.preventDefault();
            showSection(nav.section);
        });
    });

    // تبديل اللغة
    document.getElementById('langToggle')?.addEventListener('click', window.toggleLanguage);

    // --- برمجة زر ضبط التنبيه ---
    domElements.setAlertBtn?.addEventListener('click', () => {
        const threshold = parseFloat(domElements.alertThreshold.value);
        const selectedSound = domElements.soundSelect.value;
        const selectedDirection = domElements.alertDirection.value; // جلب اتجاه التنبيه

        if (threshold > 0) {
            // طلب إذن الإشعارات برمجياً عند التفعيل لضمان عملها "حقيقياً"
            if (Notification.permission !== "granted") {
                Notification.requestPermission();
            }

            localStorage.setItem('goldPriceAlert', threshold);
            localStorage.setItem('selectedNotificationSound', selectedSound);
            localStorage.setItem('alertDirection', selectedDirection); // حفظ اتجاه التنبيه
            showToast(`تم ضبط التنبيه: ${selectedDirection === 'above' ? 'أعلى من' : 'أقل من'} $${threshold}`);
            addApiLog(`🎯 تم ضبط تنبيه السعر ${selectedDirection === 'above' ? 'أعلى من' : 'أقل من'} $${threshold}`);

            // تغيير شكل الزر ليوضح أن هناك تنبيهاً نشطاً (ذهبي)
            domElements.setAlertBtn.classList.remove('bg-cyan-500/10', 'text-cyan-400', 'border-cyan-500/20');
            domElements.setAlertBtn.classList.add('bg-amber-500/20', 'text-amber-400', 'border-amber-500/40');
        } else {
            showToast("يرجى إدخال سعر صحيح للتنبيه");
        }
    });

    // استعادة حالة التنبيه النشط عند فتح الصفحة (Persistence)
    const savedAlert = localStorage.getItem('goldPriceAlert');
    if (savedAlert && domElements.alertThreshold && domElements.setAlertBtn) {
        domElements.alertThreshold.value = savedAlert;
        domElements.setAlertBtn.classList.remove('bg-cyan-500/10', 'text-cyan-400', 'border-cyan-500/20');
        domElements.setAlertBtn.classList.add('bg-amber-500/20', 'text-amber-400', 'border-amber-500/40');
        if (localStorage.getItem('alertDirection')) {
            domElements.alertDirection.value = localStorage.getItem('alertDirection');
        }
    }

    // حدث زر "بحث في منطقة أخرى"
    domElements.searchNewAreaBtn?.addEventListener('click', () => {
        isSelectingNewArea = !isSelectingNewArea;
        if (isSelectingNewArea) {
            if (domElements.searchNewAreaText) domElements.searchNewAreaText.textContent = "انقر على الخريطة...";
            showToast("انقر على الخريطة لتحديد منطقة البحث الجديدة.");
        } else {
            if (domElements.searchNewAreaText) domElements.searchNewAreaText.textContent = "بحث في منطقة أخرى";
            leafletMap.getContainer().style.cursor = ''; // إعادة المؤشر الافتراضي
            showToast("تم إلغاء وضع البحث في منطقة أخرى.");
        }
    });

    // تحديث الخريطة
    document.getElementById('refreshMapBtn')?.addEventListener('click', () => {
        if (leafletMap) {
            leafletMap.remove(); // حذف كائن الخريطة القديم من الذاكرة
            leafletMap = null;
        }
        document.getElementById('map').innerHTML = "";
        if (domElements.nearbyExchangesList) domElements.nearbyExchangesList.innerHTML = '<p class="text-xs text-slate-500 italic text-center py-10">جاري البحث عن مكاتب قريبة...</p>';
        // إعادة تهيئة الخريطة والبحث عن المكاتب في الموقع الأولي
        initMap();
    });

    // ميزة طي القائمة الجانبية (Sidebar Toggle)
    const toggleSidebar = document.getElementById('toggleSidebar');
    const sidebar = document.getElementById('sidebar');
    const toggleIcon = document.getElementById('toggleIcon');

    toggleSidebar?.addEventListener('click', () => {
        sidebar.classList.toggle('md:w-72');
        sidebar.classList.toggle('md:w-20');
        toggleIcon.classList.toggle('fa-chevron-right');
        toggleIcon.classList.toggle('fa-chevron-left');
        document.querySelectorAll('.sidebar-text').forEach(el => {
            el.classList.toggle('hidden');
        });
    });
});

// وظيفة للتعامل مع زر التنقل للأعلى/للأسفل
function handleScrollToTopBottom() {
    if (!domElements.scrollToTopBottomBtn || !domElements.scrollIcon) return;

    const scrollThreshold = 200; // المسافة بالبكسل التي يجب أن ينزلها المستخدم لإظهار الزر
    const scrollTop = window.scrollY || document.documentElement.scrollTop;

    // إظهار أو إخفاء الزر
    if (scrollTop > scrollThreshold) {
        domElements.scrollToTopBottomBtn.classList.remove('hidden');
    } else {
        domElements.scrollToTopBottomBtn.classList.add('hidden');
    }
}

window.addEventListener('scroll', handleScrollToTopBottom, { passive: true });

const scrollBottomSentinel = document.getElementById('scrollBottomSentinel');
if (scrollBottomSentinel && 'IntersectionObserver' in window) {
    const scrollBottomObserver = new IntersectionObserver(([entry]) => {
        if (!entry || !domElements.scrollIcon) return;
        domElements.scrollIcon.classList.toggle('fa-arrow-up', entry.isIntersecting);
        domElements.scrollIcon.classList.toggle('fa-arrow-down', !entry.isIntersecting);
    }, { rootMargin: '0px 0px 200px 0px' });
    scrollBottomObserver.observe(scrollBottomSentinel);
} else {
    const updateScrollDirection = () => {
        if (!domElements.scrollIcon) return;
        const isNearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 200;
        domElements.scrollIcon.classList.toggle('fa-arrow-up', isNearBottom);
        domElements.scrollIcon.classList.toggle('fa-arrow-down', !isNearBottom);
    };
    window.addEventListener('scroll', updateScrollDirection, { passive: true });
    window.addEventListener('resize', updateScrollDirection);
    updateScrollDirection();
}

// إضافة مستمع لحدث النقر على الزر
domElements.scrollToTopBottomBtn?.addEventListener('click', () => {
    if (domElements.scrollIcon.classList.contains('fa-arrow-up')) {
        window.scrollTo({ top: 0, behavior: 'smooth' }); // الذهاب للأعلى
    } else {
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' }); // الذهاب للأسفل
    }
});

// تبديل اللغة
window.toggleLanguage = () => {
    currentLang = currentLang === 'ar' ? 'en' : 'ar';
    localStorage.setItem('site_lang', currentLang);
    applyTranslations();
    renderCurrencies();
};

// دالة لتحديث البيانات المهيكلة للمقال بشكل ديناميكي (SEO)
function updateArticleSchema(article) {
    let script = document.getElementById('dynamic-article-schema');
    if (!script) {
        script = document.createElement('script');
        script.id = 'dynamic-article-schema';
        script.type = 'application/ld+json';
        document.head.appendChild(script);
    }

    const schema = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        "headline": article.title,
        "image": {
            "@type": "ImageObject",
            "url": article.image || (window.location.origin + "/icon.png"),
            "creditText": "سهم الذهب",
            "license": "https://nexorastudio-eg.com/privacy",
            "copyrightNotice": "© 2026 سهم الذهب",
            "acquireLicensePage": "https://nexorastudio-eg.com/contact"
        },
        "datePublished": article.timestamp ? new Date(article.timestamp).toISOString() : new Date().toISOString(),
        "author": {
            "@type": "Organization",
            "name": "سهم الذهب"
        },
        "publisher": {
            "@type": "Organization",
            "name": "سهم الذهب",
            "logo": {
                "@type": "ImageObject",
                "url": window.location.origin + "/icon.png",
                "creditText": "سهم الذهب",
                "license": "https://nexorastudio-eg.com/privacy",
                "copyrightNotice": "© 2026 سهم الذهب",
                "acquireLicensePage": "https://nexorastudio-eg.com/contact"
            }
        },
        "description": article.summary || article.title
    };

    script.text = JSON.stringify(schema);
}

// تصدير الدوال للنافذة لتعمل مع onclick
let articlePromotionTimer;

function promotionIsActive(promotion) {
    const now = new Date();
    const today = promotionDateString(now);
    return (!promotion.startDate || today >= promotion.startDate)
        && (!promotion.endDate || today <= promotion.endDate);
}

function promotionDateString(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

function schedulePromotionUpdate(promotion, now = new Date()) {
    const nextMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    articlePromotionTimer = setTimeout(
        () => renderArticlePromotion(promotion),
        nextMidnight.getTime() - now.getTime()
    );
}

function renderArticlePromotion(promotion) {
    clearTimeout(articlePromotionTimer);
    const container = domElements.articleModalPromotion;
    container.replaceChildren();
    container.classList.add('hidden');

    if (!promotion || typeof promotion.business !== 'string' || !promotion.business.trim()) return;
    if (!promotionIsActive(promotion)) {
        if (promotion.startDate && promotionDateString(new Date()) < promotion.startDate) {
            schedulePromotionUpdate(promotion);
        }
        return;
    }

    let promotionUrl;
    try {
        promotionUrl = new URL(promotion.url);
        if (!['https:', 'http:'].includes(promotionUrl.protocol)) return;
    } catch {
        return;
    }

    const card = document.createElement('section');
    card.className = 'rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5 space-y-3';
    card.setAttribute('aria-label', 'ترويج تجاري');

    if (promotion.disclosure === true) {
        const disclosure = document.createElement('p');
        disclosure.className = 'text-xs font-bold text-amber-300';
        disclosure.textContent = 'إعلان / رابط تسويق بالعمولة';
        card.appendChild(disclosure);
    }

    const business = document.createElement('h3');
    business.className = 'text-lg font-bold text-white';
    business.textContent = promotion.business.trim();
    card.appendChild(business);

    if (typeof promotion.description === 'string' && promotion.description.trim()) {
        const description = document.createElement('p');
        description.className = 'text-sm text-slate-300';
        description.textContent = promotion.description.trim();
        card.appendChild(description);
    }

    if (typeof promotion.image === 'string' && promotion.image.trim()) {
        try {
            const imageUrl = new URL(promotion.image);
            if (['https:', 'http:'].includes(imageUrl.protocol)) {
                const image = document.createElement('img');
                image.src = imageUrl.href;
                image.alt = promotion.business.trim();
                image.loading = 'lazy';
                image.className = 'max-h-64 w-full rounded-xl object-cover';
                card.appendChild(image);
            }
        } catch {
            // Invalid optional image URLs are omitted; the promotion link remains usable.
        }
    }

    const link = document.createElement('a');
    link.href = promotionUrl.href;
    link.target = '_blank';
    link.rel = 'sponsored nofollow noopener noreferrer';
    link.className = 'inline-flex rounded-xl bg-amber-500 px-5 py-3 font-bold text-slate-950 hover:bg-amber-400';
    link.textContent = typeof promotion.buttonText === 'string' && promotion.buttonText.trim()
        ? promotion.buttonText.trim()
        : 'زيارة المتجر';
    card.appendChild(link);

    container.appendChild(card);
    container.classList.remove('hidden');
    schedulePromotionUpdate(promotion);
}

window.openArticleModal = (id) => {
    const art = allArticlesData[id];
    if (art) {
        domElements.articleModalTitle.textContent = art.title;
        const articleImage = resolveArticleImage(art);
        domElements.articleModalImage.src = articleImage;
        domElements.articleModalImage.alt = art.title || 'صورة المقال';
        domElements.articleModalImage.onerror = () => {
            domElements.articleModalImage.onerror = null;
            domElements.articleModalImage.src = `${window.location.origin}/icon.png`;
        };
        domElements.articleModalDate.textContent = formatArticleDate(art.timestamp);
        domElements.articleModalContent.innerHTML = art.content;
        renderArticlePromotion(art.promotion);
        domElements.articleModal.classList.remove('hidden');

        // تحديث البيانات المهيكلة (JSON-LD) فور فتح المقال
        updateArticleSchema(art);
    }
};
