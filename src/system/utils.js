import {
  CircleGeometry,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  Vector3,
  REVISION,
  TextureLoader,
  RepeatWrapping,
  SRGBColorSpace
} from "three";
import { GLTFLoader } from "three/examples/jsm/Addons.js";
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import Raycast from "../3JsComponents/Raycast";
const THREE_PATH = `https://unpkg.com/three@0.${REVISION}.x`;
const DRACO_LOADER = new DRACOLoader().setDecoderPath(
  `${THREE_PATH}/examples/jsm/libs/draco/gltf/`,
);
//const DRACO_LOADER = new DRACOLoader().setDecoderPath('three/examples/jsm/libs/draco/');

function loadModel(path) {
  const textureLoader = new TextureLoader();
  const floorTexture = textureLoader.load("./assets/textures/floor.png");
  floorTexture.colorSpace = SRGBColorSpace;

  return new Promise((resolve, reject) => {
    const loader = new GLTFLoader();
    loader.setDRACOLoader(DRACO_LOADER);
    loader.load(
      path,
      (gltf) => {
        const model = gltf.scene;

        model.traverse((child) => {
          if (child.isMesh) {
            const mat = child.material;
            child.material.depthTest = true;
            child.material.depthWrite = true;
            child.material.transparent = false; // unless it needs to be
            if (child.name == 'floor') {
              child.material.map.dispose();
              child.material.map = floorTexture;
              child.material.map.wrapS = RepeatWrapping;
              child.material.map.wrapT = RepeatWrapping;
              child.material.map.repeat.set(1, 1);
              child.material.material = 1;
              child.material.roughness = 1;

            }

            child.material.colorSpace = LinearSRGBColorSpace;
            child.renderOrder = 1;
            child.castShadow = true;
            child.receiveShadow = true;
            child.material.needsUpdate = true;

          }
        });
        resolve(model);
      },
      (progress) => {
        // console.log(
        //   "Loading progress:",
        //   (progress.loaded / progress.total) * 100 + "%"
        // );
      },
      (error) => {
        console.error("Error loading model:", error);
        reject(error);
      }
    );
  });
}

function enableMarkers(model, markers) {
  const raycaster = new Raycast();
  const markerPositions = [];
  markers.forEach((obj) => {
    const down = new Vector3(0, -1, 0);
    const intersection = raycaster.cast(obj, model.children, down, true);
    let objj = {};
    objj.position = intersection[0].point;
    objj.name = obj.name;
    markerPositions.push(objj);
  });
  return placeMarkers(markerPositions);
}

function placeMarkers(markerPositions) {
  const markers = [];
  markerPositions.forEach((obj, i) => {
    const circle = new Mesh(
      new RingGeometry(0.2, 0.25, 32),
      new MeshBasicMaterial({
        color: 0xffffff,
        depthTest: true,
        depthWrite: false,
        transparent: true,
        opacity: 1,
      })
    );
    let reticle = new Mesh(
      new CircleGeometry(0.2, 32, 32),
      new MeshBasicMaterial({ color: 0xffffff, side: 2, depthTest: true, depthWrite: false, transparent: true, opacity: 0.1 })
    );
    reticle.renderOrder = 2;
    reticle.position.z = 0.01;
    reticle.name = `map${i}_Marker`;//obj.name[7]
    reticle.userData.poinerId = i;
    circle.add(reticle);
    let pos = obj.position;
    circle.rotation.x = -Math.PI / 2;
    circle.renderOrder = 2;
    circle.position.set(pos.x, pos.y + 0.02, pos.z);
    circle.scale.setScalar(0.5);
    window.scene.add(circle);
    markers.push(reticle);
  });
  return markers;
}

export { loadModel, enableMarkers };
