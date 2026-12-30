import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./globals.css";
import "./styles/adsrow-99-banner.css";
import "./styles/home-benefits.css";
import App from "./App";
import "./styles/loading-screen.css";

const rootElement = document.getElementById("root");
const app = (
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);

// The shared static 404 has a synthetic pathname and different navigation state.
(rootElement.hasChildNodes() && !rootElement.querySelector(".not-found-page") ? hydrateRoot(rootElement, app) : createRoot(rootElement).render(app));
