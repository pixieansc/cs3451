#version 330 core

layout(std140) uniform camera {
    mat4 projection;
    mat4 view;
    mat4 pvm;
    mat4 ortho;
    vec4 position;
};

uniform mat4 model;

layout(location = 0) in vec4 pos;
layout(location = 2) in vec4 normal;
layout(location = 3) in vec4 uv;

out vec3 vtx_world_pos;
out vec3 vtx_normal;
out vec3 vtx_local_pos;
out vec2 vtx_uv;

void main() {
    vec4 world_pos = model * vec4(pos.xyz, 1.0);
    vtx_world_pos = world_pos.xyz;
    vtx_local_pos = pos.xyz;
    vtx_normal = normalize(mat3(transpose(inverse(model))) * normal.xyz);
    vtx_uv = uv.xy;

    gl_Position = projection * view * world_pos;
}