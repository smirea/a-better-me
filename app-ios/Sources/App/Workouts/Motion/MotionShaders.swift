/// The player's Metal shaders, compiled when the first player loads, off the main thread. They are source in a string and
/// not a `.metal` file because building one needs Xcode's separately downloaded Metal toolchain, which neither this
/// repo's CI nor a fresh Mac has; compiling at runtime costs about a tenth of a second once per launch.
enum MotionShaders {
    static let source = #"""
#include <metal_stdlib>
using namespace metal;

// The lighting below is three.js r187's MeshStandardMaterial, equation for equation, because the web viewer is what a
// rep is authored and checked in (docs/decisions/exercise-motion.md). Change it only together with the viewer.

struct FrameUniforms {
    float4x4 viewProjection;
    float4x4 view;
    float4 cameraPosition;
    /// rgb is colour times intensity; lights past `lightCount` are black.
    float4 lightDirection[4];
    float4 lightColor[4];
    float4 hemisphereSky;
    float4 hemisphereGround;
    float4 ambient;
    float4 fogColor;
    /// near, far (0 for none), environment intensity, the environment cube's last level.
    float4 fogAndEnvironment;
    /// The level `roughnessToMip` calls 0 that the cube starts at, three's ENVMAP_MAX_LOD, and the muscle map's size.
    float4 mapping;
};

struct Material {
    float3 albedo;
    float roughness;
    float metalness;
    float3 emissive;
};

static float3 rotate(float4 q, float3 v) {
    return v + 2.0 * cross(q.xyz, cross(q.xyz, v) + q.w * v);
}

static float pow2(float x) { return x * x; }

static float3 schlick(float3 f0, float f90, float dotVH) {
    float fresnel = exp2((-5.55473 * dotVH - 6.98316) * dotVH);
    return f0 * (1.0 - fresnel) + f90 * fresnel;
}

static float visibility(float alpha, float dotNL, float dotNV) {
    float a2 = pow2(alpha);
    float gv = dotNL * sqrt(a2 + (1.0 - a2) * pow2(dotNV));
    float gl = dotNV * sqrt(a2 + (1.0 - a2) * pow2(dotNL));
    return 0.5 / max(gv + gl, 1e-6);
}

static float distribution(float alpha, float dotNH) {
    float a2 = pow2(alpha);
    float denom = pow2(dotNH) * (a2 - 1.0) + 1.0;
    return a2 / (M_PI_F * pow2(denom));
}

static void multiscatter(float2 fab, float3 specular, float3 &single, float3 &multi) {
    float3 FssEss = specular * fab.x + fab.y;
    float Ess = fab.x + fab.y;
    float Ems = 1.0 - Ess;
    float3 Favg = specular + (1.0 - specular) * 0.047619;
    float3 Fms = FssEss * Favg / (1.0 - Ems * Favg);
    single += FssEss;
    multi += Fms * Ems;
}

static float3 shade(
    Material m, float3 N, float3 flatNormal, float3 worldPosition, constant FrameUniforms &frame,
    texturecube<float> environment, texture2d<float> dfgTable
) {
    constexpr sampler trilinear(filter::linear, mip_filter::linear, address::clamp_to_edge);
    float3 V = normalize(frame.cameraPosition.xyz - worldPosition);
    float3 diffuseColor = m.albedo * (1.0 - m.metalness);
    float3 specularBlended = mix(float3(0.04), m.albedo, m.metalness);
    float3 dxy = max(abs(dfdx(flatNormal)), abs(dfdy(flatNormal)));
    float roughness = min(max(m.roughness, 0.045) + max(max(dxy.x, dxy.y), dxy.z), 1.0);
    float dotNV = saturate(dot(N, V));
    float2 dfg = dfgTable.sample(trilinear, float2(roughness, dotNV)).rg;
    float3 compensation = 1.0 + specularBlended * (1.0 / (dfg.x + dfg.y) - 1.0);

    float3 diffuse = float3(0.0);
    float3 specular = float3(0.0);
    float alpha = pow2(max(roughness, 0.045));
    for (int i = 0; i < 4; i++) {
        float3 L = frame.lightDirection[i].xyz;
        float dotNL = saturate(dot(N, L));
        float3 irradiance = dotNL * frame.lightColor[i].rgb;
        float3 H = normalize(L + V);
        float dotVH = saturate(dot(V, H));
        float3 brdf = schlick(specularBlended, 1.0, dotVH) * (visibility(alpha, dotNL, dotNV) * distribution(alpha, saturate(dot(N, H))));
        specular += irradiance * brdf * compensation;
        diffuse += irradiance * diffuseColor / M_PI_F * (1.0 - schlick(float3(0.04), 1.0, dotVH));
    }

    float3 single = float3(0.0);
    float3 multi = float3(0.0);
    multiscatter(dfg, float3(0.04), single, multi);
    float3 irradiance = frame.ambient.rgb + mix(frame.hemisphereGround.rgb, frame.hemisphereSky.rgb, 0.5 * N.y + 0.5);
    diffuse += irradiance * diffuseColor / M_PI_F * (1.0 - single - multi);

    float intensity = frame.fogAndEnvironment.z;
    float lastLevel = frame.fogAndEnvironment.w;
    float3 cosineWeighted = environment.sample(trilinear, N, level(lastLevel)).rgb * intensity;
    float3 reflected = normalize(mix(reflect(-V, N), N, pow2(pow2(roughness))));
    float r = saturate(roughness);
    float lod = clamp(frame.mapping.y * r * (2.0 - r) - frame.mapping.x, 0.0, lastLevel);
    float3 radiance = environment.sample(trilinear, reflected, level(lod)).rgb * intensity;
    float3 singleMetal = float3(0.0);
    float3 multiMetal = float3(0.0);
    multiscatter(dfg, m.albedo, singleMetal, multiMetal);
    specular += radiance * mix(single, singleMetal, m.metalness) + mix(multi, multiMetal, m.metalness) * cosineWeighted;
    diffuse += diffuseColor * (1.0 - (single + multi)) * cosineWeighted;

    return diffuse + specular + m.emissive;
}

static float4 finish(float3 color, float viewDepth, constant FrameUniforms &frame) {
    float far = frame.fogAndEnvironment.y;
    if (far > 0.0) color = mix(color, frame.fogColor.rgb, smoothstep(frame.fogAndEnvironment.x, far, viewDepth));
    return float4(color, 1.0);
}

struct Varyings {
    float4 position [[position]];
    float3 worldPosition;
    float3 normal;
    float2 uv;
    float viewDepth;
    uint slot [[flat]];
};

static Varyings project(float3 world, float3 normal, constant FrameUniforms &frame) {
    Varyings out;
    out.position = frame.viewProjection * float4(world, 1.0);
    out.worldPosition = world;
    out.normal = normal;
    out.viewDepth = -(frame.view * float4(world, 1.0)).z;
    out.uv = float2(0.0);
    out.slot = 0;
    return out;
}

// ------------------------------------------------------------------------------------------------------- the lifter

struct FigureVertex {
    float4 position [[attribute(0)]];
    float4 center [[attribute(1)]];
    float4 normal [[attribute(2)]];
    float2 uv [[attribute(3)]];
    uint4 joints [[attribute(4)]];
    float4 weights [[attribute(5)]];
};

struct FigureUniforms {
    /// xyz the quantised positions' offset, w their scale.
    float4 unpack;
    float4 look;
    /// The body's colour, then one colour per muscle plate.
    float4 palette[64];
    float4 rotation[64];
    float4 translation[64];
};

// Each vertex turns by the blend of its joints' rotations about its own centre of rotation, which the joints carry as
// linear blending would (Le & Hodgins 2016), exactly as `viewer/figure.ts` does it.
vertex Varyings figureVertex(
    FigureVertex in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]], constant FigureUniforms &figure [[buffer(2)]]
) {
    float3 position = in.position.xyz * figure.unpack.w + figure.unpack.xyz;
    float3 center = in.center.xyz * figure.unpack.w + figure.unpack.xyz;
    float4 pivot = figure.rotation[in.joints.x];
    float4 blended = float4(0.0);
    float3 carried = float3(0.0);
    for (int k = 0; k < 4; k++) {
        float w = in.weights[k];
        if (w == 0.0) continue;
        uint j = in.joints[k];
        float4 r = figure.rotation[j];
        blended += (dot(pivot, r) < 0.0 ? -w : w) * r;
        carried += w * (rotate(r, center) + figure.translation[j].xyz);
    }
    float4 rotation = normalize(blended);
    float3 world = rotate(rotation, position) + carried - rotate(rotation, center);
    Varyings out = project(world, rotate(rotation, normalize(in.normal.xyz)), frame);
    out.uv = in.uv;
    return out;
}

