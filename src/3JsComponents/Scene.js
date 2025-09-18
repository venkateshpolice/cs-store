import { Scene as ThreeScene } from "three";

export default class Scene {
  instance;

  constructor() {
    this.instance = new ThreeScene();
  }

  get() {
    return this.instance;
  }

  add(object) {
    this.instance.add(object);
  }

  remove(object) {
    this.instance.remove(object);
  }

  clear() {
    this.instance.clear();
  }
}
