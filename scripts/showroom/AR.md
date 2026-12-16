# Showroom AR stock files

Showroom exports a customer fence locally. The optional stock directory saves
phone time by serving prebuilt files for exact matches. The same Executive
viewer and Showroom model settings must be available from a local web server
under `/x3d/`, `/gfs/` and `/showroom/`. Only use a synthetic catalog.
The builder never opens a customer visit or reads a remote catalog.

The first command needs the Playwright browser from the website test tools.
The second uses Python with NumPy and OpenUSD with UsdValidation on the build machine.
The validation run used `usd-core` 26.11.
Both output directories must be new.

```sh
node tools/e2e-site/bake-showroom-ar.mjs http://127.0.0.1:4178 /tmp/showroom-input
python3 scripts/showroom/pack-ar.py /tmp/showroom-input /tmp/showroom-stock
```

The default list comes from `public/showroom/data.json`. Pass a JSON array
of public model names as the last argument of the first command to use an
extended catalog. It generates a 24 ft walk gate for each height, plus chain
link corners and 40 ft runs, and drive gates for chain link and split rail.
The validator checks the USD geometry, ground contact, animation, alignment
and dimensions before writing the manifest. It also checks each packaged model
with OpenUSD, including UV input types and normal map decoding. If a model
fails, correct the exporter and build a fresh directory. The files in a failed
batch have no manifest and must stay out of the showroom. Keep generated files
outside Git.

The gate check follows the links from each tap target to its moving parts.
It compares the transforms at the start, midpoint and end. Each leaf must
rotate 85 degrees as one rigid assembly, then return to its closed position.
Run `python3 scripts/showroom/test-gate.py` to check the validator against
synthetic gates, including a loose fitting and a missing tap target.

For local testing, mount the output directory at `/showroom/stock/` and serve
USDZ with MIME type `model/vnd.usdz+zip`. Bump `AR_STOCK_REVISION` in the
Executive exporter when changing geometry, surfaces or animation. The client
checks the revision, full encoded design, gate mode, byte count and SHA-256.
Edited gates and yard plans always use local export. The viewer also builds
locally if the package is absent, corrupt, too slow, or offline.

In Safari on a phone, start with True size. Measure the clear opening,
tap a latch, and switch between gate modes. Check that the post bases stay
on the ground. Measurements inside the file cannot verify camera tracking.

Current Quick Look packages use visibility and transform actions for each
mount and direction. The packer follows the tap, flip, and move links,
checks the hinge rotations, and measures the default gate shut and open.
Older timeline packages retain their time sample checks. To exercise broken
actions on the packaged gates without changing any files, run
`python3 scripts/showroom/check-tile-gates.py /tmp/showroom-input /tmp/showroom-stock`.
