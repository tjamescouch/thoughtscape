# island-world

playable 60 fps volcanic archipelago and coastal lagoon showcase (`examples/island/`) uniting terrain deformation, shallow-water flooding, 3d terrain-deflected ridge soaring, ballistic meteors, buoyant craft, and live `.sel` physics law editing.

built from [world-contract](world-contract.md), [terrain](terrain.md), [water](water.md), [air-and-sky](air-and-sky.md), [flight-and-effects](flight-and-effects.md), and [`examples/island/product.md`](../../examples/island/product.md).

## state

- procedural volcanic archipelago (`1152 m x 1152 m`) with analytical derivatives, live `C^1` crater/dam impulses, a sunken inner caldera behind a breachable coastal barrier sandbar, and an open-ocean coastal lagoon
- parameterized-gravity shallow-water grid (`128 x 128`), 3d terrain-deflected wind field, playable ridge-soaring glider, ballistic meteors/fragments, floating buoys/skiffs, and live `.sel` law parameters (`g`, `rho_rel`, `w0`, `wz0`, `surge`, `depth`)

## capabilities

- boot deterministically to `60 FPS` interactive flight in under `300 ms` with zero external model downloads, composing `makeTerrainView`, `makeWaterView`, `makeSky`, `makeClouds`, `makeGrass`, `makeStreamers`, and `createSettingsPanel`
- pilot a responsive ridge-soaring craft (`WASD` / `Arrows` / touch or `@` Selection Auto-Soar `G`) with smooth `Chase`, `Orbit`, and `Free` cameras (`C`) through topographic ridge lift:

```math
w_{\text{ridge}}(u_x, u_z, g_x, g_z, z_{\text{agl}}) = e^{-\max(z_{\text{agl}} - 1, 0)/78}\,(u_x g_x + u_z g_z), \qquad \dot{E} = w_{\text{air}} - V_{\text{sink}}(V, \phi, g, \rho_{\text{rel}})
```
```sel
ridge_updraft(ux, uz, gx, gz, agl) = air_follow(agl) * (ux * gx + uz * gz)
glide_sink(airspeed, bank, g, rho_rel) = glide_v_trim(g, rho_rel) / (2.0 * glide_ld) * ((airspeed / glide_v_trim(g, rho_rel))^3 + glide_v_trim(g, rho_rel) / (max(airspeed, 2.0) * max(cos(bank)^2, 0.12)))
```

- fire terrain-carving meteors or raise volcanic dams (`Space` / click / `X`) and watch the `.sel` shallow-water solver rush through newly carved channels while conserving volume:

```math
\partial_t h + \nabla\cdot(h\mathbf{u}) = 0, \qquad F_h(h_L, u_L, h_R, u_R, a) = \frac{1}{2}(h_L u_L + h_R u_R) - \frac{a}{2}(h_R - h_L)
```
```sel
swe_flux_h(hl, ul, hr, ur, a) = 0.5 * (hl * ul + hr * ur) - 0.5 * a * (hr - hl)
```

- drop Archimedes-buoyant buoys and twin-hull skiffs (`B`) that ride shallow-water waves, flood currents, and 3d wind, and switch or edit live `.sel` planetary/weather presets (`Earth Coastal Ridge`, `Low-G Titan Methane Sea`, `Tsunami Breach`, `Storm Updraft`) with live mathematical and `.sel` notation rendered side by side

## interfaces

exposes:
- [`examples/island/product.md`](../../examples/island/product.md), `examples/island/island.sel`, `examples/island/gen/island.{mjs,glsl.mjs}`, `examples/island/island.mjs`, `examples/island/index.html`, `examples/island/check.mjs`, and `examples/island/test/`

## invariants

- boots to interactive `60 FPS` control in `< 300 ms` with zero console or WebGL errors and median frame step+render cost `< 16.7 ms` at `1280 x 800`
- shallow-water volume ledger is conserved within `< 1e-9` (`< 1e-12` measured) across crater breaches, strikes, and tidal surges
- all `.sel` kernels match upstream Python `sel` within `< 1e-9` relative error (`examples/island/check.mjs`) and pass independent analytical dual-oracle verification (`examples/island/test/physics-oracles.test.mjs`)
