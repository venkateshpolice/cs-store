import "./style.css";
import Viewer from "./viewer";

const canvas = document.getElementById("app");
const viewer = new Viewer(canvas);
viewer.start();
