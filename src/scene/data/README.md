# Geographic boundary asset

`natural-earth-10m-boundaries.json` contains the geometry-only form of Natural Earth's 1:10m land-boundary line layer, version 5.1.2. Its 515 features are stored as 7,980 delta-encoded polylines, quantized to 0.0001 degrees (about 11 m north-south per step). The app bundles this geometry locally and does not request it at runtime. Natural Earth vector data is public domain. The higher-resolution layer improves small-scale detail, but boundaries remain generalized and can be disputed or marked for verification; it is not a legal boundary source.

Source: [Natural Earth vector v5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2).

Contributions are welcome. Anyone can help review globe alignment or propose a more detailed, appropriately licensed boundary dataset through an issue or pull request.
