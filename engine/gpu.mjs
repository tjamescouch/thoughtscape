// Small sums on the graphics card, in the page's own WebGL2 context, beside whatever else draws there.
// Only for pictures: nothing that decides an outcome may be read back from here.

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
out vec4 result;
`;
const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID % 2, gl_VertexID / 2) * 4.0 - 1.0, 0.0, 1.0); }`;

export function createGpu(gl) {
  const floatTargets = Boolean(gl.getExtension("EXT_color_buffer_float"));
  const smooth = Boolean(gl.getExtension("OES_texture_float_linear"));
  const off = [gl.BLEND, gl.CULL_FACE, gl.DEPTH_TEST, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.RASTERIZER_DISCARD, gl.SAMPLE_ALPHA_TO_COVERAGE];
  const set = {
    [gl.FLOAT]: "uniform1fv", [gl.FLOAT_VEC2]: "uniform2fv", [gl.FLOAT_VEC3]: "uniform3fv", [gl.FLOAT_VEC4]: "uniform4fv",
    [gl.INT]: "uniform1iv", [gl.INT_VEC2]: "uniform2iv", [gl.INT_VEC3]: "uniform3iv", [gl.INT_VEC4]: "uniform4iv",
    [gl.BOOL]: "uniform1iv", [gl.FLOAT_MAT3]: "uniformMatrix3fv", [gl.FLOAT_MAT4]: "uniformMatrix4fv",
  };
  const mine = new Set();        // everything to give back at dispose
  let corners = null, nothing = null;

  const own = (thing, free) => {
    thing.dispose = () => { if (mine.delete(thing)) free(); };
    mine.add(thing);
    return thing;
  };

  /**
   * Do some work and leave the context as it was, so three.js need not know. The colour mask is not looked at: asking
   * makes the page wait for the card, and three.js leaves it all on after every render. So never call this mid-render.
   */
  function aside(units, work) {
    const was = {
      program: gl.getParameter(gl.CURRENT_PROGRAM), vao: gl.getParameter(gl.VERTEX_ARRAY_BINDING),
      draw: gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING), read: gl.getParameter(gl.READ_FRAMEBUFFER_BINDING),
      view: gl.getParameter(gl.VIEWPORT), unit: gl.getParameter(gl.ACTIVE_TEXTURE),
      flip: gl.getParameter(gl.UNPACK_FLIP_Y_WEBGL), premultiply: gl.getParameter(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL),
      on: off.filter((what) => gl.isEnabled(what)), textures: [],
    };
    for (let i = 0; i < units; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      was.textures.push(gl.getParameter(gl.TEXTURE_BINDING_2D));
    }
    // a program thrown away while it is the current one lives only until another takes its place
    if (was.program && gl.getProgramParameter(was.program, gl.DELETE_STATUS)) was.program = null;
    try {
      return work();
    } finally {
      was.textures.forEach((texture, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, texture); });
      gl.activeTexture(was.unit);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, was.flip);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, was.premultiply);
      gl.useProgram(was.program);
      gl.bindVertexArray(was.vao);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, was.draw);
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was.read);
      gl.viewport(...was.view);
      for (const what of was.on) gl.enable(what);
    }
  }

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
      const why = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(`the shader does not compile: ${why}`);
    }
    return shader;
  }

  return {
    /** Whether targets can hold real numbers. Where they cannot, draw the plain version. */
    floatTargets,

    /**
     * A fragment shader, without its #version line, that writes `result`, a vec4. gl_FragCoord.xy is the middle of the
     * cell. `result`, highp floats and highp sampler2D are declared for it.
     */
    program(source) {
      const fragment = compile(gl.FRAGMENT_SHADER, HEAD + source);
      corners ??= compile(gl.VERTEX_SHADER, CORNERS);
      const program = gl.createProgram();
      gl.attachShader(program, corners);
      gl.attachShader(program, fragment);
      gl.linkProgram(program);
      gl.deleteShader(fragment);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
        const why = gl.getProgramInfoLog(program);
        gl.deleteProgram(program);
        throw new Error(`the shader does not link: ${why}`);
      }
      const inputs = [];
      for (let i = 0, n = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS); i < n; i++) {
        const { name, type } = gl.getActiveUniform(program, i);
        if (type !== gl.SAMPLER_2D && !set[type]) throw new Error(`the shader input ${name} is of a kind run() cannot fill`);
        inputs.push({ name: name.replace(/\[0\]$/, ""), type, at: gl.getUniformLocation(program, name) });
      }
      return own({ program, inputs }, () => gl.deleteProgram(program));
    },

    /**
     * width x height cells of four 32-bit floats, all 0 at first. linear: smooth between cells when sampled, where the
     * card can. write(numbers) fills it, row by row from y = 0. read() makes the page wait for the card: it
     * is for tests, checks and keeping a part's state while it is off.
     */
    target(width, height, { linear = false } = {}) {
      if (!floatTargets) throw new Error("this card cannot draw into float targets; ask floatTargets first and draw the plain version");
      return aside(1, () => {
        const texture = gl.createTexture(), framebuffer = gl.createFramebuffer();
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, width, height);
        const filter = linear && smooth ? gl.LINEAR : gl.NEAREST;
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        const free = () => { gl.deleteFramebuffer(framebuffer); gl.deleteTexture(texture); };
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) {
          free();
          throw new Error(`no target of ${width} x ${height} cells on this card`);
        }
        return own({
          texture, framebuffer, width, height, linear: filter === gl.LINEAR,
          write(numbers) {
            if (!(numbers instanceof Float32Array) || numbers.length !== width * height * 4) {
              throw new TypeError(`a target of ${width} x ${height} is filled by a Float32Array of ${width * height * 4} numbers`);
            }
            aside(1, () => {
              gl.activeTexture(gl.TEXTURE0);
              gl.bindTexture(gl.TEXTURE_2D, texture);
              gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
              gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
              gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, width, height, gl.RGBA, gl.FLOAT, numbers);
            });
          },
          read() {
            return aside(0, () => {
              const out = new Float32Array(width * height * 4);
              gl.bindFramebuffer(gl.READ_FRAMEBUFFER, framebuffer);
              gl.readPixels(0, 0, width, height, gl.RGBA, gl.FLOAT, out);
              return out;
            });
          },
        }, free);
      });
    },

    /**
     * Run a program once for every cell of a target. inputs gives every uniform the shader uses, by name: a number, true
     * or false, an array, or for a sampler2D a target or a WebGLTexture.
     */
    run(program, target, inputs = {}) {
      const samplers = program.inputs.filter((u) => u.type === gl.SAMPLER_2D);
      for (const { name } of program.inputs) if (inputs[name] === undefined) throw new Error(`the shader needs the input ${name}`);
      for (const { name } of samplers) if (inputs[name] === target) throw new Error(`${name} is the target being written; use two and swap them`);
      aside(samplers.length, () => {
        nothing ??= gl.createVertexArray();
        for (const what of off) gl.disable(what);
        gl.useProgram(program.program);
        let unit = 0;
        for (const { name, type, at } of program.inputs) {
          const value = inputs[name];
          if (type === gl.SAMPLER_2D) {
            gl.activeTexture(gl.TEXTURE0 + unit);
            gl.bindTexture(gl.TEXTURE_2D, value.texture ?? value);
            gl.uniform1i(at, unit++);
          } else {
            const list = typeof value === "number" || typeof value === "boolean" ? [Number(value)] : value;
            if (set[type].startsWith("uniformM")) gl[set[type]](at, false, list);
            else gl[set[type]](at, list);
          }
        }
        gl.bindVertexArray(nothing);
        gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, target.framebuffer);
        gl.viewport(0, 0, target.width, target.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    },

    /** Give back every program and target made here. */
    dispose() {
      for (const thing of [...mine]) thing.dispose();
      if (corners) gl.deleteShader(corners);
      if (nothing) gl.deleteVertexArray(nothing);
      corners = nothing = null;
    },
  };
}