fragment float4 figureFragment(
    Varyings in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]], constant FigureUniforms &figure [[buffer(2)]],
    texture2d<float> plates [[texture(0)]], texture2d<float> relief [[texture(1)]],
    texturecube<float> environment [[texture(2)]], texture2d<float> dfgTable [[texture(3)]]
) {
    constexpr sampler linearClamp(filter::linear, mip_filter::linear, address::clamp_to_edge);
    // The map keeps the image's rows top first, where the viewer's texture has them bottom first.
    float2 size = frame.mapping.zw;
    float2 uv = float2(in.uv.x, 1.0 - in.uv.y);
    uint2 last = uint2(size) - 1;
    uint2 texel = uint2(min(uint(in.uv.x * size.x), last.x), last.y - min(uint(in.uv.y * size.y), last.y));
    int plate = int(round(plates.read(texel).r * 255.0));
    float rise = smoothstep(figure.look.z, figure.look.w, relief.sample(linearClamp, uv).r);
    Material m;
    m.albedo = mix(figure.palette[0].rgb, figure.palette[plate].rgb, plate > 0 ? rise : 0.0);
    m.roughness = figure.look.x;
    m.metalness = figure.look.y;
    m.emissive = float3(0.0);

    // three's bump mapping (Mikkelsen): the relief's screen-space slope tilts the normal.
    float bumpScale = figure.palette[0].a;
    float2 dx = dfdx(uv);
    float2 dy = dfdy(uv);
    float height = bumpScale * relief.sample(linearClamp, uv).r;
    float2 slope = float2(bumpScale * relief.sample(linearClamp, uv + dx).r - height, bumpScale * relief.sample(linearClamp, uv + dy).r - height);
    float3 flatNormal = normalize(in.normal);
    float3 sigmaX = normalize(dfdx(in.worldPosition));
    float3 sigmaY = normalize(dfdy(in.worldPosition));
    float3 r1 = cross(sigmaY, flatNormal);
    float3 r2 = cross(flatNormal, sigmaX);
    float det = dot(sigmaX, r1);
    float3 N = normalize(abs(det) * flatNormal - sign(det) * (slope.x * r1 + slope.y * r2));

    return finish(shade(m, N, flatNormal, in.worldPosition, frame, environment, dfgTable), in.viewDepth, frame);
}

