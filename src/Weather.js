import React, { useState } from 'react';
import './Weather.css';

function getDayName(dateStr, locale = "en-US") {
  return new Date(dateStr).toLocaleDateString(locale, { weekday: 'short' });
}

function getWeatherIcon(code, isDay) {
  if ([1].includes(code)) return isDay ? '☀️' : '🌑';
  if ([2,3].includes(code)) return '🌤️';
  if ([45,48,51,53,55,56,57].includes(code)) return '🌫️';
  if ([61,63,65,80,81,82].includes(code)) return '🌧️';
  if ([71,73,75,77,85,86].includes(code)) return '❄️';
  if ([95,96,99].includes(code)) return '⛈️';
  return '☁️';
}

function formatDate(dateStr) {
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
  return new Date(dateStr).toLocaleDateString('en-US', options);
}

const Weather = () => {
  const [city, setCity] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [current, setCurrent] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function fetchCoordinates(city) {
    const response = await fetch(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}`
    );
    const data = await response.json();
    if (!data.results || data.results.length === 0) throw new Error('City not found');
    const location = data.results[0];
    setDisplayName(`${location.name} - ${location.admin1 || ''} ${location.country ? '- ' + location.country : ''}`);
    return { lat: location.latitude, lon: location.longitude };
  }

  async function fetchWeather(lat, lon) {
    const resp = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
      `&current_weather=true&daily=temperature_2m_max,temperature_2m_min,weathercode&forecast_days=5&timezone=auto`
    );
    const data = await resp.json();

    const cur = data.current_weather;
    const daily = data.daily;
    const upcoming = [];
    for (let i = 0; i < daily.time.length; i++) {
      upcoming.push({
        date: daily.time[i],
        temp_min: daily.temperature_2m_min[i],
        temp_max: daily.temperature_2m_max[i],
        code: daily.weathercode[i]
      });
    }
    return { current: cur, forecast: upcoming.slice(0, 5) };
  }

  async function handleSearch(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    setCurrent(null);
    setForecast([]);
    try {
      const { lat, lon } = await fetchCoordinates(city);
      const { current, forecast } = await fetchWeather(lat, lon);
      setCurrent(current);
      setForecast(forecast);
    } catch (err) {
      setError(err.message || "Error fetching data");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="weather-bg">
      <div className="weather-maincard">
        {/* Left side */}
        <div className="weather-left">
          <div className="weather-date">
            <h2>{current ? getDayName(current.time, "en-US") : getDayName(new Date())}</h2>
            <span>{current ? formatDate(current.time) : formatDate(new Date())}</span>
            <div className="weather-loc">{displayName}</div>
          </div>
          <div className="weather-imgbox">
            <span className="weather-icon" role="img" aria-label="icon">
              {current && getWeatherIcon(current.weathercode, current.is_day)}
            </span>
          </div>
          <div className="weather-bigtemp">
            {current && typeof current.temperature === "number" && <>{current.temperature}<span>ºC</span></>}
          </div>
          <div className="weather-desc">
            {current && (
              getWeatherIcon(current.weathercode, current.is_day) === '☀️' ? 'Sunny' :
                getWeatherIcon(current.weathercode) === '🌧️' ? 'Rain Showers' :
                  getWeatherIcon(current.weathercode) === '🌫️' ? 'Foggy' :
                    getWeatherIcon(current.weathercode) === '⛈️' ? 'Stormy' :
                      'Cloudy or Overcast'
            )}
          </div>
        </div>

        {/* Right side */}
        <div className="weather-right">
          <div className="weather-details-row">
            <div>
              <span className="detail-title">🌬️ Wind</span>
              <span className="detail-value">
                {current && typeof current.windspeed === "number" ? (current.windspeed + " m/s") : "--"}
              </span>
            </div>
          </div>
          <div className="weather-forecast-row">
            {forecast.map(day => (
              <div className="weather-forecast-card" key={day.date}>
                <span className="forecast-day">{getDayName(day.date).slice(0, 3)}</span>
                <div className="forecast-temps">
                  <span>{Math.round(day.temp_min)}°</span> / <span>{Math.round(day.temp_max)}°</span>
                </div>
                <span className="forecast-icon">{getWeatherIcon(day.code, 1)}</span>
              </div>
            ))}
          </div>
          <form onSubmit={handleSearch} className="weather-searchbox">
            <input
              value={city}
              onChange={e => setCity(e.target.value)}
              type="text"
              placeholder="Enter city name"
              className="weather-search"
            />
            <button disabled={loading} className="weather-searchbtn" type="submit">
              {loading ? "..." : "Search"}
            </button>
          </form>
          {error && <div className="weather-error">{error}</div>}
        </div>
      </div>
    </div>
  );
};

export default Weather;
