// WeatherAPI.com Configuration
// Replace 'YOUR_KEY_HERE' with your real API key from weatherapi.com
const API_KEY = "YOUR_KEY_HERE"; 
const BASE_URL = "https://api.weatherapi.com/v1/forecast.json";

// Mapping of English day names to Uzbek names
const UZBEK_DAYS = {
    "Monday": "Dushanba",
    "Tuesday": "Seshanba",
    "Wednesday": "Chorshanba",
    "Thursday": "Payshanba",
    "Friday": "Juma",
    "Saturday": "Shanba",
    "Sunday": "Yakshanba"
};

// Simple flat mapping of WeatherAPI condition codes to translation and body background classes
// Covering major categories (Sunny/Clear, Cloudy/Overcast, Rainy/Drizzle, Snowy/Sleet/Ice)
function getUzbekConditionAndTheme(code, text) {
    // Default fallback values
    let uzbekText = text; 
    let themeClass = "bg-default";

    if (code === 1000) {
        uzbekText = "Musaffo osmon";
        themeClass = "bg-sunny";
    } else if ([1003, 1006, 1009, 1030, 1135, 1147].includes(code)) {
        uzbekText = "Bulutli / Tumon";
        themeClass = "bg-cloudy";
    } else if ([1063, 1150, 1153, 1180, 1183, 1186, 1189, 1192, 1195, 1240, 1243, 1246, 1273, 1276].includes(code)) {
        uzbekText = "Yog'ingarchilik (Yomg'ir)";
        themeClass = "bg-rainy";
    } else if ([1066, 1069, 1072, 1114, 1117, 1210, 1213, 1216, 1219, 1222, 1225, 1255, 1258, 1279, 1282].includes(code)) {
        uzbekText = "Qor / Izg'irin";
        themeClass = "bg-snowy";
    }

    return { uzbekText, themeClass };
}

// DOM Elements
const cityInput = document.getElementById("city-input");
const searchBtn = document.getElementById("search-btn");
const geoBtn = document.getElementById("geo-btn");
const errorMessage = document.getElementById("error-message");
const loadingIndicator = document.getElementById("loading");
const weatherDashboard = document.getElementById("weather-dashboard");

// Attach Event Listeners
searchBtn.addEventListener("click", () => {
    const query = cityInput.value.trim();
    if (query) fetchWeatherData(query);
});

cityInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        const query = cityInput.value.trim();
        if (query) fetchWeatherData(query);
    }
});

geoBtn.addEventListener("click", handleGeolocation);

/**
 * Grabs the user's current device latitude and longitude coordinates.
 */
function handleGeolocation() {
    if (navigator.geolocation) {
        showLoading(true);
        clearError();
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const query = `${position.coords.latitude},${position.coords.longitude}`;
                fetchWeatherData(query);
            },
            () => {
                showError("Joylashuvni aniqlashga ruxsat berilmadi yoki xatolik yuz berdi.");
                showLoading(false);
            }
        );
    } else {
        showError("Sizning brauzeringiz geografik joylashuvni aniqlashni qo'llab-quvvatlamaydi.");
    }
}

/**
 * Orchestrates requesting 5 days of forecast history/data from WeatherAPI.
 * @param {string} query - City name or lat,lng coordinates string.
 */
async function fetchWeatherData(query) {
    showLoading(true);
    clearError();
    
    // Safety fallback logic if the developer forgot to input their token.
    if (API_KEY === "YOUR_KEY_HERE" || !API_KEY) {
        showError("Xatolik: API kaliti kiritilmagan. Iltimos, script.js faylini tekshiring.");
        showLoading(false);
        return;
    }

    try {
        // Requesting 5 days ensures we get plenty of prospective cards
        const url = `${BASE_URL}?key=${API_KEY}&q=${encodeURIComponent(query)}&days=5&aqi=no&alerts=no`;
        const response = await fetch(url);
        
        if (!response.ok) {
            if (response.status === 400) {
                throw new Error("Shahar topilmadi. Iltimos nomini to'g'ri kiriting.");
            } else {
                throw new Error("Server bilan bog'lanishda xatolik yuz berdi.");
            }
        }
        
        const data = await response.json();
        updateUI(data);
    } catch (error) {
        showError(error.message || "Internet aloqasi mavjud emas yoki kutilmagan xatolik.");
        weatherDashboard.classList.add("hidden");
    } finally {
        showLoading(false);
    }
}

/**
 * Parses payload responses safely and populates structural components.
 * @param {Object} data - Processed JSON return object from API.
 */
function updateUI(data) {
    // 1. Current Weather Processing
    const current = data.current;
    const location = data.location;
    const conditionMeta = getUzbekConditionAndTheme(current.condition.code, current.condition.text);

    // Update dynamic background styling directly to body elements
    document.body.className = conditionMeta.themeClass;

    document.getElementById("location-name").textContent = `${location.name}, ${location.country}`;
    document.getElementById("temperature").textContent = `${Math.round(current.temp_c)}°C`;
    document.getElementById("weather-desc").textContent = conditionMeta.uzbekText;
    document.getElementById("weather-icon").src = `https:${current.condition.icon}`;
    document.getElementById("feels-like").textContent = `${Math.round(current.feelslike_c)}°C`;
    document.getElementById("humidity").textContent = `${current.humidity}%`;
    document.getElementById("wind-speed").textContent = `${current.wind_kph} km/soat`;

    // 2. Forecast Cards Dynamic Parsing Loop
    const forecastContainer = document.getElementById("forecast-container");
    forecastContainer.innerHTML = ""; // Empty previous elements safely

    const forecastDays = data.forecast.forecastday;
    forecastDays.forEach(dayData => {
        // Find English weekday using Javascript Date API mechanics
        const dateObj = new Date(dayData.date);
        const englishDay = dateObj.toLocaleDateString("en-US", { weekday: 'long' });
        const uzbekDay = UZBEK_DAYS[englishDay] || englishDay;

        // Build HTML component
        const card = document.createElement("div");
        card.classList.add("forecast-card");
        card.innerHTML = `
            <div class="day">${uzbekDay}</div>
            <img src="https:${dayData.day.condition.icon}" alt="Ob-havo">
            <div class="temps">
                <span class="max-temp">${Math.round(dayData.day.maxtemp_c)}°</span>
                <span class="min-temp">${Math.round(dayData.day.mintemp_c)}°</span>
            </div>
        `;
        forecastContainer.appendChild(card);
    });

    // Reveal container grid dashboard safely
    weatherDashboard.classList.remove("hidden");
}

function showError(msg) {
    errorMessage.textContent = msg;
    errorMessage.classList.remove("hidden");
}

function clearError() {
    errorMessage.textContent = "";
    errorMessage.classList.add("hidden");
}

function showLoading(isLoading) {
    if (isLoading) {
        loadingIndicator.classList.remove("hidden");
    } else {
        loadingIndicator.classList.add("hidden");
    }
}
