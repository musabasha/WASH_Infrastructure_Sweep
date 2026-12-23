# WASH Infrastructure Sweep – Borno & Yobe dashboard

An interactive dashboard of the WASH Infrastructure Sweep. The sweep mapped **16,125 water points, latrines and sites without either** across 14 LGAs of Borno and Yobe States, Nigeria, between May 2025 and April 2026.

**Live dashboard:** https://musabasha.github.io/WASH_Infrastructure_Sweep/ (works once GitHub Pages is switched on, see below)

## What it shows
- **Headline figures:** water points mapped, the share of boreholes and taps not functional, latrine stalls and their functionality, handwashing coverage, caretaker coverage, and sites with no water point or latrine.
- **Facility map:** every water point or latrine with GPS, coloured fully, partially or not functional.
- **Water points:** functionality by source type and by LGA, plus management and access (caretaker, disability access, payment, latrine within 15 m) and dry-season pumping hours.
- **Sanitation:** latrine stall functionality by LGA, plus safety, dignity and hygiene standards (handwashing, gender marking, locks, lighting, cleanliness, disability access).
- **Location:** functionality in communities, IDP camps, schools, health facilities and other public places.
- **LGA summary table:** sortable, with a CSV download.

Every chart responds to the **State, LGA and Location** filters, and hovering over any bar shows the counts behind it.

## Turn on the live site (one time)
1. Go to the repository's **Settings → Pages**.
2. Under *Build and deployment*, set **Source** to *Deploy from a branch*, choose branch **main** and folder **/ (root)**, then click **Save**.
3. After a minute the dashboard is live at the address above.

To view it offline instead, download the repository and open `index.html` in a browser. The basemap needs an internet connection; everything else works offline.

## Data & method
- **Source:** two KoboToolbox rounds of the *WASH Infrastructure Assessment*. Round 1 (May–Aug 2025) covered Potiskum, Bade, Jakusko, Shani, Bama and Konduga. Round 2 (Aug 2025–Apr 2026) covered Nguru, Hawul, Nangere, Karasuwa, Ngala, Mafa and Dikwa. Both were cleaned and aligned to the deployed XLSForm.
- **Cleaning:** 77 duplicate submissions were removed (4 exact, 73 probable). Latrine counts above the number of stalls in the block were blanked, and so were GPS points outside Borno and Yobe.
- **Definitions:**
  - *Boreholes & taps* means hand pumps, motorised and solar boreholes, and piped or tap stands.
  - *Not functional* means under construction, not working or unusable.
  - Latrine stalls are counted per latrine in a block. When a block is not functional but the number of broken stalls is missing, all its stalls count as not functional.
- **Privacy:** `data/wash_sweep.js` holds facility-level fields only. Key-informant details, enumerator IDs, device IDs, free-text comments and photos are left out, and coordinates are rounded to 4 decimals (about 10 m).
- **Caveats:**
  - Kwaya Kusar has one record and is probably a mis-selected LGA.
  - Bars based on fewer than 10 facilities are drawn faded.
  - Population was not collected, so users per facility cannot be calculated.

## Files
| Path | What it is |
|---|---|
| `index.html` | Dashboard page |
| `assets/app.js` | Filtering, charts, map and table (plain JavaScript, no build step) |
| `assets/style.css` | Styles, with light and dark themes |
| `assets/vendor/leaflet/` | Leaflet 1.9.4 map library (BSD-2-Clause) |
| `data/wash_sweep.js` | Cleaned, anonymised facility data (column-encoded) |
