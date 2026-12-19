# SevaSync AI ML module

This module provides experimental urgency and report classifiers, transparent volunteer matching, and rule-based resource allocation. The API that loads these resources is in `../ai-backend/`.

## Contents

- `src/`: preprocessing, training, inference, matching, and resource-allocation code
- `models/`: saved joblib artifacts used by the API
- `data/processed/`: sanitized input data used by the matching and allocation engines
- `tests/`: ML behavior and model-loading tests

Install dependencies from `requirements.txt` with the matching versions used for the checked-in model artifacts. To run tests:

```powershell
python -m unittest discover -s tests -v
```

The urgency labels are experimental and partly rule-backed; volunteer matching is a transparent weighted ranking and resource estimates are snapshot supply-versus-demand calculations, not time-series forecasts. Treat all outputs as decision support.
