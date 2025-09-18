import Camera from "./3JsComponents/Camera";
import Scene from "./3JsComponents/Scene";
import Renderer from "./3JsComponents/Renderer";

import Loop from "./system/Loop";
import Resizer from "./system/Resizer";
import Controls from "./system/Controls";

// import Raycast from "./3JsComponents/Raycast";
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';



import { enableMarkers, loadModel } from "./system/utils";
import {
  AmbientLight,
  DirectionalLight,
  Vector3,
  TextureLoader,
  SpriteMaterial,
  Sprite,
  Color,
  PointLight,
  PMREMGenerator,
  EquirectangularReflectionMapping,
  Raycaster,
  Vector2
} from "three";
import CubeMap from "./3JsComponents/CubeMap";
let storeObj = {}
storeObj.loader_status = true;

class Viewer {
  camera;
  scene;
  renderer;

  resizer;
  loop;
  controls;

  cubeMap;
  model;

  markersPos;
  sprites;

  raycaster;

  constructor(container) {
    this.renderer = new Renderer(container);
    this.canvas = this.renderer.get().domElement;
    this.camera = new Camera(container);
    this.scene = new Scene();
    window.scene = this.scene.get();
    this.prevPosOfMarker = null;


    const pmremGenerator = new PMREMGenerator(this.renderer.get());
    this.scene.get().environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // new RGBELoader().load('https://plugxrassets.s3.ap-south-1.amazonaws.com/static_assets/envmaps/env_2.hdr', function (hdrMap) {
    //   hdrMap.mapping = EquirectangularReflectionMapping;
    //   window.scene.environment = hdrMap;
    //   //window.scene.background = hdrMap; // use if you want transparent BG
    // });




    //this.raycaster = new Raycast();
    //this.mouse = new Vector3();

    // this.camera.setPosition(-8.68, 2, 1.12);

    this.resizer = new Resizer(container, this.camera, this.renderer);
    this.controls = new Controls(this.camera.get(), this.canvas);
    this.loop = new Loop(this.camera, this.scene, this.renderer);
    this.loop.updatable.push(this.controls);
    this.sceneIndex = 0;

    this.mapNames = ["map1", "map2", "map3", "map4", "map5", "map6", "map7", "map8", "map9", "map10", "map11", "map12", "map13", "map14"];

    this.lowCubeMap = new CubeMap(this.scene.get(), this.camera.get());
    this.loop.updatable.push(this.lowCubeMap);
    this.lowCubeMap.updateMaterial("map1", 0);

    this.highCubeMap = new CubeMap(this.scene.get(), this.camera.get());
    this.loop.updatable.push(this.highCubeMap);
    this.highCubeMap.upgradeMaterial("map1");

    this.controls.lookForward(new Vector3(1, 0, 0));


    this.markers = [];
    this.markersPos = [];
    this.sprites = [];
    this.clickableObj = [];

    this.viewPointers = [];
    this.productInfo = {
      productID: null,
      Quantity: null,
      ProductName: null
    };

    this.loadModelAsync();
    this.render();
    //this.addLights();

    this.enableNavigator();
    this.renderer.get().domElement.addEventListener("click", function (event) {
      this.onclick(event);
    }.bind(this));


    this.renderer.get().domElement.addEventListener("mousemove", function (event) {
      this.mousemove(event);
    }.bind(this));


    this.renderer.get().domElement.addEventListener("touchstart", function (event) {
      event.preventDefault();
      const touch = event.touches[0] || event.changedTouches[0];
      const fakeEvent = {
        clientX: touch.clientX,
        clientY: touch.clientY,
        type: "touchstart"
      };
      this.onclick(fakeEvent);
    }.bind(this));

    document.querySelector(".add-to-cart").addEventListener("click", () => {
      const input = document.getElementById("quantityInput");
      let Q_value = parseInt(input.value);
      this.productInfo.Quantity = Q_value
      this.handleAddToCart();

    });

    document.querySelector(".buy-now").addEventListener("click", () => {
      this.handleBuyNow();

    });

    this.iframeBaseURL = "https://apieksv1.evokemarketplace.com";
    //let host = window.location.hostname;
    // if (host.includes("dev"))
    //   this.iframeBaseURL = "https://devapi.evokemarketplace.com";
    // else
    //   this.iframeBaseURL = "https://apieksv1.evokemarketplace.com";


  }

