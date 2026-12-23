# Reference data

There is no single official "NIR standard" for a photo simulator. The tests compare each part of
the model with the published reference for that part.

| File | Data | Source |
| --- | --- | --- |
| `optics.json` | Sunlight at the ground | ASTM G173-03 global tilt spectrum |
| `optics.json` | Water absorption | Segelstein 1981; Hale and Querry 1973 |
| `optics.json` | Silicon absorption depth | Schinke et al. 2015 |
| `optics.json` | Haemoglobin extinction | Prahl tabulation, Oregon Medical Laser Center |
| `optics.json` | Colour matching functions | CIE 1931 2° standard observer |
| `optics.json` | Rayleigh scattering | Optical depth after Bodhaine et al. 1999 |
| `surfaces.json` | Leaf reflectance | PROSPECT-D leaf model, 21 leaves |
| `surfaces.json` | Soil reflectance | Dry and wet soil spectra distributed with PROSAIL |
| `skin.json` | Skin reflectance | NIST reference data set of human skin, doi 10.6028/jres.122.026 |

Leaves marked `fit: true` were used to tune the leaf model. The accuracy test uses only the others.
Both soil spectra were used to shape the soil model, so that test guards against regressions and is
not independent proof. The skin file holds all 100 subject averages at 850 nm, and 550 and 940 nm
for the first four. The skin model was not tuned to it.

`scripts/reference-data.py` rebuilds the curves, except haemoglobin and skin, which were copied
from the published tables.
