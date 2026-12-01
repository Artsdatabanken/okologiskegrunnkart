import L, { LatLng } from "leaflet";
import { useNavigate } from "react-router-dom";
// -- WEBPACK: Load styles --
import "leaflet/dist/leaflet.css";
import React from "react";
import "./leaflet.css";
import "./TileLayer.CachedOverview";

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png")
});

const MAX_MAP_ZOOM_LEVEL = 20;
var map;

class Leaflet extends React.Component {
  componentDidMount() {
    this.wms = {};
    const options = {
      zoomControl: true,
      inertia: true,
      minZoom: 4,
      maxZoom: MAX_MAP_ZOOM_LEVEL
    };

    if (map) {
      map.off();
      map.remove();
    }
    map = L.map(this.mapEl, options);
    // For servere som bare støtter 900913
    L.CRS.EPSG900913 = Object.assign({}, L.CRS.EPSG3857);
    L.CRS.EPSG900913.code = "EPSG:900913";

    map.setView(
      [this.props.latitude, this.props.longitude],
      this.props.zoom * 1.8
    );
    map.on("click", e => {
      const latlng = e.latlng;
      this.props.onClick(latlng.lng, latlng.lat, this.map.getZoom());
    });
    map.on("load", e => {
      setTimeout(() => {
        map.invalidateSize();
      }, 0);
    });
    map.whenReady(() => {
      map.invalidateSize();
    });
    setTimeout(() => {
      map.invalidateSize();
    }, 5000);

    this.marker = L.marker([0, 0]);
    if (this.props.selectedLayer)
      this.updateMarker(this.props.selectedLayer.testkoordinater);
    this.marker.addTo(map);
    /*        </div>
                L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                }).addTo(map);
        */

    L.tileLayer(
      `https://gatekeeper2.geonorge.no/BaatGatekeeper/gk/gk.cache_wmts?&gkt=${this.props.token}&layer=egk&style=default&tilematrixset=EPSG%3A900913&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image%2Fpng&TileMatrix=EPSG%3A900913%3A{z}&TileCol={x}&TileRow={y}`,
      { opacity: 0.5 }
    ).addTo(map);

    L.tileLayer(
      `https://gatekeeper2.geonorge.no/BaatGatekeeper/gk/gk.cache_wmts?&gkt=${this.props.token}&layer=topo4&style=default&tilematrixset=EPSG%3A900913&Service=WMTS&Request=GetTile&Version=1.0.0&Format=image%2Fpng&TileMatrix=EPSG%3A900913%3A{z}&TileCol={x}&TileRow={y}`,
      { opacity: 0.2 }
    ).addTo(map);

    this.map = map;
  }

  erEndret(prevProps) {
    if (this.props.wms.wmsurl !== prevProps.wms.wmsurl) return true;
    if (this.props.wms.projeksjon !== prevProps.wms.projeksjon) return true;

    if (this.props.marker !== prevProps.marker) return true;
    if (this.props.token !== prevProps.token) return true;
    if (this.props.selectedLayer !== prevProps.selectedLayer) return true;
    if (
      this.props.selectedLayer.testkoordinater !==
      prevProps.selectedLayer.testkoordinater
    )
      return true;
  }

  componentDidUpdate(prevProps) {
    if (this.props.bounds !== prevProps.bounds) {
      const bounds = this.props.bounds;
      if (bounds) {
        this.map.flyToBounds(bounds);
      }
    }
    if (this.erEndret(prevProps)) {
      this.updateMap(this.props);
      return;
    }
  }

  updateMap(props) {
    if (!this.props.token) return; // not yet loaded
    this.updateMarker(props.selectedLayer.testkoordinater);
    this.syncWmsLayers(props.wms);
  }

  updateMarker(koords) {
    const tc = (koords || "").split(",").map(e => parseFloat(e));
    if (tc.length !== 2) return;
    try {
      const latlng = new LatLng(tc[1], tc[0]);
      this.marker.setLatLng(latlng);
    } catch (e) {
      console.error(e);
    }
  }

  syncUnderlag(kartlag, underlag) {
    if (!underlag) return;
    var url = this.makeWmsUrl(kartlag.wmsurl);
    let srs = "EPSG3857";
    if (kartlag.projeksjon) {
      srs = kartlag.projeksjon.replace(":", "");
    }

    if (!this.wmslayer) {
      this.wmslayer = L.tileLayer.cachedOverview("", {
        id: underlag.id,
        zoomThreshold: underlag.minzoom,
        layers: underlag.wmslayer,
        transparent: true,
        crs: L.CRS[srs],
        format: "image/png",
        maxZoom: MAX_MAP_ZOOM_LEVEL,
        maxNativeZoom: underlag.maxzoom,
        opacity: 0.95
      });
      this.map.addLayer(this.wmslayer);
    }
    this.wmslayer.options.id = underlag.id;
    this.wmslayer.setParams({ layers: underlag.wmslayer }, false);
    this.wmslayer.setUrl(url);
  }

  makeWmsUrl(url) {
    url = url.replace(/request=GetCapabilities/gi, "");
    url = url.replace(/service=WMS/gi, "");
    url = url.replace(/[&?]*$/gi, "");
    url = url.replace("{gkt}", this.props.token);
    url = url.replace(/srs=(?<srs>[^&]+)/i, "");
    return url;
  }

  syncWmsLayers(config) {
    if (!config || !config.underlag) return;
    const keys = config.underlag.reduce((acc, e) => {
      if (e.suggested) acc[e.wmslayer] = true;
      return acc;
    }, {});
    Object.keys(this.wms).forEach(key => {
      if (!keys[key]) this.map.removeLayer(this.wms[key]);
    });
    this.syncUnderlag(config, this.props.selectedLayer);
  }

  render() {
    return (
      <div
        style={{ zIndex: -100, cursor: "default" }}
        ref={ref => {
          this.mapEl = ref;
        }}
      />
    );
  }
}

function LeafletWithNavigate(props) {
  const navigate = useNavigate();
  return <Leaflet {...props} navigate={navigate} />;
}

export default LeafletWithNavigate;