  transitionAnimation(enableLookAt = false, lookAtTarget = null) {
    // 1️⃣ Keep old cubemap visible (do NOT hide it here)
    this.lowCubeMap.updateMaterial(this.mapNames[this.sceneIndex], 0);

    // Start loading new low + high cube textures in background


    // Poll loader status until finished
    const lowCubeMapLoader = setInterval(() => {

      if (storeObj.loader_status === true) {
        clearInterval(lowCubeMapLoader);

        this.highCubeMap.upgradeMaterial(this.mapNames[this.sceneIndex]);
        console.log("low loaded");
        this.highCubeMap.instance.visible = false;
        this.lowCubeMap.instance.visible = false;

        // Proceed with camera move first
        const pos = this.markersPos[this.sceneIndex];
        if (!enableLookAt) {
          this.controls.moveTo(new Vector3(pos.x, pos.y, pos.z), null, 750);
        }

        // 2️⃣ Only after move, fade to lowCubeMap
        setTimeout(() => {
          // Hide old highCubeMap, show lowCubeMap
          this.highCubeMap.instance.visible = false;
          this.lowCubeMap.instance.visible = true;
          this.lowCubeMap.fadeIn(500);

          // 3️⃣ Then transition from low → high
          setTimeout(() => {

            const highCubeMap = setInterval(() => {
              if (storeObj.loader_status === true) {
                console.log("high loaded");
                clearInterval(highCubeMap);
                this.lowCubeMap.fadeOut(500);
                setTimeout(() => {
                  this.lowCubeMap.instance.visible = false;
                  this.highCubeMap.instance.visible = true;
                }, 200);
              }
            });

          }, 200); // show low for 1s before upgrading
        }, 100); // wait until camera move done
      }
    }, 100);
  }

  enableNavigator() {
    const nextBtn = document.querySelector(".navigator-next");
    const backBtn = document.querySelector(".navigator-back");

    nextBtn.addEventListener("click", () => {
      this.sceneIndex += 1;
      this.sceneIndex = this.sceneIndex > 10 ? 4 : this.sceneIndex;
      storeObj.loader_status = false;
      this.transitionAnimation();
    });
    backBtn.addEventListener("click", () => {
      this.sceneIndex -= 1;
      this.sceneIndex = this.sceneIndex < 4 ? 10 : this.sceneIndex;
      storeObj.loader_status = false;
      this.transitionAnimation();
    });
  }

  async loadModelAsync() {
    try {
      this.model = await loadModel("/assets/store.glb");
      let markerPointArr = [];
      this.model.traverse((obj) => {

        if (obj.isMesh && obj.name.includes("Point")) {
          markerPointArr.push(obj);

          // obj.material.emissive = new Color("blue");
          // obj.material.emissiveIntensity = 10;
          // obj.material.needsUpdate = true;
          // this.markers.push(obj);
          // this.markersPos.push(obj.position);
        }

        if (obj.isMesh && obj.name.includes("Point")) {
          obj.visible = false;
        }

        if (obj.isMesh && obj.name.includes("Legacy") || obj.name.includes("Peach") || obj.name.includes("Oceanic") || obj.name.includes("pro_golfer")) {
          this.clickableObj.push(obj)
        }
      });
      markerPointArr.sort((a, b) => {
        const numA = parseInt(a.name.split('_')[1], 10);
        const numB = parseInt(b.name.split('_')[1], 10);
        return numA - numB;

      });
      markerPointArr.forEach((obj, i) => {
        this.markers.push(obj);
        this.markersPos.push(obj.position);
      });




      window.obj = this.model;
      const markerPos = this.markersPos[this.sceneIndex];
      this.camera.setPosition(markerPos.x, markerPos.y - 0.025, markerPos.z);
      this.viewPointers = enableMarkers(this.model, this.markers);
      this.addSprites();
      //this.model.position.set(0, -0.65, 0);
      this.scene.add(this.model);
    } catch (error) {
      console.error("Error loading model:", error);
    }
  }

