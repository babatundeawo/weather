# Harmattan

Live weather and a 5-day forecast for any city. Installs on your phone like an app and still shows the last forecast when you are offline.

[Live site](https://babatundeawo.github.io/weather/) · [Report an issue](https://github.com/babatundeawo/weather/issues)

## About

Harmattan reads current conditions, a 5-day forecast and city search from the OpenWeather API. The page colour follows the sky: clear, cloudy, rain, storm, snow, mist, day or night.

## Features

- Current temperature, feels-like, humidity, wind, pressure, sunrise, sunset and visibility
- 5-day forecast with daily range and chance of rain
- City search, "use my location", and saved cities kept on your device
- °C or °F, light or dark theme
- Installable on Android and iPhone, with an offline page and the last forecast kept for each place

## How to use it

Search for a city, or tap the location button. Tap **Save city** to keep it. On Android Chrome tap **Install**. On iPhone Safari tap Share, then Add to Home Screen.

## Tech stack

Plain HTML, CSS and JavaScript with no build step and no dependencies. Deployed to GitHub Pages with GitHub Actions. Weather data from [OpenWeather](https://openweathermap.org/). Icons are drawn in SVG for this project. Text uses your device's system font.

## Project structure

```
index.html            the app page
styles.css, app.js    look and behaviour
theme.js              applies the saved theme before first paint
config.js             weather key, filled in during deployment
sw.js                 offline support and update flow
manifest.webmanifest  install details
offline.html, 404.html
icons/                app icons and social image
.github/workflows/    deployment
docs/                 deployment guide
```

## Security

The OpenWeather key is added at deploy time and, like any key used in a browser, can be seen by visitors. See [SECURITY.md](SECURITY.md).
