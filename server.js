const express = require('express');
const axios = require('axios');
const { normalizeWeatherDotCom, normalizeAerisApi, calculateDailyStats } = require('./weatherService');

const app = express();
const PORT = 3000;

app.use(express.static('public'));

// КОНФІГУРАЦІЯ
// Weather.com (Old)
const W_API_KEY = '6532d6454b8aa370768e63d6ba5a832e';
const STATION_ID = 'IKIEVOBL6';

// Aeris API (New)
const A_CLIENT_ID = 'wgE96YE3scTQLKjnqiMsv';
const A_CLIENT_SECRET = 'xNXIFQQtESG7YLIbSOb5eHLrt2DwtBCU8519KhSj';

const cache = {};

// Дата перемикання API: 9 січня 2025 року
const SWITCH_DATE_INT = 20250109; 

app.get('/api/history', async (req, res) => {
    const dateStr = req.query.date; // YYYYMMDD

    if (!dateStr) {
        return res.status(400).json({ error: 'Date parameter is required (YYYYMMDD)' });
    }

    // 1. Перевірка кешу
    if (cache[dateStr]) {
        console.log(`Serving from cache for ${dateStr}`);
        return res.json(cache[dateStr]);
    }

    const dateInt = parseInt(dateStr, 10);
    let normalizedData = [];

    try {
        // 2. Вибір API
        if (dateInt >= SWITCH_DATE_INT) {
            // --- AERIS API ---
            console.log(`Fetching from Aeris API for ${dateStr}`);
            // Форматуємо дату з YYYYMMDD в YYYY-MM-DD для Aeris
            const yyyy = dateStr.substring(0, 4);
            const mm = dateStr.substring(4, 6);
            const dd = dateStr.substring(6, 8);
            const fromDate = `${yyyy}-${mm}-${dd}`;
            
            // Для Aeris "to" має бути наступним днем або тим самим
            // Беремо той самий день, Aeris повертає архів за діапазон
            // Щоб отримати повну добу, краще вказати from і to однаковими, або to = наступний день.
            
            const url = `https://api.aerisapi.com/observations/archive/pws_ikievobl6?filter=calcprecip,precise,metar;pws;madis;ausbom,allownowksy&from=${fromDate}&to=${fromDate}&sort=dt:1&plimit=9999&client_id=${A_CLIENT_ID}&client_secret=${A_CLIENT_SECRET}`;
            
            const response = await axios.get(url);
            
            if (response.data.success && response.data.response && response.data.response.periods) {
                normalizedData = normalizeAerisApi(response.data.response.periods);
            } else {
                throw new Error('Aeris API returned no data or error');
            }

        } else {
            // --- WEATHER.COM API ---
            console.log(`Fetching from Weather.com API for ${dateStr}`);
            const url = `https://api.weather.com/v2/pws/history/all?stationId=${STATION_ID}&format=json&units=m&date=${dateStr}&numericPrecision=decimal&apiKey=${W_API_KEY}`;
            
            const response = await axios.get(url);
            if (response.data && response.data.observations) {
                normalizedData = normalizeWeatherDotCom(response.data.observations);
            } else {
                // Weather.com іноді повертає порожній масив або помилку, якщо даних немає
                normalizedData = [];
            }
        }

        // 3. Розрахунок статистики
        const stats = calculateDailyStats(normalizedData);

        const result = {
            date: dateStr,
            source: dateInt >= SWITCH_DATE_INT ? 'AerisAPI' : 'Weather.com',
            stats: stats,
            data: normalizedData // Віддаємо вже уніфіковані дані
        };

        // 4. Збереження в кеш
        if (normalizedData.length > 0) {
            cache[dateStr] = result;
        }

        res.json(result);

    } catch (error) {
        console.error('Error fetching data:', error.message);
        // Не падаємо повністю, якщо даних немає, повертаємо пустий результат
        res.json({ date: dateStr, stats: null, data: [], error: error.message });
    }
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});