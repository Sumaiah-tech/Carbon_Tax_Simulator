# Carbon Tax Policy Simulator

An interactive React-based web application that simulates the impact of carbon taxes on CO₂ emissions using real-world data.

---

## Features

* Interactive data visualization using Recharts
* Real-world CO₂ dataset integration (`cleaned_co2_data.csv`)
* Carbon tax simulation with adjustable rates
* Sector-wise emission breakdown (Coal, Oil, Gas)
* Emission reduction and government revenue analysis
* Historical data trends visualization

---

## How It Works

The simulator uses an **elasticity-based model**:

* Different sectors (Coal, Oil, Gas) respond differently to carbon tax
* Emissions reduce based on tax rate and sector elasticity
* Government revenue is calculated from taxed emissions

---

## Tech Stack

* **Frontend:** React.js
* **Charts:** Recharts
* **Language:** JavaScript (ES6+)
* **Data Source:** CSV file (`cleaned_co2_data.csv`)

---

## Project Structure

```
carbon-simulator/
│
├── public/
│   ├── index.html
│   └── cleaned_co2_data.csv   ← IMPORTANT
│
├── src/
│   ├── App.jsx
│   └── index.js
│
├── package.json
├── README.md
└── requirements.txt
```

---

## Setup Instructions

### Clone the repository

```
git clone https://github.com/your-username/carbon-simulator.git
cd carbon-simulator
```

### Install dependencies

```
npm install
```

### Run the project

```
npm start
```

App runs at:

```
http://localhost:3000
```

---

## Important Note

Make sure this file exists:

```
public/cleaned_co2_data.csv
```

Otherwise, the app will show a dataset loading error.

---

## Key Functionalities

* Select country and year
* Adjust carbon tax using slider
* View:

  * Emissions before vs after tax
  * Revenue generated
  * Sector-wise impact
  * Historical emission trends

---

## Common Errors & Fixes

### Dataset not loading

Place CSV file inside:

```
public/
```

---

### createRoot error

```
npm install react@latest react-dom@latest
```

---

## Future Improvements

* Add more datasets
* Improve UI/UX
* Add export/report feature
* Deploy online

---
