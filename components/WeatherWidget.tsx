import React, { useState, useEffect } from 'react';
import { RiCloudLine, RiRainyLine, RiSunLine, RiWindyLine, RiDropLine, RiErrorWarningLine } from '@remixicon/react';
import { Skeleton } from './ui/skeleton';

interface WeatherData {
    temperature: number;
    humidity: number;
    windSpeed: number;
    condition: string;
}

const WeatherWidget: React.FC = () => {
    const [weather, setWeather] = useState<WeatherData | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [loading, setLoading] = useState<boolean>(true);

    useEffect(() => {
        const fetchWeather = async () => {
            try {
                // Try fetching from the local weather station
                const response = await fetch('http://ct-wea1/api/weather', {
                    // Short timeout since it's local
                    signal: AbortSignal.timeout(3000)
                });
                
                if (!response.ok) {
                    throw new Error('Station unavailable');
                }
                
                const data = await response.json();
                
                // Map the data - handle potentially different formats from generic weather stations
                setWeather({
                    temperature: data.temperature ?? data.temp ?? data.temp_c ?? 0,
                    humidity: data.humidity ?? data.hum ?? 0,
                    windSpeed: data.windSpeed ?? data.wind_speed ?? data.wind ?? 0,
                    condition: data.condition ?? data.weather ?? 'Clear'
                });
                setError(null);
            } catch (err) {
                console.warn("Failed to fetch from ct-wea1, falling back to Open-Meteo:", err);
                try {
                    const fallbackRes = await fetch('https://api.open-meteo.com/v1/forecast?latitude=-43.5321&longitude=172.6362&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m');
                    if (!fallbackRes.ok) throw new Error('Fallback API unavailable');
                    const fallbackData = await fallbackRes.json();
                    const cur = fallbackData.current;
                    
                    // Simple weather code mapping for widget
                    let condition = 'Clear';
                    if (cur.weather_code > 50) condition = 'Rain';
                    if (cur.weather_code > 70) condition = 'Snow';
                    if (cur.weather_code > 90) condition = 'Storm';
                    if (cur.weather_code > 0 && cur.weather_code < 40) condition = 'Cloudy';

                    setWeather({
                        temperature: cur.temperature_2m,
                        humidity: cur.relative_humidity_2m,
                        windSpeed: cur.wind_speed_10m,
                        condition: condition
                    });
                    setError(null);
                } catch (fallbackErr) {
                    console.error("Fallback also failed:", fallbackErr);
                    setError('Station Offline');
                }
            } finally {
                setLoading(false);
            }
        };

        fetchWeather();
        // Refresh every 5 minutes
        const interval = setInterval(fetchWeather, 5 * 60 * 1000);
        return () => clearInterval(interval);
    }, []);

    if (loading) {
        return (
            <div className="bg-card border border-border rounded-xl p-4 h-[120px] flex flex-col justify-between">
                <div className="flex items-center justify-between">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-12" />
                </div>
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <Skeleton className="h-10 w-10 rounded-full" />
                        <div className="space-y-1.5">
                            <Skeleton className="h-7 w-16" />
                            <Skeleton className="h-3 w-14" />
                        </div>
                    </div>
                    <div className="space-y-1.5">
                        <Skeleton className="h-3 w-10 ml-auto" />
                        <Skeleton className="h-3 w-14 ml-auto" />
                    </div>
                </div>
            </div>
        );
    }

    if (error || !weather) {
        return (
            <div className="bg-card border border-border rounded-xl p-4 flex items-center justify-center h-[120px] text-muted-foreground">
                <RiErrorWarningLine className="w-5 h-5 mr-2 text-amber-500" />
                <span>{error || 'Weather Unavailable'}</span>
            </div>
        );
    }

    // Determine icon based on condition
    let WeatherIcon = RiSunLine;
    const cond = weather.condition.toLowerCase();
    if (cond.includes('rain')) WeatherIcon = RiRainyLine;
    else if (cond.includes('cloud')) WeatherIcon = RiCloudLine;
    else if (cond.includes('wind')) WeatherIcon = RiWindyLine;

    return (
        <div className="bg-card text-card-foreground border border-border rounded-xl p-4 shadow-sm backdrop-blur-sm">
            <div className="flex items-center justify-between mb-2">
                <h3 className="text-sm font-bold text-muted-foreground flex items-center">
                    <RiCloudLine className="w-4 h-4 mr-2" />
                    Local Weather
                </h3>
                <span className="text-xs text-muted-foreground">ct-wea1</span>
            </div>
            
            <div className="flex items-center justify-between">
                <div className="flex items-center">
                    <WeatherIcon className="w-10 h-10 text-sky-400 mr-3" />
                    <div>
                        <div className="text-3xl font-black text-foreground">{weather.temperature.toFixed(1)}°</div>
                        <div className="text-xs text-muted-foreground capitalize">{weather.condition}</div>
                    </div>
                </div>
                
                <div className="space-y-1 text-right">
                    <div className="text-xs text-muted-foreground flex items-center justify-end">
                        <RiDropLine className="w-3 h-3 mr-1 text-blue-400" />
                        {weather.humidity}%
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center justify-end">
                        <RiWindyLine className="w-3 h-3 mr-1 text-teal-400" />
                        {weather.windSpeed} km/h
                    </div>
                </div>
            </div>
        </div>
    );
};

export default WeatherWidget;
