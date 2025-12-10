const { calculateDailyStats, normalizeWeatherDotCom, normalizeAerisApi } = require('./weatherService');

describe('Weather Service Module', () => {
    
    // Тест нормалізації старого API
    test('normalizeWeatherDotCom should convert raw data correctly', () => {
        const raw = [{
            epoch: 1508362080,
            obsTimeLocal: "2017-10-19 00:28:00",
            humidityAvg: 96,
            metric: { tempAvg: 10, pressureMax: 1000, windspeedAvg: 5, precipTotal: 0 }
        }];
        
        const normalized = normalizeWeatherDotCom(raw);
        expect(normalized[0].time).toBe("00:28:00");
        expect(normalized[0].temp).toBe(10);
        expect(normalized[0].windSpeed).toBe(5);
    });

    // Тест нормалізації нового API
    test('normalizeAerisApi should convert raw data correctly', () => {
        const raw = [{
            ob: {
                timestamp: 1764021840,
                dateTimeISO: "2025-11-25T00:04:00+02:00",
                tempC: 4.1,
                humidity: 94,
                pressureMB: 1017,
                windSpeedKPH: 0,
                precipMM: 0
            }
        }];

        const normalized = normalizeAerisApi(raw);
        expect(normalized[0].time).toBe("00:04:00");
        expect(normalized[0].temp).toBe(4.1);
        expect(normalized[0].pressure).toBe(1017);
    });

    // Тест статистики
    test('calculateDailyStats should work with normalized data', () => {
        const data = [
            { temp: 10 },
            { temp: 20 },
            { temp: 30 }
        ];

        const result = calculateDailyStats(data);

        expect(result).not.toBeNull();
        expect(result.minTemp).toBe(10);
        expect(result.maxTemp).toBe(30);
        expect(result.avgTemp).toBe(20.0);
    });
});