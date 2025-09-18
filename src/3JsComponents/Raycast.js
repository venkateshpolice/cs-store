// import * as THREE from "three";
import { Raycaster, Vector3, Quaternion } from "three";

class Raycast {
  constructor() {
    this.raycaster = new Raycaster();

    this.config = {
      maxDistance: 100,
      threshold: 0.1,
      recursive: true,
    };
  }

  cast(sourceObject, targetObjects, direction, firstOnly = false) {
    const sourcePosition = new Vector3();
    sourceObject.getWorldPosition(sourcePosition);

    const sourceQuaternion = new Quaternion();
    sourceObject.getWorldQuaternion(sourceQuaternion);

    const worldDirection = direction
      .clone()
      .normalize()
      .applyQuaternion(sourceQuaternion);

    this.raycaster.set(sourcePosition, worldDirection);
    this.raycaster.far = this.config.maxDistance;
    this.raycaster.params.Points.threshold = this.config.threshold;
    this.raycaster.params.Line.threshold = this.config.threshold;

    const intersections = this.raycaster.intersectObjects(
      targetObjects,
      this.config.recursive
    );

    return firstOnly ? intersections.slice(0, 1) : intersections;
  }

  getFirst(sourceObject, targetObjects, direction) {
    const intersections = this.cast(
      sourceObject,
      targetObjects,
      direction,
      true
    );
    return intersections.length > 0 ? intersections[0] : null;
  }

  castFromCamera(camera, mouse, targetObjects, firstOnly = false) {
    this.raycaster.setFromCamera(mouse, camera);
    this.raycaster.far = this.config.maxDistance;
    this.raycaster.params.Points.threshold = this.config.threshold;
    this.raycaster.params.Line.threshold = this.config.threshold;

    const intersections = this.raycaster.intersectObjects(
      targetObjects,
      this.config.recursive
    );

    return firstOnly ? intersections.slice(0, 1) : intersections;
  }

  getFirstFromCamera(camera, mouse, targetObjects) {
    const intersections = this.castFromCamera(
      camera,
      mouse,
      targetObjects,
      true
    );
    return intersections.length > 0 ? intersections[0] : null;
  }

  getRaycaster() {
    return this.raycaster;
  }
}

export default Raycast;
