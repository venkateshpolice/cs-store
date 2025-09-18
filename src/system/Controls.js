import * as THREE from "three";

export default class Controls {
  constructor(camera, canvas) {
    this.camera = camera;
    this.canvas = canvas;

    this.isMouseDown = false;
    this.previousMousePosition = { x: 0, y: 0 };
    this.currentMousePosition = { x: 0, y: 0 };

    this.phi = 0;
    this.theta = 0;
    this.sensitivity = 0.01;

    this.isAnimating = false;
    this.animationStart = null;
    this.animationDuration = 1000;
    this.startPosition = new THREE.Vector3();
    this.startRotation = new THREE.Euler();
    this.targetPosition = new THREE.Vector3();
    this.targetRotation = new THREE.Euler();

    this.dampingFactor = 0.05;
    this.targetPhi = 0;
    this.targetTheta = 0;

    this.setupEventListeners();
    this.updateCameraRotation();
  }

  setupEventListeners() {
    this.canvas.addEventListener("mousedown", this.onMouseDown.bind(this));
    this.canvas.addEventListener("mousemove", this.onMouseMove.bind(this));
    this.canvas.addEventListener("mouseup", this.onMouseUp.bind(this));
    this.canvas.addEventListener("mouseleave", this.onMouseUp.bind(this));

    this.canvas.addEventListener("touchstart", this.onTouchStart.bind(this), {
      passive: false,
    });
    this.canvas.addEventListener("touchmove", this.onTouchMove.bind(this), {
      passive: false,
    });
    this.canvas.addEventListener("touchend", this.onTouchEnd.bind(this));

    this.canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  onMouseDown(event) {
    if (this.isAnimating) return;

    this.isMouseDown = true;
    this.previousMousePosition.x = event.clientX;
    this.previousMousePosition.y = event.clientY;
    this.currentMousePosition.x = event.clientX;
    this.currentMousePosition.y = event.clientY;

    // this.canvas.style.cursor = "grabbing";
    event.preventDefault();
  }

  onMouseMove(event) {
    if (!this.isMouseDown || this.isAnimating) return;

    this.currentMousePosition.x = event.clientX;
    this.currentMousePosition.y = event.clientY;

    const deltaX = this.currentMousePosition.x - this.previousMousePosition.x;
    const deltaY = this.currentMousePosition.y - this.previousMousePosition.y;

    this.targetTheta -= deltaX * this.sensitivity;
    this.targetPhi -= deltaY * this.sensitivity;

    this.targetPhi = Math.max(
      -Math.PI / 2 + 0.1,
      Math.min(Math.PI / 2 - 0.1, this.targetPhi)
    );

    this.previousMousePosition.x = this.currentMousePosition.x;
    this.previousMousePosition.y = this.currentMousePosition.y;

    event.preventDefault();
  }

  onMouseUp(event) {
    this.isMouseDown = false;
    // this.canvas.style.cursor = "grab";
    event.preventDefault();
  }

  onTouchStart(event) {
    if (this.isAnimating || event.touches.length !== 1) return;

    const touch = event.touches[0];
    this.isMouseDown = true;
    this.previousMousePosition.x = touch.clientX;
    this.previousMousePosition.y = touch.clientY;
    this.currentMousePosition.x = touch.clientX;
    this.currentMousePosition.y = touch.clientY;

    event.preventDefault();
  }

  onTouchMove(event) {
    if (!this.isMouseDown || this.isAnimating || event.touches.length !== 1)
      return;

    const touch = event.touches[0];
    this.currentMousePosition.x = touch.clientX;
    this.currentMousePosition.y = touch.clientY;

    const deltaX = this.currentMousePosition.x - this.previousMousePosition.x;
    const deltaY = this.currentMousePosition.y - this.previousMousePosition.y;

    this.targetTheta -= deltaX * this.sensitivity;
    this.targetPhi -= deltaY * this.sensitivity;

    this.targetPhi = Math.max(
      -Math.PI / 2 + 0.1,
      Math.min(Math.PI / 2 - 0.1, this.targetPhi)
    );

    this.previousMousePosition.x = this.currentMousePosition.x;
    this.previousMousePosition.y = this.currentMousePosition.y;

    event.preventDefault();
  }

  onTouchEnd(event) {
    this.isMouseDown = false;
    event.preventDefault();
  }

  updateCameraRotation() {
    this.phi += (this.targetPhi - this.phi) * this.dampingFactor;
    this.theta += (this.targetTheta - this.theta) * this.dampingFactor;

    const x = Math.cos(this.phi) * Math.sin(this.theta);
    const y = Math.sin(this.phi);
    const z = Math.cos(this.phi) * Math.cos(this.theta);

    this.camera.lookAt(
      this.camera.position.x + x,
      this.camera.position.y + y,
      this.camera.position.z + z
    );
  }
  moveTo(position, rotation = null, duration = 1000) {
    return new Promise((resolve) => {
      if (this.isAnimating) {
        console.warn("Animation already in progress");
        return resolve();
      }

      this.isAnimating = true;
      this.animationStart = performance.now();
      this.animationDuration = duration;

      // Store start state
      this.startPosition.copy(this.camera.position);
      this.startPhi = this.phi;
      this.startTheta = this.theta;

      // Set target position
      this.targetPosition.copy(position);

      // Handle rotation
      if (rotation) {
        this.targetPhi = rotation.x;
        this.targetTheta = rotation.y;
        this.targetRotation = new THREE.Euler(
          this.targetPhi,
          this.targetTheta,
          0,
          "YXZ"
        );
      } else {
        // Keep current rotation
        this.targetPhi = this.phi;
        this.targetTheta = this.theta;
        this.targetRotation = null;
      }

      const onComplete = () => {
        this.isAnimating = false;
        if (rotation) {
          this.phi = this.targetPhi;
          this.theta = this.targetTheta;
          this.updateCameraRotation();
        }
        resolve();
      };

      this.animationCompleteCallback = onComplete;
    });
  }

  lookAt(target, duration = 1000) {
    const direction = new THREE.Vector3()
      .subVectors(target, this.camera.position)
      .normalize();

    const phi = Math.asin(direction.y);
    const theta = Math.atan2(direction.x, direction.z);

    const targetRotation = new THREE.Euler(phi, theta, 0, "YXZ");

    return this.moveTo(this.camera.position.clone(), targetRotation, duration);
  }

  moveToAndLookAt(position, target, duration = 1000) {
    return new Promise((resolve) => {
      if (this.isAnimating) {
        console.warn("Animation already in progress");
        return resolve();
      }

      this.isAnimating = true;
      this.animationStart = performance.now();
      this.animationDuration = duration;

      // Store start position and rotation
      this.startPosition.copy(this.camera.position);
      this.startPhi = this.phi;
      this.startTheta = this.theta;

      // Set target position
      this.targetPosition.copy(position);

      // Calculate target rotation based on look-at point
      const direction = new THREE.Vector3()
        .subVectors(target, position)
        .normalize();

      // Calculate target angles
      this.targetPhi = Math.asin(direction.y);
      this.targetTheta = Math.atan2(direction.x, direction.z);

      // Create target rotation euler for the animation
      this.targetRotation = new THREE.Euler(
        this.targetPhi,
        this.targetTheta,
        0,
        "YXZ"
      );

      this.animationCompleteCallback = () => {
        // Ensure final values are set
        this.phi = this.targetPhi;
        this.theta = this.targetTheta;
        this.updateCameraRotation();
        this.isAnimating = false;
        resolve();
      };
    });
  }

  lookForward(direction = new THREE.Vector3(0, 0, 1)) {
    // const forward = new THREE.Vector3(0, 0, 1); // Forward direction in local space
    // forward.applyQuaternion(this.camera.quaternion);

    // const currentPos = this.camera.position;
    // const lookAtPoint = new THREE.Vector3(
    //   currentPos.x + forward.x * distance,
    //   currentPos.y + forward.y * distance,
    //   currentPos.z + forward.z * distance
    // );

    // this.camera.lookAt(lookAtPoint);

    const newForward = new THREE.Vector3(direction.x, direction.y, direction.z);
    newForward.applyQuaternion(this.camera.quaternion);

    this.phi = Math.asin(-newForward.y);
    this.theta = Math.atan2(newForward.x, newForward.z);
    this.targetPhi = this.phi;
    this.targetTheta = this.theta;
  }

  easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : (t - 1) * (2 * t - 2) * (2 * t - 2) + 1;
  }

