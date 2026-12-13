import type Phaser from 'phaser';

// Insert once, between Phaser's texture fetch and SCREEN tint. No render
// target or canvas copy. Only our SCREEN quads have a nonzero second tint.
// Red/green = signed path offsets on the ground, UV step on isolated sprites.
// Blue = ground flag + blur amount. Canvas textures run from v=1 down to 0.
const fragmentProcess=`
if (abs(outTintEffect.a - 4.0) < .2 && outTintEffect.r > .001) {
    vec3 cfg = outTintEffect.bgr * 255.0;
    bool ground = cfg.b >= 127.5;
    float amount = (cfg.b - (ground ? 128.0 : 0.0)) / 127.0;
    vec2 center = texCoord;
    if (ground && any(greaterThan(abs(cfg.rg - 128.0), vec2(.5)))) {
        center += (cfg.rg - 128.0) * vec2(1., -1.) / 32768.0;
        fragColor = getTexture(center);
    }
    if (amount > .015) {
        vec2 px = ground ? vec2(1.0/1024.0) : cfg.rg/6000.0;
        vec2 u = px * (.64 + .68 * amount);
        vec2 v = vec2(u.x, -u.y);
        vec4 blur = (getTexture(center+u) + getTexture(center-u)
                   + getTexture(center+v) + getTexture(center-v)) * .25;
        fragColor = mix(fragColor, blur, amount * .80);
    }
}`;

export function depthShader(renderer:Phaser.Renderer.WebGL.WebGLRenderer){
  const node=renderer.renderNodes.getNode('BatchHandlerQuad') as Phaser.Renderer.WebGL.RenderNodes.BatchHandlerQuad|null;
  const pm=node?.programManager;
  if(!pm)return false;
  if(pm.getAddition('Glebia'))return true;
  const index=pm.getAdditionIndex('Tint'), texture=pm.getAdditionsByTag('TEXTURE')[0];
  if(!texture || pm.getAdditionIndex(texture.name)>=index)return false;
  pm.addAddition({name:'Glebia',additions:{fragmentProcess},tags:['GLEBIA']},index);
  return true;
}