  addSprites() {
    this.clickableObj.forEach((obj, i) => {
      const map = new TextureLoader().load("/assets/articleMarker.png");
      const material = new SpriteMaterial({ map: map, color: 0xdbe9f4 });
      const pos = obj.position;
      const sprite = new Sprite(material);
      sprite.name = obj.name;
      sprite.position.set(pos.x, pos.y + 0.01, pos.z);
      sprite.scale.setScalar(0.01);
      sprite.material.depthTest = true;
      sprite.material.depthWrite = false;
      sprite.renderOrder = 2;
      this.sprites.push(sprite);
      this.scene.add(sprite);
    });
  }

  mousemove(e) {
    document.body.style.cursor = 'default';
    let mouse = new Vector2();
    let out = { x: 0, y: 0 };
    out.x = e.clientX;
    out.y = e.clientY;
    const rect = this.renderer.get().domElement.getBoundingClientRect(); // Get the div's position and size
    mouse.x = ((out.x - rect.left) / rect.width) * 2 - 1;
    mouse.y = -(((out.y - rect.top) / rect.height) * 2 - 1);
    let raycaster = new Raycaster();
    raycaster.setFromCamera(mouse, this.camera.get());
    var intersects = raycaster.intersectObjects([...this.sprites, ...this.clickableObj], true);
    if (intersects.length > 0) {
      const objectName = intersects[0].object.name;
      document.body.style.cursor = 'pointer';
    }

  }

  onclick(e) {

    let mouse = new Vector2();
    let out = { x: 0, y: 0 };
    out.x = e.clientX;
    out.y = e.clientY;
    const rect = this.renderer.get().domElement.getBoundingClientRect(); // Get the div's position and size
    mouse.x = ((out.x - rect.left) / rect.width) * 2 - 1;
    mouse.y = -(((out.y - rect.top) / rect.height) * 2 - 1);
    let raycaster = new Raycaster();
    raycaster.setFromCamera(mouse, this.camera.get());
    var intersects = raycaster.intersectObjects([...this.sprites, ...this.viewPointers, ...this.clickableObj], true);
    if (intersects.length > 0) {
      const objectName = intersects[0].object.name;
      window.objj = intersects[0].object;
      // const objectIndex = parseInt(objectName[3]) - 1;
      const objectIndex = intersects[0].object.userData.poinerId;
      const targetPos = intersects[0].point;
      //console.log("Clicked on object:", objectName);

      //oceanic 241207007
      //pro_golfer 241204022
      //legecy rose black 241121003
      //legecy wealth 241205006

      if (objectName.includes("Legacy") || objectName.includes("Peach") || objectName.includes("Oceanic") || objectName.includes("pro_golfer")) {

        document.getElementById("modalOverlay").classList.add("active");
        document.getElementById("productModal").classList.add("active");
        document.body.style.overflow = "hidden";

        let productid = 241205006;
        if (objectName.includes("Peach_Watch"))
          productid = 241204024;

        if (objectName.includes("Legacy_Classic"))
          productid = 241121003;

        if (objectName.includes("Legacy_Wealth"))
          productid = 241205006;
        if (objectName.includes("Oceanic"))
          productid = 241207007;
        if (objectName.includes("pro_golfer"))
          productid = 241204022;

        this.fetchProduct(productid)

        if (objectIndex != this.sceneIndex) {
          this.sceneIndex = this.prevPosOfMarker;//objectIndex //nearest marker position
          //this.transitionAnimation(true, targetPos);
        }
        // this.controls.lookAt(
        //   new Vector3(targetPos.x, targetPos.y, targetPos.z)
        // );
      } else if (objectName.includes("Marker")) {
        if (objectIndex != this.sceneIndex) {
          this.sceneIndex = objectIndex;
          this.prevPosOfMarker = objectIndex;
          storeObj.loader_status = false;
          this.transitionAnimation();
        }
      }
    }
  }

