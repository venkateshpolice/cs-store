import { PerspectiveCamera, Vector3, Quaternion } from "three";

export default class Camera {
  instance;
  fov = 45;
  near = 0.1;
  far = 100;

  constructor(container) {
    const aspect = container.clientWidth / container.clientHeight;
    this.instance = new PerspectiveCamera(
      this.fov,
      aspect,
      this.near,
      this.far
    );
    this.instance.position.set(0, 0, 0);
  }

  get() {
    return this.instance;
  }

  setPosition(x, y, z) {
    this.instance.position.set(x, y, z);
  }

  setAspect(aspect) {
    this.instance.aspect = aspect;
    this.instance.updateProjectionMatrix();
  }

  // lookForward(distance = 10) {
  //   const forward = new Vector3(1, 0, -1);

  //   const quaternion = this.instance.quaternion;

  //   const direction = forward.clone().applyQuaternion(quaternion);

  //   const currentPos = this.instance.position;
  //   const lookAtPoint = new Vector3(
  //     currentPos.x + direction.x * distance,
  //     currentPos.y + direction.y * distance,
  //     currentPos.z + direction.z * distance
  //   );

  //   this.instance.lookAt(lookAtPoint);
  // }

  setFov(fov) {
    this.instance.fov = fov;
    this.instance.updateProjectionMatrix();
  }
}
