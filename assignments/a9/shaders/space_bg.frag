#version 330 core

uniform vec2 iResolution;
out vec4 frag_color;

float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
}

void main() {
    vec2 uv = gl_FragCoord.xy / iResolution.xy;
    vec3 col = vec3(0.01, 0.015, 0.03);

    vec2 grid = uv * 110.0;
    vec2 id = floor(grid);
    vec2 f = fract(grid) - 0.5;

    float rnd = hash21(id);
    if (rnd > 0.985) {
        vec2 offset = vec2(hash21(id + 1.3), hash21(id + 7.1)) - 0.5;
        float d = length(f - offset * 0.6);
        float star = smoothstep(0.14, 0.01, d);
        col += vec3(0.85, 0.92, 1.0) * star * (0.6 + 0.4 * fract(rnd * 37.0));
    }

    frag_color = vec4(col, 1.0);
}