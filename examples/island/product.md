# island

playable 60 fps volcanic archipelago and coastal lagoon world (`examples/island/`) driven by coupled selection calculus (`.sel`) shallow water, terrain-deflected 3d ridge wind, polar soaring, terrain-carving meteors, and buoyant craft.

see also [island-world](../../owl/components/island-world.md) in `owl/`.

## state

- world law parameters (`g`, `rho_rel`, `w0`, `wz0`, `swirl`, `thermal`, `surge`, `crater_radius`, `crater_depth`, `buoy_ratio`), editable live in `.sel` syntax or switched across four planetary/weather presets (`Earth Coastal Ridge`, `Low-G Titan Methane Sea`, `Tsunami Breach`, `Storm Updraft`)
- volcanic archipelago heightfield `b(x, z)` over `1152 m x 1152 m` with analytical slopes, a `-8.06 m` sunken inner caldera meadow held dry on boot behind a `+1.55 m` coastal barrier sandbar, a `-7.3 m` turquoise coastal lagoon connected to the open ocean, and up to `48` live `C^1` crater/dam impulses
- shallow-water grid (`128 x 128` finite-volume cells): water depth `h >= 0`, discharge `(q_x, q_z) = (h u, h w)`, open tidal/surge sea boundaries, and an exact cubic-metre volume ledger
- playable ridge-soaring sailplane (`position`, `heading`, `bank`, `pitch`, `airspeed`, `specificEnergy`, `autoSoar`) plus active ballistic meteors, quadratic-drag impact fragments, and Archimedes-buoyant navigation buoys and twin-hull skiffs

## capabilities

- boot deterministically to interactive `60 FPS` control in under `300 ms` with zero external model or texture downloads
- deform terrain height and analytical slopes in real time (`Space` or click to carve craters below sea level; `X` or `Shift`+click to raise volcanic dams) and flood newly breached basins via the coupled `.sel` shallow-water solver:

```math
\Delta b(o_x, o_z; R, D) = D \exp\!\left(-\frac{o_x^2 + o_z^2}{0.65\,R^2}\right) \max\!\left(0,\; 1 - \left(\frac{o_x^2 + o_z^2}{4\,R^2}\right)^4\right)^2
```
```sel
crater_delta(ox, oz, radius, depth) = depth * exp(-(ox^2 + oz^2) / (0.65 * radius^2)) * max(0.0, 1.0 - ((ox^2 + oz^2) / (4.0 * radius^2))^4)^2
crater_delta_gx(ox, oz, radius, depth) = '[ox] crater_delta(ox, oz, radius, depth)
crater_delta_gz(ox, oz, radius, depth) = '[oz] crater_delta(ox, oz, radius, depth)
```

- step 2d shallow-water mass and momentum conservation with Audusse hydrostatic reconstruction, Rusanov fluxes, and Heun RK2 integration parameterized by live gravity `g`:

```math
c(h, g) = \sqrt{\max(g, 0)\,\max(h, 0)}, \qquad F_q(h_L, u_L, h_R, u_R, a, g) = \frac{1}{2}\!\left(h_L u_L^2 + \tfrac{1}{2}g h_L^2 + h_R u_R^2 + \tfrac{1}{2}g h_R^2\right) - \frac{a}{2}(h_R u_R - h_L u_L)
```
```sel
swe_c(h, g) = sqrt(max(g, 0.0) * max(h, 0.0))
swe_flux_q(hl, ul, hr, ur, a, g) = 0.5 * (hl * ul * ul + 0.5 * g * hl * hl + hr * ur * ur + 0.5 * g * hr * hr) - 0.5 * a * (hr * ur - hl * ul)
```

- deflect 3d wind tangentially up windward slopes (`w = follow(z_agl) * (u_h . grad b) + w_thermal`) and pilot a polar ridge-soaring glider manually (`WASD` / `Arrows` / touch) or via `.sel` `@` energy-height selection (`G`):

```math
w_{\text{ridge}}(u_x, u_z, g_x, g_z, z_{\text{agl}}) = e^{-\max(z_{\text{agl}} - 1, 0)/78}\,(u_x g_x + u_z g_z), \qquad E(y, V, g) = y + \frac{V^2}{2g}
```
```sel
air_follow(agl) = exp(0.0 - max(agl - 1.0, 0.0) / 78.0)
ridge_updraft(ux, uz, gx, gz, agl) = air_follow(agl) * (ux * gx + uz * gz)
energy_height(y, airspeed, g) = y + airspeed^2 / (2.0 * max(g, 0.1))
```

