"use client";

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';

mapboxgl.accessToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;

const SOURCE_ID = 'bars';

function barsToGeoJSON(bars) {
  return {
    type: 'FeatureCollection',
    features: (bars || [])
      .filter((bar) => typeof bar.latitude === 'number' && typeof bar.longitude === 'number')
      .map((bar) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [bar.longitude, bar.latitude] },
        properties: {
          id: bar.id,
          name: bar.name || 'Unknown Bar',
          address: bar.formattedAddress || '',
        },
      })),
  };
}

export function BarMap({ bars, onBarSelect, selectedBarId }) {
  const mapContainer = useRef(null);
  const map = useRef(null);
  const dataRef = useRef(barsToGeoJSON(bars));
  const onBarSelectRef = useRef(onBarSelect);
  const popupRef = useRef(null);
  const hasFitBounds = useRef(false);

  useEffect(() => {
    onBarSelectRef.current = onBarSelect;
  }, [onBarSelect]);

  useEffect(() => {
    if (!mapContainer.current) return;

    const m = new mapboxgl.Map({
      container: mapContainer.current,
      // streets-v12 is a flat 2D style — far cheaper to render on mobile than the 3D "standard" style
      style: 'mapbox://styles/mapbox/streets-v12',
      center: [-6.2603, 53.3498], // Dublin
      zoom: 12,
      // Require two fingers to pan on touch devices so the map doesn't trap page scrolling
      cooperativeGestures: true,
      attributionControl: { compact: true },
    });
    map.current = m;

    m.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'top-right');

    m.on('load', () => {
      m.addSource(SOURCE_ID, {
        type: 'geojson',
        data: dataRef.current,
        cluster: true,
        clusterMaxZoom: 14,
        clusterRadius: 50,
      });

      m.addLayer({
        id: 'clusters',
        type: 'circle',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        paint: {
          'circle-color': '#FFC107',
          'circle-radius': ['step', ['get', 'point_count'], 16, 10, 20, 50, 26],
          'circle-stroke-width': 3,
          'circle-stroke-color': '#1a0f07',
        },
      });

      m.addLayer({
        id: 'cluster-count',
        type: 'symbol',
        source: SOURCE_ID,
        filter: ['has', 'point_count'],
        layout: {
          'text-field': ['get', 'point_count_abbreviated'],
          'text-font': ['DIN Pro Bold', 'Arial Unicode MS Bold'],
          'text-size': 13,
        },
        paint: { 'text-color': '#1a0f07' },
      });

      m.addLayer({
        id: 'unclustered-point',
        type: 'circle',
        source: SOURCE_ID,
        filter: ['!', ['has', 'point_count']],
        paint: {
          'circle-color': '#1a0f07',
          'circle-radius': 9,
          'circle-stroke-width': 3,
          'circle-stroke-color': '#FFC107',
        },
      });

      // Tapping a cluster zooms in to expand it
      m.on('click', 'clusters', (e) => {
        const features = m.queryRenderedFeatures(e.point, { layers: ['clusters'] });
        const clusterId = features[0].properties.cluster_id;
        m.getSource(SOURCE_ID).getClusterExpansionZoom(clusterId, (err, zoom) => {
          if (err) return;
          m.easeTo({ center: features[0].geometry.coordinates, zoom });
        });
      });

      // Tapping a bar opens a popup with a "View Wall" button
      m.on('click', 'unclustered-point', (e) => {
        const feature = e.features[0];
        const { id, name, address } = feature.properties;
        const coordinates = feature.geometry.coordinates.slice();

        const node = document.createElement('div');
        node.className = 'p-2';
        const title = document.createElement('h3');
        title.className = 'font-bold text-gray-900';
        title.textContent = name;
        node.appendChild(title);
        if (address) {
          const addr = document.createElement('p');
          addr.className = 'text-sm text-gray-600';
          addr.textContent = address;
          node.appendChild(addr);
        }
        const btn = document.createElement('button');
        btn.className = 'bar-popup-btn';
        btn.textContent = 'View Wall';
        btn.addEventListener('click', () => {
          popupRef.current?.remove();
          onBarSelectRef.current?.(id);
        });
        node.appendChild(btn);

        popupRef.current?.remove();
        popupRef.current = new mapboxgl.Popup({ offset: 12, maxWidth: '260px' })
          .setLngLat(coordinates)
          .setDOMContent(node)
          .addTo(m);
      });

      ['clusters', 'unclustered-point'].forEach((layer) => {
        m.on('mouseenter', layer, () => { m.getCanvas().style.cursor = 'pointer'; });
        m.on('mouseleave', layer, () => { m.getCanvas().style.cursor = ''; });
      });
    });

    return () => {
      popupRef.current?.remove();
      m.remove();
      map.current = null;
      hasFitBounds.current = false;
    };
  }, []);

  // Push new bar data into the existing source instead of rebuilding markers
  useEffect(() => {
    dataRef.current = barsToGeoJSON(bars);
    const m = map.current;
    if (!m) return;

    const source = m.getSource(SOURCE_ID);
    if (source) source.setData(dataRef.current);

    const features = dataRef.current.features;
    if (features.length > 0 && !hasFitBounds.current) {
      hasFitBounds.current = true;
      const bounds = new mapboxgl.LngLatBounds();
      features.forEach((f) => bounds.extend(f.geometry.coordinates));
      m.fitBounds(bounds, { padding: 48, maxZoom: 15, duration: 0 });
    }
  }, [bars]);

  useEffect(() => {
    if (!map.current || !selectedBarId) return;

    const bar = bars?.find((b) => b.id === selectedBarId);
    if (!bar || bar.latitude == null || bar.longitude == null) return;

    // The map is opened on demand. Start on the selected pub, without
    // animating across the world from the initial view.
    map.current.jumpTo({ center: [bar.longitude, bar.latitude], zoom: 14 });
  }, [selectedBarId, bars]);

  return (
    <div className="w-full h-full">
      <div ref={mapContainer} className="w-full h-full" />
      <style jsx global>{`
        .mapboxgl-popup-content {
          background: white;
          border-radius: 8px;
          box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
        }
        .mapboxgl-popup-tip {
          border-top-color: white;
        }
        .bar-popup-btn {
          display: block;
          width: 100%;
          margin-top: 8px;
          padding: 6px 12px;
          background: #ffc107;
          color: #1a0f07;
          font-weight: 600;
          font-size: 0.875rem;
          border-radius: 8px;
          cursor: pointer;
        }
        .bar-popup-btn:hover {
          background: #ffd454;
        }
      `}</style>
    </div>
  );
}
