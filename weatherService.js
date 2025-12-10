// weatherService.js

// Уніфікована структура даних:
// {
//   timestamp: number (epoch),
//   time: string ("HH:mm:ss"),
//   temp: number (C),
//   humidity: number (%),
//   pressure: number (hPa/mb),
//   windSpeed: number (km/h),
//   precip: number (mm)
// }

function normalizeWeatherDotCom(observations) {
    if (!observations) return [];
    return observations.map(obs => ({
        timestamp: obs.epoch,
        time: obs.obsTimeLocal.split(' ')[1], // "2017-10-19 00:28:00" -> "00:28:00"
        temp: obs.metric ? obs.metric.tempAvg : null,
        humidity: obs.humidityAvg,
        pressure: obs.metric ? obs.metric.pressureMax : null,
        windSpeed: obs.metric ? obs.metric.windspeedAvg : null,
        precip: obs.metric ? obs.metric.precipTotal : 0
    })).filter(item => item.temp !== null);
}

function normalizeAerisApi(periods) {
    if (!periods) return [];
    return periods.map(p => {
        const ob = p.ob;
        // ISO format: "2025-11-25T00:04:00+02:00" -> extract time
        const timePart = ob.dateTimeISO.split('T')[1].split('+')[0]; 
        
        return {
            timestamp: ob.timestamp,
            time: timePart,
            temp: ob.tempC,
            humidity: ob.humidity,
            pressure: ob.pressureMB,
            windSpeed: ob.windSpeedKPH, // Aeris дає KPH, Weather.com metric теж зазвичай KPH
            precip: ob.precipMM || 0
        };
    });
}

// Розрахунок статистики на основі вже нормалізованих даних
function calculateDailyStats(normalizedData) {
    if (!normalizedData || normalizedData.length === 0) {
        return null;
    }

    let minTemp = Infinity;
    let maxTemp = -Infinity;
    let sumTemp = 0;
    let count = 0;

    normalizedData.forEach(item => {
        const temp = item.temp;
        if (temp !== null && temp !== undefined) {
            if (temp < minTemp) minTemp = temp;
            if (temp > maxTemp) maxTemp = temp;
            sumTemp += temp;
            count++;
        }
    });

    if (count === 0) return null;

    return {
        minTemp: minTemp,
        maxTemp: maxTemp,
        avgTemp: parseFloat((sumTemp / count).toFixed(1))
    };
}

module.exports = { normalizeWeatherDotCom, normalizeAerisApi, calculateDailyStats };