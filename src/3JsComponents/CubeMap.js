import {
  BoxGeometry,
  TextureLoader,
  MeshBasicMaterial,
  BackSide,
  Mesh,
  SRGBColorSpace,
  RepeatWrapping,
  LoadingManager,
  ClampToEdgeWrapping,
  LinearFilter
} from "three";
import { storeObj } from "../viewer";
const loadingManager = new LoadingManager();

loadingManager.onStart = function (url, itemsLoaded, itemsTotal) {
  storeObj.loader_status = false;
  document.getElementById('pageLoader').style.display = 'block';
};
loadingManager.onProgress = function (url, itemsLoaded, itemsTotal) {
  document.getElementById('pageLoader').style.display = 'block';
};
loadingManager.onLoad = function () {
  storeObj.loader_status = true;
  document.getElementById('pageLoader').style.display = 'none';
};
const texture_loader = new TextureLoader(loadingManager);
export default class CubeMap {
  instance;
  camera;
  isFading = false;
  fadeSpeed = 0.05;
  targetOpacity = 1;
  currentOpacity = 1;

  constructor(scene, camera, map = "map1", visible = "true") {
    this.camera = camera;

    const geometry = new BoxGeometry(1, 1, 1);
    geometry.rotateY(Math.PI / 2);
    this.instance = new Mesh(geometry, []);
    this.updateMaterial(map);
    // this.instance.castShadow = false;
    // this.instance.receiveShadow = false;
    // this.instance.frustumCulled = false;
    this.instance.renderOrder = 0;
    this.instance.visible = visible;

    scene.add(this.instance);
  }

  updateMaterial(map, opacity = 1) {
    const pathSuffix = `/assets/lowTextures/${map}`;
    this.materialUpdation(opacity, pathSuffix, "png");
  }

  upgradeMaterial(map, opacity = 1) {
    const pathSuffix = `/assets/textures/${map}`;
    this.materialUpdation(opacity, pathSuffix, "png");
  }

  materialUpdation(opacity, pathSuffix, ext) {

    const faces = ["r", "l", "u", "d", "b", "f"];
    const materials = faces.map((face) => {
      const path = `${pathSuffix}/${face}.${ext}`;
      return new MeshBasicMaterial({
        map: texture_loader.load(path, (texture) => {
          texture.colorSpace = SRGBColorSpace;

          // ✅ Always clamp to avoid bleeding
          texture.wrapS = ClampToEdgeWrapping;
          texture.wrapT = ClampToEdgeWrapping;

          // ✅ Disable mipmap bleeding
          texture.generateMipmaps = false;
          texture.minFilter = LinearFilter;
          texture.magFilter = LinearFilter;

          // ✅ Tiny UV nudge to hide seams
          const epsilon = 0.001;
          texture.repeat.set(1 - 2 * epsilon, 1 - 2 * epsilon);
          texture.offset.set(epsilon, epsilon);

          // ✅ Flip logic (keep it AFTER epsilon fix)
          if (face !== "u" && face !== "d") {
            texture.repeat.x *= -1;
            texture.offset.x = 1 - texture.offset.x;
          } else {
            texture.repeat.y *= -1;
            texture.offset.y = 1 - texture.offset.y;
          }
        }),
        transparent: true,
        opacity: opacity,
        side: BackSide,
        depthWrite: false,
      });
    });

    if (this.instance) {
      if (Array.isArray(this.instance.material)) {
        this.instance.material.forEach((material) => {
          if (material.map) material.map.dispose();
          material.dispose();
        });
      }

      this.instance.material = materials;
    }
  }

  updatePosition() {
    if (this.camera && this.instance) {
      const cameraPos = this.camera.position;
      this.instance.position.set(cameraPos.x, cameraPos.y, cameraPos.z);
    }
  }

  tick() {
    this.updatePosition();
    if (this.isFading) {
      this.fadeAnimation();
    }
  }

  fadeIn(duration = 1000) {
    this.isFading = true;
    this.fadeSpeed = 1 / (duration / 16.67); // Convert duration to frames
    this.targetOpacity = 1;
    this.currentOpacity = 0;

    if (this.instance && this.instance.material) {
      this.instance.visible = true;

      // Ensure material is an array
      const materials = Array.isArray(this.instance.material)
        ? this.instance.material
        : [this.instance.material];

      materials.forEach((material) => {
        material.transparent = true;
        material.visible = true;
        material.opacity = 0;
      });
    }
  }

  fadeOut(duration = 1000) {
    this.isFading = true;
    this.fadeSpeed = 1 / (duration / 16.67); // Convert duration to frames
    this.targetOpacity = 0;
    this.currentOpacity = 1;

    if (this.instance && this.instance.material) {
      // Ensure material is an array
      const materials = Array.isArray(this.instance.material)
        ? this.instance.material
        : [this.instance.material];

      materials.forEach((material) => {
        material.transparent = true;
      });
    }
  }

  fadeAnimation() {
    if (!this.instance || !this.instance.material) return;

    // Ensure material is an array
    const materials = Array.isArray(this.instance.material)
      ? this.instance.material
      : [this.instance.material];

    const opacityChange = this.fadeSpeed;

    if (this.targetOpacity > this.currentOpacity) {
      // Fading in
      this.currentOpacity += opacityChange;
      if (this.currentOpacity >= this.targetOpacity) {
        this.currentOpacity = this.targetOpacity;
        this.isFading = false;
      }
    } else {
      // Fading out
      this.currentOpacity -= opacityChange;
      if (this.currentOpacity <= this.targetOpacity) {
        this.currentOpacity = this.targetOpacity;
        this.isFading = false;
      }
    }

    // Apply opacity to all materials
    materials.forEach((material) => {
      material.opacity = this.currentOpacity;
    });
  }
}
