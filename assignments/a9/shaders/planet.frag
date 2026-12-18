#version 330 core

layout(std140) uniform camera {
    mat4 projection;
    mat4 view;
    mat4 pvm;
    mat4 ortho;
    vec4 position;
};

in vec3 vtx_world_pos;
in vec3 vtx_normal;
in vec3 vtx_local_pos;
in vec2 vtx_uv;

const vec3 ring_normal = normalize(vec3(-0.2050, 0.9167, 0.3429));
const float ring_inner = 1.25;
const float ring_outer = 3.35;

out vec4 frag_color;

float hash31(vec3 p) {
    p = fract(p * 0.1031);
    p += dot(p, p.yzx + 33.33);
    return fract((p.x + p.y) * p.z);
}

float valueNoise(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float n000 = hash31(i + vec3(0.0, 0.0, 0.0));
    float n100 = hash31(i + vec3(1.0, 0.0, 0.0));
    float n010 = hash31(i + vec3(0.0, 1.0, 0.0));
    float n110 = hash31(i + vec3(1.0, 1.0, 0.0));
    float n001 = hash31(i + vec3(0.0, 0.0, 1.0));
    float n101 = hash31(i + vec3(1.0, 0.0, 1.0));
    float n011 = hash31(i + vec3(0.0, 1.0, 1.0));
    float n111 = hash31(i + vec3(1.0, 1.0, 1.0));

    float nx00 = mix(n000, n100, f.x);
    float nx10 = mix(n010, n110, f.x);
    float nx01 = mix(n001, n101, f.x);
    float nx11 = mix(n011, n111, f.x);

    return mix(mix(nx00, nx10, f.y), mix(nx01, nx11, f.y), f.z);
}

float fbm(vec3 p) {
    float val = 0.0;
    float amp = 0.5;
    for (int i = 0; i < 4; i++) {
        val += amp * valueNoise(p);
        p *= 2.1;
        amp *= 0.5;
    }
    return val;
}

float computeRingShadow(vec3 p, vec3 lightDir) {
    float denom = dot(lightDir, ring_normal);
    if (abs(denom) < 1e-4) return 1.0;

    float t = -dot(p, ring_normal) / denom;
    if (t <= 0.0) return 1.0;

    vec3 hit = p + t * lightDir;
    float r = length(hit);
    if (r < ring_inner || r > ring_outer) return 1.0;

    float u = (r - ring_inner) / (ring_outer - ring_inner);
    float band = 0.65 + 0.35 * sin(u * 10.5 - 0.8);
    float ringDensity = smoothstep(0.0, 0.12, u)
                      * (1.0 - smoothstep(0.72, 1.0, u))
                      * band;
    return 1.0 - 0.25 * ringDensity;
}

void main() {
    vec3 N = normalize(vtx_normal);
    vec3 V = normalize(position.xyz - vtx_world_pos);

    vec3 samplePos = normalize(vtx_local_pos) * 4.5;
    samplePos.y *= 1.8;
    float n = fbm(samplePos);

    vec3 softIceBlue = vec3(155, 201, 228) / 255.;
    vec3 paleBlue    = vec3(95, 168, 211)/ 255.;
    vec3 almostWhite = vec3(175,212,233) / 255.;

    vec3 albedo = mix(softIceBlue, paleBlue, smoothstep(0.25, 0.60, n));
    albedo = mix(albedo, almostWhite, smoothstep(0.60, 0.85, n));

    vec3 L1 = normalize(vec3(0.5, 2.5, 8.0) - vtx_world_pos);
    vec3 R1 = reflect(-L1, N);
    float diff1 = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(V, R1), 0.0), 32.0);
    float shadow = computeRingShadow(vtx_world_pos, L1);

    vec3 L2 = normalize(vec3(-4.0, -2.5, 4.0) - vtx_world_pos);
    float diff2 = max(dot(N, L2), 0.0);

    vec3 ambient  = 0.22 * albedo;
    vec3 diffuse  = shadow * 0.72 * diff1 * albedo * vec3(1.0, 0.99, 0.98)
                  + 0.12 * diff2 * albedo * vec3(0.45, 0.88, 0.98);
    vec3 specular = shadow * 0.22 * spec1 * vec3(1.0, 1.0, 1.0);

    // soft icy glow around planet
    float rim = pow(1.0 - max(dot(N, V), 0.0), 3.5);
    vec3 atmosphere = rim * vec3(0.68, 0.92, 1.0) * (0.35 + 0.65 * diff1);

    frag_color = vec4(ambient + diffuse + specular + atmosphere, 1.0);
}