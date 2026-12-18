import * as T from "three";

// One water plane and one instanced flock, both driven by the simulation clock.
export class Coast extends T.Group {
  time = { value: 0 };
  gulls = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshBasicMaterial({ color: 0xfffef1 }),
    24,
  );
  private wing = new T.Object3D();
  constructor() {
    super();
    const water = new T.Mesh(
      new T.PlaneGeometry(270, 270),
      new T.ShaderMaterial({
        uniforms: { seconds: this.time },
        vertexShader: `varying vec3 world;
        void main(){vec4 p=modelMatrix*vec4(position,1.);world=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
        fragmentShader: `varying vec3 world;
      uniform float seconds;
      void main(){
        vec3 view=cameraPosition-world;
        float distanceXZ=length(view.xz);
        vec2 p=world.xz;
        float a=sin(p.y*3.2+sin(p.x*.73+seconds)+seconds*1.2);
        float b=cos(p.x*2.8+sin(p.y*4.-seconds*1.6)+seconds);
        float c=sin(p.y*6.-p.x*2.+seconds*1.35+2.*b);
        float wave=.52*a+.29*b+.19*c;
        vec3 sea=mix(vec3(.015,.29,.57),vec3(.09,.72,.83),.57+.32*wave);
        sea+=vec3(.66,.76,.81)*smoothstep(.69,.95,wave);
        sea=mix(sea,vec3(.79,.93,.99),smoothstep(31.,110.,distanceXZ));
        gl_FragColor=vec4(sea,1.);
      }`,
      }),
    );
    water.rotation.x = -Math.PI / 2;
    water.position.y = -3.2;
    this.gulls.frustumCulled = false;
    this.add(water, this.gulls);
  }
  animate(t: number) {
    this.time.value = t;
    for (let i = 0; i < 12; i++) {
      const a = t * 0.14 + i * 0.063 + Math.floor(i / 4) * 2.09;
      const r = 36 + 2 * Math.sin(i * 13);
      const flap = 0.23 + 0.51 * Math.sin(t * 4 + i * 1.8);
      for (let j = 0; j < 2; j++) {
        const k = j ? 1 : -1;
        this.wing.position.set(
          (r + 0.38 * k) * Math.sin(a),
          9 + Math.sin(1.4 * i + t * 0.7) * 1.3,
          (r + 0.38 * k) * Math.cos(a),
        );
        this.wing.rotation.set(-k * flap, a, 0, "YXZ");
        this.wing.scale.set(0.17, 0.058, 0.46);
        this.wing.updateMatrix();
        this.gulls.setMatrixAt(i * 2 + j, this.wing.matrix);
      }
    }
    this.gulls.instanceMatrix.needsUpdate = true;
  }
}
