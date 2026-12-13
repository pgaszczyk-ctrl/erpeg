import * as T from 'three';

// One local volume around the player, with movement in the vertex shader.
// No per-particle allocation on each frame and no accumulation across map changes.
export function makeWeather(scene) {
  const count = 750;
  const points = new Float32Array(count * 3);
  for (let i = 0; i < points.length; i++) points[i] = (((Math.sin(i * 49.451 + 14.72) * 12345.7) % 1) + 1) % 1;
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.BufferAttribute(points, 3));
  const uniforms = {
    clock: { value: 0 },
    wind: { value: 1 },
    snow: { value: 1 },
    shade: { value: 1 },
    extent: { value: 20 },
  };
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float clock,wind,snow,extent;
    void main(){
      vec3 p=position;
      float t=clock*(1.+p.z*.34);
      p.y=fract(p.y-t*mix(14.,1.32,snow)/extent);
      p.x=fract(p.x+(clock*wind+snow*sin(t+position.x*26.)*.48)/extent);
      p.z=fract(p.z+snow*cos(t*.7+position.z*60.)*.38/extent);
      vec4 mv=modelViewMatrix*vec4((p-.5)*extent,1.);
      gl_Position=projectionMatrix*mv;
      gl_PointSize=clamp((.9+position.y)*extent/max(1.,-mv.z),1.6,4.7)*mix(2.4,1.,snow);
    }`,
    fragmentShader: `uniform float snow,shade;
    void main(){
      vec2 p=gl_PointCoord-.5;
      if(snow<.5){if(abs(p.x+.21*p.y)>.072)discard;}
      else if(length(p)>.43)discard;
      gl_FragColor=vec4(vec3(.86,.93,1.)*shade,mix(.37,.84,snow));
      #include <colorspace_fragment>
    }`,
  });
  const drops = new T.Points(geometry, material);
  drops.frustumCulled = false;
  scene.add(drops);
  const direction = new T.Vector3();
  return {
    update(weather, camera, time, night, fog, distance) {
      const kind = weather.kind;
      const snow = kind === 'snieg',
        storm = kind === 'burza' || kind === 'ulewa';
      drops.visible = snow || storm || kind === 'deszcz';
      fog.density = kind === 'mgla' ? 0.021 : storm ? 0.014 : snow ? 0.011 : kind === 'deszcz' ? 0.008 : 0.0053;
      if (!drops.visible) return;
      const extent = Math.max(16, Math.min(60, distance * 0.6 + 14));
      camera.getWorldDirection(direction);
      drops.position.copy(camera.position).addScaledVector(direction, extent * 0.43);
      geometry.setDrawRange(0, storm ? count : snow ? 540 : 360);
      uniforms.extent.value = extent;
      uniforms.clock.value = time;
      uniforms.snow.value = +snow;
      uniforms.shade.value = 1 - night * 0.47;
      uniforms.wind.value = Math.min(3, weather.wind * 0.13 + 0.26);
    },
  };
}
