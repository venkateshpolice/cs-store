import {
  WebGLRenderer,
  ACESFilmicToneMapping,
  LinearSRGBColorSpace,
  ReinhardToneMapping,
  SRGBColorSpace,
} from "three";

export default class Renderer {
  instance;
  container;

  constructor(container) {
    this.instance = new WebGLRenderer({ antialias: true });
    this.instance.setPixelRatio(window.devicePixelRatio);
    this.instance.outputColorSpace = SRGBColorSpace;
    // this.instance.outputColorSpace = LinearSRGBColorSpace;
    // this.instance.toneMapping = ACESFilmicToneMapping;
    // this.instance.toneMappingExposure = 5;
    this.container = container;
    this.container.append(this.instance.domElement);
  }

  get() {
    return this.instance;
  }

  setSize() {
    this.instance.setSize(
      this.container.clientWidth,
      this.container.clientHeight
    );
    this.instance.setPixelRatio(window.devicePixelRatio);
  }
}