- solve minimum-sink polar trim by constrained `@` selection across arbitrary planetary gravity `g` and relative atmospheric density `rho_rel`:

```math
V_{\text{trim}}(g, \rho_{\text{rel}}) = V_{\text{ref}}\sqrt{\frac{g / g_{\oplus}}{\rho_{\text{rel}}}}, \qquad \mathbf{u}^*(g, \rho_{\text{rel}}) = \operatorname*{arg\,min}_{\substack{|\phi| \le \phi_{\max} \\ 2 \le V \le 52}} V_{\text{sink}}(V, \phi, g, \rho_{\text{rel}})
```
```sel
glide_v_trim(g, rho_rel) = glide_v_ref * sqrt(max(g, 0.1) / (g_earth * max(rho_rel, 0.05)))
best_trim(g, rho_rel) = @[u: [2]] glide_sink(u[1], u[0], g, rho_rel)
  st u[0] >= 0.0 - glide_bank_max, glide_bank_max >= u[0], u[1] >= 2.0, 52.0 >= u[1]
```

- integrate wind-relative quadratic-drag ballistic meteors and Archimedes-buoyant craft (`B`) coupled to both shallow-water currents and 3d wind:

```math
v^{n+1} = w + \frac{v^n - w + a\,\Delta t}{1 + k_d |\mathbf{v}^n - \mathbf{w}|\,\Delta t}, \qquad v_y^{n+1} = \frac{v_y^n + g\!\left(\frac{\rho_f}{\rho_b} d_{\text{sub}} - 1\right)\Delta t}{1 + \gamma_y d_{\text{sub}}\,\Delta t}
```
```sel
ballistic_vel(v, wind_v, accel, slip, drag_k, dt) = wind_v + (v - wind_v + accel * dt) / (1.0 + drag_k * slip * dt)
buoy_vy(vy, g, sub, buoy_ratio, damp_y, dt) = (vy + g * (buoy_ratio * sub - 1.0) * dt) / (1.0 + damp_y * sub * dt)
```

## interfaces

exposes:
- `examples/island/island.sel` and its generated `examples/island/gen/island.{mjs,glsl.mjs}` modules
- `examples/island/island.mjs` - pure Node/browser coupled multi-physics kernel (`makeArchipelago`, `makeIslandFlow`, `makeIslandAir`, `createCraft`, `stepCraft`, `solveBestTrim`, `solveAutoSoar`, `stepBallisticBody`, `stepProjectiles`, `createBuoy`, `stepBuoyBody`, `PRESETS`, `LAW_FORMULAS`, `applySelOverride`)
- `examples/island/index.html` - zero-build Three.js `0.160.0` playable showcase with Chase/Orbit/Free cameras, Live `.sel` Physics Law Bar, and `createSettingsPanel`
- `examples/island/check.mjs` and `examples/island/test/` - upstream Python `sel` parity checker, independent dual-oracle analytical physics suite, Markdown TeX-above-`.sel` verifier, and headless Chrome WebGL2 smoke & 60 FPS benchmark suite

## invariants

- every compiled function in `examples/island/gen/island.mjs` agrees with upstream Python `sel` within `< 1e-9` relative error (`4.38e-15` measured worst case), and `best_trim` agrees across `sel` L-BFGS, browser search, and analytical calculus `3^(-1/4) * V_trim(g, rho_rel)`
- total shallow-water volume ledger (`start + tideIn - tideOut + added - removed`) agrees with `now` within `< 1e-9` (`< 1e-12` measured) across wetting/drying, open tidal surges, water strikes, and real-time crater carving
- breaching a dry coastal sill floods the newly connected basin to flat hydrostatic equilibrium (`|surface_crater - surface_sea| < 5 mm`)
- in still air without thrust boost, specific mechanical energy `E = y + V^2 / (2g)` changes strictly by `-V_sink * dt` (`< 1e-11`), never gaining spurious energy from pitch or bank maneuvers
- buoyant bodies in still water settle to exact Archimedes draft fraction `d_sub* = 1 / (rho_f / rho_b)` (`< 1e-4`), and zero-drag projectiles match Galileo's closed-form parabola to `< 1e-11`
- initial interactive frame boots in `< 300 ms`, runs with zero console or WebGL errors, and maintains a median step+render frame cost `< 16.7 ms` (`~4.5 ms` on Apple M3 Ultra at `1280 x 800`)