// -------------------------------------------------------------------------------------------- machines and props

struct EquipmentVertex {
    float3 position [[attribute(0)]];
    uint node [[attribute(1)]];
    float4 normal [[attribute(2)]];
    uint slot [[attribute(3)]];
};

struct NodePose {
    float4 rotation;
    float4 position;
};

struct EquipmentUniforms {
    float4 unpack;
    float4 rootRotation;
    /// xyz the root's position, w its scale.
    float4 rootPosition;
};

struct SlotMaterial {
    /// rgb linear colour, a roughness.
    float4 color;
    float4 metalness;
};

vertex Varyings equipmentVertex(
    EquipmentVertex in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]],
    constant EquipmentUniforms &equipment [[buffer(2)]], constant NodePose *nodes [[buffer(3)]]
) {
    NodePose node = nodes[in.node];
    float3 local = rotate(node.rotation, in.position * equipment.unpack.w + equipment.unpack.xyz) + node.position.xyz;
    float3 world = rotate(equipment.rootRotation, local * equipment.rootPosition.w) + equipment.rootPosition.xyz;
    Varyings out = project(world, rotate(equipment.rootRotation, rotate(node.rotation, normalize(in.normal.xyz))), frame);
    out.slot = in.slot;
    return out;
}

fragment float4 equipmentFragment(
    Varyings in [[stage_in]], bool front [[front_facing]], constant FrameUniforms &frame [[buffer(1)]],
    constant SlotMaterial *slots [[buffer(4)]],
    texturecube<float> environment [[texture(2)]], texture2d<float> dfgTable [[texture(3)]]
) {
    SlotMaterial slot = slots[in.slot];
    Material m;
    m.albedo = slot.color.rgb;
    m.roughness = slot.color.a;
    m.metalness = slot.metalness.x;
    m.emissive = float3(0.0);
    float3 N = normalize(in.normal) * (front ? 1.0 : -1.0);
    return finish(shade(m, N, N, in.worldPosition, frame, environment, dfgTable), in.viewDepth, frame);
}