  async fetchProduct(productID) {
    document.querySelector(".loader-container").style.display = "block";


    try {
      const response = await fetch(this.iframeBaseURL + "/api/product/getProductByID/" + productID);
      const result = await response.json();
      if (result.status === "success") {
        document.querySelector(".loader-container").style.display = "none";
        this.renderProduct(result.data);




      } else {
        console.error("API returned error:", result.message);
      }
    } catch (error) {
      console.error("Error fetching product:", error);
    }
  }




  handleAddToCart() {

    window.parent.postMessage(
      {
        type: 'ADD_TO_CART',
        payload: {
          productId: this.productInfo.productID,
          quantity: this.productInfo.Quantity, // or whatever quantity
          name: this.productInfo.ProductName,
        },
      },
      '*'
    );
  }

  handleBuyNow() {
    this.handleAddToCart();
    window.parent.postMessage(
      {
        type: 'BUY_NOW',
        payload: {
          productId: this.productInfo.productID,
          quantity: this.productInfo.Quantity, // or whatever quantity
          name: this.productInfo.ProductName,
        },
      },
      '*'
    );
  }



  renderProduct(data) {
    const product = data.ProductDetails;
    const attributes = data.Attributes;
    const photos = data.PhotosAndVideos;

    this.productInfo.productID = product.ProductID;
    this.productInfo.ProductName = product.ProductName;
    this.productInfo.Quantity = 1;

    document.getElementById("productName").innerText = product.ProductName;
    document.getElementById("productPrice").innerText = `$ ${product.PriceInUSD}`;
    document.getElementById("productDescription").innerText = product.ProductDescription;
    document.getElementById("sku").innerText = product.ProductSKU;
    document.getElementById("stockInfo").innerText = `In Stock: ${product.ProductStockQuantity}`;
    document.getElementById("StoreName").innerText = data.StoreDetails.StoreName;

    const mainImage = document.getElementById("mainImage");
    mainImage.src = photos[0].ImageMapPath;


    if (product.Primary3DUrl) {
      const modelViewer = document.querySelector("model-viewer");
      modelViewer.src = product.Primary3DUrl;
    }
    else {
      document.getElementById("toggle3d").style.display = 'none'
    }


    //modelViewer.src = "https://s3.ap-south-1.amazonaws.com/plugxrassets/uploads/webar/V757TQ/model.glb?a=vOZmH";


    const thumbnails = document.getElementById("thumbnails");
    thumbnails.innerHTML = "";
    photos.forEach(photo => {
      const img = document.createElement("img");
      img.src = photo.ImageMapPath;
      img.onclick = () => {
        mainImage.src = photo.ImageMapPath;
      };
      thumbnails.appendChild(img);
    });

    const attrDiv = document.getElementById("attributes");
    attrDiv.innerHTML = "";
    attributes.forEach(attr => {
      const div = document.createElement("div");
      div.innerText = `${attr.CategoryAttributeName}: ${attr.CategoryAttributeValues}`;
      attrDiv.appendChild(div);
    });
  }

  addLights() {
    // Soft ambient light for general brightness
    const ambientLight = new AmbientLight(0xffffff, 10); // warm ambient (light golden-orange)
    this.scene.get().add(ambientLight);

    // Golden-orange directional light simulating sunlight
    const directionalLight = new DirectionalLight(0xffffff, 2); // orange tone
    directionalLight.position.set(5, 10, 7);
    directionalLight.castShadow = true;
    this.scene.get().add(directionalLight);

    // Optional: A point light for internal glow (from inside the model)
    const pointLight = new PointLight(0xffffff, 1.5, 10); // warm yellow-orange
    pointLight.position.set(0, 1, 0); // adjust based on model center
    this.scene.get().add(pointLight);
  }

  render() {
    this.renderer.get().render(this.scene.get(), this.camera.get());
  }

  start() {
    this.loop.start();
  }

  stop() {
    this.loop.stop();
  }
}
export { storeObj }
export default Viewer;
