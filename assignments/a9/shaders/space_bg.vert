#version 330 core

layout(location = 0) in vec4 pos;
out vec2 vtx_uv;

void main() {
    vtx_uv = pos.xy * 0.5 + 0.5;
    gl_Position = vec4(pos.xy, 0.9999, 1.0);
}