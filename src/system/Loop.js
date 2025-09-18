import { Clock } from "three";

export default class Loop {
  camera;
  scene;
  renderer;
  controls;

  updatable;

  constructor(camera, scene, renderer) {
    this.camera = camera.get();
    this.scene = scene.get();
    this.renderer = renderer.get();
    this.clock = new Clock();

    this.updatable = [];
  }

  start() {
    this.renderer.setAnimationLoop(() => {
      this.tick();
      this.renderer.render(this.scene, this.camera);
    });
  }

  stop() {
    this.renderer.setAnimationLoop(null);
  }
  tick() {
    const delta = this.clock.getDelta();
    for (const obj of this.updatable) {
      obj.tick(delta);
    }
  }
}