// ------------------------------------------------------------------------------- stage surfaces and cable segments

struct SurfaceVertex {
    float3 position [[attribute(0)]];
    float3 normal [[attribute(1)]];
    float2 uv [[attribute(2)]];
};

struct SurfaceUniforms {
    float4x4 model;
    /// The normal's matrix, a column per row of the first three.
    float4 normalMatrix[3];
    float4 color;
    /// rgb emissive, a metalness.
    float4 emissive;
    /// x is 1 when a texture multiplies the colour.
    float4 flags;
};

vertex Varyings surfaceVertex(
    SurfaceVertex in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]], constant SurfaceUniforms &surface [[buffer(2)]]
) {
    float3 world = (surface.model * float4(in.position, 1.0)).xyz;
    float3x3 normalMatrix = float3x3(surface.normalMatrix[0].xyz, surface.normalMatrix[1].xyz, surface.normalMatrix[2].xyz);
    Varyings out = project(world, normalMatrix * in.normal, frame);
    out.uv = in.uv;
    return out;
}

fragment float4 surfaceFragment(
    Varyings in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]], constant SurfaceUniforms &surface [[buffer(2)]],
    texture2d<float> albedo [[texture(0)]],
    texturecube<float> environment [[texture(2)]], texture2d<float> dfgTable [[texture(3)]]
) {
    constexpr sampler repeating(filter::linear, mip_filter::linear, address::repeat);
    Material m;
    m.albedo = surface.color.rgb;
    if (surface.flags.x > 0.5) m.albedo *= albedo.sample(repeating, in.uv).rgb;
    m.roughness = surface.color.a;
    m.metalness = surface.emissive.a;
    m.emissive = surface.emissive.rgb;
    float3 N = normalize(in.normal);
    return finish(shade(m, N, N, in.worldPosition, frame, environment, dfgTable), in.viewDepth, frame);
}

// ------------------------------------------------------------------------------------------------- floor grid lines

struct LineVertex {
    float3 position [[attribute(0)]];
    float3 color [[attribute(1)]];
};

struct LineVaryings {
    float4 position [[position]];
    float3 color;
    float viewDepth;
};

vertex LineVaryings lineVertex(LineVertex in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]]) {
    LineVaryings out;
    out.position = frame.viewProjection * float4(in.position, 1.0);
    out.color = in.color;
    out.viewDepth = -(frame.view * float4(in.position, 1.0)).z;
    return out;
}

fragment float4 lineFragment(LineVaryings in [[stage_in]], constant FrameUniforms &frame [[buffer(1)]]) {
    return finish(in.color, in.viewDepth, frame);
}
"""#
}