  tick(delta) {
    if (this.isAnimating && this.animationStart !== null) {
      const elapsed = performance.now() - this.animationStart;
      const progress = Math.min(elapsed / this.animationDuration, 1);
      const easedProgress = this.easeInOutCubic(progress);

      // Interpolate position
      this.camera.position.lerpVectors(
        this.startPosition,
        this.targetPosition,
        easedProgress
      );

      // Interpolate rotation angles
      if (this.targetRotation) {
        this.phi = THREE.MathUtils.lerp(
          this.startPhi,
          this.targetPhi,
          easedProgress
        );
        this.theta = THREE.MathUtils.lerp(
          this.startTheta,
          this.targetTheta,
          easedProgress
        );
        this.updateCameraRotation(); // Apply the interpolated angles
      }

      if (progress >= 1) {
        this.camera.position.copy(this.targetPosition);
        if (this.targetRotation) {
          this.camera.rotation.copy(this.targetRotation);
        }

        if (this.animationCompleteCallback) {
          this.animationCompleteCallback();
          this.animationCompleteCallback = null;
        }
      }
    } else {
      this.updateCameraRotation();
    }
  }

  setSensitivity(sensitivity) {
    this.sensitivity = sensitivity;
  }

  setDampingFactor(damping) {
    this.dampingFactor = damping;
  }

  getCurrentRotation() {
    return { phi: this.phi, theta: this.theta };
  }

  setRotation(phi, theta) {
    this.phi = phi;
    this.theta = theta;
    this.targetPhi = phi;
    this.targetTheta = theta;
    this.updateCameraRotation();
  }

  dispose() {
    this.canvas.removeEventListener("mousedown", this.onMouseDown);
    this.canvas.removeEventListener("mousemove", this.onMouseMove);
    this.canvas.removeEventListener("mouseup", this.onMouseUp);
    this.canvas.removeEventListener("mouseleave", this.onMouseUp);
    this.canvas.removeEventListener("touchstart", this.onTouchStart);
    this.canvas.removeEventListener("touchmove", this.onTouchMove);
    this.canvas.removeEventListener("touchend", this.onTouchEnd);
    this.canvas.removeEventListener("contextmenu", (e) => e.preventDefault());
  }
}
