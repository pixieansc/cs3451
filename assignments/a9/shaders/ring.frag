#version 330 core

in vec3 vtx_world_pos;
in vec3 vtx_local_pos;

const float ring_inner = 1.25;
const float ring_outer = 3.35;

const vec3 COLOR_INNER_LIGHT_BLUE = vec3(0.45, 0.80, 0.96); // Lighter blue on the inner edge
const vec3 COLOR_INNER_DARK_BLUE = vec3(0.08, 0.46, 0.78);
const vec3 COLOR_BRIGHT_CYAN     = vec3(202, 233, 255) / 255.; 
const vec3 COLOR_TURQUOISE       = vec3(0.16, 0.86, 0.95);
const vec3 COLOR_OUTER_MID_BLUE  = vec3(0.08, 0.46, 0.78); 
const vec3 COLOR_OUTER_DARK_BLUE = vec3(0.02, 0.16, 0.40); 

const vec3 COLOR_GOLD_EDGE       = vec3(251, 204, 19) / 255.; 
const vec3 COLOR_GOLD_CORE       = vec3(255, 195, 0) / 255.; 

out vec4 frag_color;
void main() {
    float r = length(vtx_local_pos.xz);
    if (r < ring_inner || r > ring_outer) discard;

    float u = (r - ring_inner) / (ring_outer - ring_inner);

    float bands = 0.65 + 0.35 * sin(u * 10.5 - 0.8);
    float innerFade = smoothstep(0.0, 0.07, u);
    float outerFade = 1.0 - smoothstep(0.74, 1.0, u);
    float density = clamp(bands * innerFade * outerFade, 0.0, 1.0);

    float innerBandBoost = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.14, 0.21, u));
    density = max(density, innerBandBoost * 0.85);

    // Radial color gradient: light blue inner fade -> dark blue -> bright cyan -> turquoise -> outer blues
    vec3 col = mix(COLOR_INNER_LIGHT_BLUE, COLOR_INNER_DARK_BLUE, smoothstep(0.03, 0.11, u));
    col      = mix(col,                    COLOR_BRIGHT_CYAN,     smoothstep(0.14, 0.24, u));
    col      = mix(col,                    COLOR_TURQUOISE,       smoothstep(0.26, 0.45, u));
    col      = mix(col,                    COLOR_OUTER_MID_BLUE,  smoothstep(0.45, 0.74, u));
    col      = mix(col,                    COLOR_OUTER_DARK_BLUE, smoothstep(0.74, 0.98, u));


    float peakMask = smoothstep(0.82, 1.0, density) * smoothstep(0.19, 0.27, u);
    col = mix(col, vec3(0.95, 0.99, 1.00), peakMask * 0.28);

    // thin gold ring !
    float goldDist = abs(u - 0.54);
    float goldCore = exp(-pow(goldDist / 0.0001, 2.0)); 
    float goldGlow = exp(-goldDist / 0.015);            

    col = mix(col, COLOR_GOLD_EDGE, goldGlow * 0.75);
    col += COLOR_GOLD_EDGE * goldGlow * 0.25;         
    col = mix(col, COLOR_GOLD_CORE, goldCore);

    float alpha = clamp(density * 0.88 + goldGlow * 0.55 + goldCore * 0.95, 0.0, 1.0);
    frag_color = vec4(col, alpha);
}