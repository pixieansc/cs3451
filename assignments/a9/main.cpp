#include "Common.h"
#include "OpenGLCommon.h"
#include "OpenGLMarkerObjects.h"
#include "OpenGLBgEffect.h"
#include "OpenGLMesh.h"
#include "OpenGLViewer.h"
#include "OpenGLWindow.h"
#include "TinyObjLoader.h"
#include "OpenGLSkybox.h"
#include <algorithm>
#include <iostream>
#include <random>
#include <unordered_set>
#include <vector>
#include <string>

#ifndef __Main_cpp__
#define __Main_cpp__

#ifdef __APPLE__
#define CLOCKS_PER_SEC 100000
#endif

class MyDriver : public OpenGLViewer
{
    std::vector<OpenGLTriangleMesh *> mesh_object_array;
    OpenGLBgEffect *bgEffect = nullptr;
    OpenGLSkybox *skybox = nullptr;
    clock_t startTime;

public:
    virtual void Initialize()
    {
        draw_axes = false;
        startTime = clock();
        OpenGLViewer::Initialize();
    }

    virtual void Initialize_Data()
    {
        //// Load Shaders
        OpenGLShaderLibrary::Instance()->Add_Shader_From_File("shaders/basic.vert", "shaders/basic.frag", "basic");
        OpenGLShaderLibrary::Instance()->Add_Shader_From_File("shaders/planet.vert", "shaders/planet.frag", "planet");
        OpenGLShaderLibrary::Instance()->Add_Shader_From_File("shaders/ring.vert", "shaders/ring.frag", "ring");
        OpenGLShaderLibrary::Instance()->Add_Shader_From_File("shaders/stars.vert", "shaders/space_bg.frag", "space_bg");

        //// Add Lights (synced to basic.frag and any extra .obj models)

        // Light 0: Primary Sun (key light)
        opengl_window->Add_Light(Vector3f(0.5f, 2.5f, 8.0f), Vector3f(0.15f, 0.15f, 0.15f), Vector3f(1.0f, 0.99f, 0.98f), Vector3f(0.8f, 0.9f, 1.0f));        // Light 1: Turquoise bounce light from the rings
        opengl_window->Add_Light(Vector3f(-4.f, -2.5f, 2.f), Vector3f(0.02f, 0.06f, 0.08f), Vector3f(0.15f, 0.85f, 0.95f), Vector3f(0.2f, 0.6f, 0.7f));

        //// dark Space Background with Random Stars
        {
            bgEffect = Add_Interactive_Object<OpenGLBgEffect>();
            bgEffect->Add_Shader_Program(OpenGLShaderLibrary::Get_Shader("space_bg"));
            bgEffect->Initialize();
        }

        //// Erid 
        {
            auto planet = Add_Obj_Mesh_Object("obj/sphere.obj");
            planet->Set_Model_Matrix(Matrix4f::Identity());

            planet->Set_Ka(Vector3f(0.1f, 0.1f, 0.1f));
            planet->Set_Kd(Vector3f(0.7f, 0.7f, 0.7f));
            planet->Set_Ks(Vector3f(0.5f, 0.5f, 0.5f));
            planet->Set_Shininess(32.f);

            planet->Add_Shader_Program(OpenGLShaderLibrary::Get_Shader("planet"));
        }

        
        //// Tilted Turquoise Rings
        {
            float s = 3.5f;
            std::vector<Vector3> vertices = {
                Vector3(-s, 0, -s), Vector3(s, 0, -s),
                Vector3(s, 0, s),   Vector3(-s, 0, s)
            };
            // Both winding orders so the ring is visible from above and below
            std::vector<Vector3i> elements = {
                Vector3i(0, 1, 2), Vector3i(0, 2, 3),
                Vector3i(0, 2, 1), Vector3i(0, 3, 2)
            };

            auto ring = Add_Tri_Mesh_Object(vertices, elements);
            ring->mesh.Uvs() = { Vector2(0, 0), Vector2(1, 0), Vector2(1, 1), Vector2(0, 1) };

            // Tilt front down (ax) and right side up (az) to match your first project's ring angle
            float ax = 0.35f;
            float az = 0.22f;
            Matrix4f rx, rz;
            rx << 1, 0, 0, 0,
                  0, std::cos(ax), -std::sin(ax), 0,
                  0, std::sin(ax),  std::cos(ax), 0,
                  0, 0, 0, 1;
            rz << std::cos(az), -std::sin(az), 0, 0,
                  std::sin(az),  std::cos(az), 0, 0,
                  0, 0, 1, 0,
                  0, 0, 0, 1;

            ring->Set_Model_Matrix(rz * rx);
            ring->Add_Shader_Program(OpenGLShaderLibrary::Get_Shader("ring"));
        }

        //// initialize all meshes 
        for (auto &mesh_obj : mesh_object_array) {
            Set_Polygon_Mode(mesh_obj, PolygonMode::Fill);
            Set_Shading_Mode(mesh_obj, ShadingMode::TexAlpha);
            mesh_obj->Set_Data_Refreshed();
            mesh_obj->Initialize();
        }
        Toggle_Play();
    }

    //// add mesh object by reading an .obj file
    OpenGLTriangleMesh *Add_Obj_Mesh_Object(std::string obj_file_name)
    {
        auto mesh_obj = Add_Interactive_Object<OpenGLTriangleMesh>();
        Array<std::shared_ptr<TriangleMesh<3>>> meshes;
        // Obj::Read_From_Obj_File(obj_file_name, meshes);
        Obj::Read_From_Obj_File_Discrete_Triangles(obj_file_name, meshes);

        mesh_obj->mesh = *meshes[0];
        std::cout << "load tri_mesh from obj file, #vtx: " << mesh_obj->mesh.Vertices().size() << ", #ele: " << mesh_obj->mesh.Elements().size() << std::endl;

        mesh_object_array.push_back(mesh_obj);
        return mesh_obj;
    }

    //// add mesh object by reading an array of vertices and an array of elements
    OpenGLTriangleMesh* Add_Tri_Mesh_Object(const std::vector<Vector3>& vertices, const std::vector<Vector3i>& elements)
    {
        auto obj = Add_Interactive_Object<OpenGLTriangleMesh>();
        mesh_object_array.push_back(obj);
        // set up vertices and elements
        obj->mesh.Vertices() = vertices;
        obj->mesh.Elements() = elements;

        return obj;
    }

    //// Go to next frame
    virtual void Toggle_Next_Frame()
    {
        for (auto &mesh_obj : mesh_object_array)
            mesh_obj->setTime(GLfloat(clock() - startTime) / CLOCKS_PER_SEC);

        if (bgEffect){
            bgEffect->setResolution((float)Win_Width(), (float)Win_Height());
            bgEffect->setTime(GLfloat(clock() - startTime) / CLOCKS_PER_SEC);
            bgEffect->setFrame(frame++);
        }

        if (skybox){
            skybox->setTime(GLfloat(clock() - startTime) / CLOCKS_PER_SEC);
        }   

        OpenGLViewer::Toggle_Next_Frame();
    }

    virtual void Run()
    {
        OpenGLViewer::Run();
    }
};

int main(int argc, char *argv[])
{
    MyDriver driver;
    driver.Initialize();
    driver.Run();
}

#endif