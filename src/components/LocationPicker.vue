<!-- description: The choice of a place, in the side panel: a map to touch or to search, or its coordinates without a connection, and the geolocation. -->
<template>
  <div class="picker" :class="viewType" @submit.prevent>
    <p class="why">{{ $t('locationPicker.explanation') }}</p>

    <div v-if="isOnline" id="map-container"><div id="map-canvas"></div>
      <button type="button" class="locate" :class="{ searching: geolocationStatus === 'searching' }" :aria-label="$t('locationPicker.geolocation.recenter')" :title="$t('locationPicker.geolocation.recenter')" @click="locate"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="6.6" /><path d="M12 2.6v2.8M12 18.6v2.8M2.6 12h2.8M18.6 12h2.8" /><circle class="here" cx="12" cy="12" r="3.1" /></svg></button>
    </div>
    <div v-else class="by-hand">
      <p>{{ $t('locationPicker.offline') }}</p>
      <label><span>{{ $t('locationPicker.latitude') }}</span><input v-model="tempLatitude" type="number" inputmode="decimal" autocomplete="off" placeholder="0" min="-90" max="90"></label>
      <label><span>{{ $t('locationPicker.longitude') }}</span><input v-model="tempLongitude" type="number" inputmode="decimal" autocomplete="off" placeholder="0" min="-180" max="180"></label>
      <label><span>{{ $t('locationPicker.name') }}</span><input v-model="tempLocation" type="text" autocomplete="off" :placeholder="$t('locationPicker.optional')" @keyup.enter="save"></label>
    </div>

    <div class="chosen">
      <p v-if="markerPlaced"><b v-if="tempLocation">{{ tempLocation }}</b><span>{{ formatShortCoordinates(tempLatitude, tempLongitude) }}</span></p>
      <p v-else>{{ $t('locationPicker.clickMap') }}</p>
      <button v-if="markerPlaced || !isOnline" type="button" class="main" :disabled="isFetchingName" @click="save"><spinIcon v-if="isFetchingName" class="spin" fill="currentColor" />{{ $t('locationPicker.validate') }}</button>
    </div>

    <div class="around">
      <div class="switch">
        <label for="follow-place">{{ geolocationText }}</label>
        <button v-if="enableGeolocation && geolocationStatus === 'success' && positionChanged" type="button" class="recenter" @click="acceptNewGeolocation()">{{ $t('locationPicker.geolocation.recenter') }}</button>
        <input id="follow-place" v-model="enableGeolocation" type="checkbox" role="switch">
      </div>
      <p v-if="geolocationError" class="error">{{ $t(`locationPicker.geolocation.errors.${geolocationError}`) }}
        <button v-if="geolocationError !== 'denied'" type="button" class="link" @click="getGeolocation()">{{ $t('locationPicker.geolocation.retry') }}</button>
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick, computed, onUnmounted, toRaw, watch } from 'vue';
import { useContextStore } from '@/stores/contextStore';
import { storeToRefs } from 'pinia';
import { useI18n } from 'vue-i18n';
import { useConfigStore } from '@/stores/configStore';
import { count } from '@/utils/count';

// Import OpenLayers modules directly
import Map from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import OSM from 'ol/source/OSM';
import { fromLonLat, toLonLat } from 'ol/proj';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import { Style, Icon, Circle, Fill, Stroke } from 'ol/style';
import ZoomControl from 'ol/control/Zoom';

// Icons
import mapMarkerCyanIcon from '@/assets/icon/map-marker-cyan.png';
import mapMarkerYellowIcon from '@/assets/icon/map-marker-yellow.png';
import spinIcon from '@/assets/icon/spin-icon.svg';

// Store setup
const contextStore = useContextStore();
const { latitude, longitude, enableGeolocation, geolocationStatus, tempLatitude, tempLongitude, tempLocation, geolocationLatitude, geolocationLongitude, positionChanged } = storeToRefs(contextStore);
const { getGeolocation } = contextStore;

const configStore = useConfigStore();

// Composables
const i18n = useI18n();

// Refs
const isOnline = ref(false);
const map = ref(null);
const view = ref(null);
const vectorSource = ref(null);
const markerFeature = ref(null);
const geolocationFeature = ref(null);
const zoomLevel = ref(contextStore.longitude ? 5 : 4);
const geocoder = ref(null);
const mapInitialized = ref(false);
const ntTileLayer = ref(null);

// What the geolocation is doing, and what went wrong
const ERRORS = { 'permission denied': 'denied', 'position unavailable': 'unavailable', timeout: 'timeout', error: 'error' };
const geolocationError = computed(() => ERRORS[geolocationStatus.value]);
const geolocationText = computed(() => i18n.t(`locationPicker.geolocation.${!enableGeolocation.value ? 'enable' : geolocationStatus.value === 'searching' ? 'searching' : geolocationStatus.value === 'success' ? 'detected' : 'enabled'}`));

// Fetching place name state
const isFetchingName = ref(false);

// NT zone overlay — draws vertical degree lines and zone labels on the map canvas
const drawNTZones = (event) => {
  const ctx = event.context;
  if (!ctx || !map.value) return;

  const pixelRatio = event.frameState.pixelRatio || window.devicePixelRatio || 1;
  const zoom = event.frameState.viewState.zoom;
  const mapSize = map.value.getSize();
  if (!mapSize) return;
  const [mapWidth, mapHeight] = mapSize;

  // Visible longitude range
  const bl = toLonLat(map.value.getCoordinateFromPixel([0, mapHeight]));
  const tr = toLonLat(map.value.getCoordinateFromPixel([mapWidth, 0]));
  if (!bl || !tr) return;

  ctx.save();

  // --- CURRENT ZONE HIGHLIGHT ---
  const currentLon = tempLongitude.value ?? longitude.value ?? 0;
  const zone = Math.trunc(currentLon);
  const zoneLabel = zone === 0 ? 'NTZ' : `NT${zone > 0 ? '+' : ''}${zone}`;

  // Band boundaries: NTZ spans -1→+1 (2°), others span 1°
  let bandStart, bandEnd;
  if (zone === 0)       { bandStart = -1; bandEnd = 1; }
  else if (zone > 0)    { bandStart = zone; bandEnd = zone + 1; }
  else                  { bandStart = zone - 1; bandEnd = zone; }

  const pBandL = map.value.getPixelFromCoordinate(fromLonLat([bandStart, 0]));
  const pBandR = map.value.getPixelFromCoordinate(fromLonLat([bandEnd, 0]));

  if (pBandL && pBandR) {
    const xL = Math.min(pBandL[0], pBandR[0]) * pixelRatio;
    const xR = Math.max(pBandL[0], pBandR[0]) * pixelRatio;
    const bandW = xR - xL;

    // Subtle yellow fill
    ctx.fillStyle = 'rgba(250, 195, 0, 0.10)';
    ctx.fillRect(xL, 0, bandW, mapHeight * pixelRatio);

    // Reference border — solid yellow line on the side that names the zone:
    // zone > 0 → left edge (lon = zone), zone < 0 → right edge (lon = zone), NTZ → prime meridian
    const pRef = map.value.getPixelFromCoordinate(fromLonLat([zone, 0]));
    if (pRef) {
      const xRef = pRef[0] * pixelRatio;
      ctx.setLineDash([]);
      ctx.lineWidth = 2.5 * pixelRatio;
      ctx.strokeStyle = 'rgba(250, 195, 0, 0.5)';
      ctx.beginPath();
      ctx.moveTo(xRef, 0);
      ctx.lineTo(xRef, mapHeight * pixelRatio);
      ctx.stroke();
    }

    // Zone label badge — centered in the visible portion of the band
    // Clamp to map edges so the badge stays on screen even when band is partially off
    const visibleXL = Math.max(xL, 0);
    const visibleXR = Math.min(xR, mapWidth * pixelRatio);
    if (visibleXR > visibleXL) {
      const centerX = (visibleXL + visibleXR) / 2;
      const labelFontSize = 13 * pixelRatio;
      ctx.font = `600 ${labelFontSize}px Poppins, sans-serif`;
      const textW = ctx.measureText(zoneLabel).width;
      const padX = 9 * pixelRatio;
      const padY = 3 * pixelRatio;
      const badgeW = textW + padX * 2;
      const badgeH = labelFontSize + padY * 2;
      // Keep badge fully within horizontal bounds
      const badgeX = Math.max(4 * pixelRatio, Math.min(centerX - badgeW / 2, mapWidth * pixelRatio - badgeW - 4 * pixelRatio));
      // Place at the bottom of the map
      const badgeY = mapHeight * pixelRatio - badgeH - 10 * pixelRatio;

      // Badge background
      ctx.fillStyle = '#F3C843';
      ctx.beginPath(); ctx.roundRect(badgeX, badgeY, badgeW, badgeH, badgeH / 2); ctx.fill();

      // Badge text
      ctx.fillStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText(zoneLabel, badgeX + padX, badgeY + padY);
    }
  }

  // --- DEGREE LINES (zoom >= 5 only) ---
  if (zoom >= 5) {
    const lonStart = Math.floor(bl[0]) - 1;
    const lonEnd = Math.ceil(tr[0]) + 1;

    ctx.lineWidth = 1.5 * pixelRatio;
    ctx.setLineDash([3 * pixelRatio, 4 * pixelRatio]);
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.20)';

    for (let lon = lonStart; lon <= lonEnd; lon++) {
      const pLine = map.value.getPixelFromCoordinate(fromLonLat([lon, 0]));
      if (!pLine) continue;
      const x = pLine[0] * pixelRatio;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, mapHeight * pixelRatio);
      ctx.stroke();
    }
  }

  ctx.restore();
};

// Format coordinates in short format (e.g., "lat 45.12, long 2.34")
const formatShortCoordinates = (lat, lon) => {
  const latFormatted = parseFloat(lat).toFixed(2);
  const lonFormatted = parseFloat(lon).toFixed(2);
  return `lat ${latFormatted}, long ${lonFormatted}`;
};

// Update the pointerCoordinates computed property
const pointerCoordinates = computed(() => {
  if (tempLatitude.value && tempLongitude.value) {
    return fromLonLat([parseFloat(tempLongitude.value), parseFloat(tempLatitude.value)]);
  }
  return null;
});

const markerPlaced = computed(() => {
  return tempLatitude.value && tempLongitude.value;
});

const updateOnlineStatus = () => {
  isOnline.value = window.navigator.onLine;
  if (isOnline.value) {
    // If coming back online, reinitialize the map
    nextTick(() => {
      initMap();
    });
  }
};

const initGeocoder = async () => {
  const { default: Geocoder } = await import('ol-geocoder');
  // Rest of your geocoder initialization code
  if (!map.value) {
    console.warn('Map not available, skipping geocoder setup');
    return;
  }
  
  geocoder.value = new Geocoder('nominatim', {
    provider: 'photon',
    lang: i18n.locale.value || 'en',
    placeholder: i18n.t('locationPicker.searchPlaceholder'),
    targetType: 'text-input',
    preventMarker: true,
    limit: 3,
    keepOpen: true
  });
  
  geocoder.value.on('addresschosen', (evt) => {
    tempLocation.value = evt.place.address.city || evt.place.address.name || evt.place.address.state || evt.place.address.country;
    const coordinates = evt.coordinate;
    if (coordinates && view.value) {
      view.value.setZoom(12);
      tempLatitude.value = toLonLat(coordinates)[1];
      tempLongitude.value = toLonLat(coordinates)[0];
    }
    
    // Clear the geocoder input
    const input = document.getElementById('gcd-input-query');
    if (input) {
      input.value = '';
    }
    
    // Hide the search button after selection
    const searchButton = document.querySelector('.gcd-txt-search');
    if (searchButton) {
      searchButton.style.display = 'none';
    }
  });
  
  map.value.addControl(geocoder.value);
  
  // AUTOCOMPLETE
  nextTick(() => {
    const setupAutocomplete = () => {
      const input = document.getElementById('gcd-input-query');
      if (input && geocoder.value) {
        const triggerAutocomplete = debounce(() => {
          if (input.value.length >= 3) {
            input.dispatchEvent(new KeyboardEvent('keypress', { keyCode: 13 }));
          }
        }, 700);
        
        input.addEventListener('input', triggerAutocomplete, { bubbles: true, capture: true });
        
        // Show search button when user starts typing
        input.addEventListener('input', () => {
          const searchButton = document.querySelector('.gcd-txt-search');
          if (searchButton) {
            searchButton.style.display = 'block';
          }
        });
      } else {
        // If the input is not found, retry after a short delay
        setTimeout(setupAutocomplete, 100);
      }
    };
    
    setupAutocomplete();
  });
};

const save = async () => {
  // If no name is set, fetch it automatically
  if (!tempLocation.value && tempLatitude.value && tempLongitude.value) {
    isFetchingName.value = true;
    const placeName = await contextStore.fetchPlaceNameForCoordinates(tempLatitude.value, tempLongitude.value);
    if (placeName) {
      tempLocation.value = placeName;
    }
    isFetchingName.value = false;
  }
  
  contextStore.saveLocation();
  count('Place', 'choose', props.viewType === 'spiral' ? '13moons' : 'time'); // that there is one, not which
  emit('close');
  emit('save');
};

const initialPosition = ref({
  lat: tempLatitude.value,
  lng: tempLongitude.value
});

const hasPositionChanged = computed(() => {
  return initialPosition.value.lat !== tempLatitude.value || 
         initialPosition.value.lng !== tempLongitude.value;
});

const shouldShowForm = computed(() => {
  // Show form if:
  // 1. Welcome mode is on for current view type (spiral or clock)
  // 2. OR No initial position was set (new location selection)
  // 3. OR if position has changed from initial position
  return (props.viewType === 'spiral' && configStore.spiralWelcomeMode) || 
         (props.viewType === 'clock' && configStore.clockWelcomeMode) || 
         !initialPosition.value.lat || 
         hasPositionChanged.value;
});

// Touching the blue dot is choosing it, as the button does
const isOnBlueDot = pixel => map.value.forEachFeatureAtPixel(pixel, feature => toRaw(feature) === toRaw(geolocationFeature.value), { hitTolerance: 10 });

// Update handleMapClick to track position changes
const handleMapClick = (event) => {
  if (isOnBlueDot(event.pixel)) return acceptNewGeolocation();
  const clickedCoord = event.coordinate;
  const lonLat = toLonLat(clickedCoord);
  
  // Only clear location name if position has significantly changed
  if (Math.abs(tempLatitude.value - parseFloat(lonLat[1])) > 0.1 || 
      Math.abs(tempLongitude.value - parseFloat(lonLat[0])) > 0.1) {
    tempLocation.value = '';
  }
  
  tempLatitude.value = parseFloat(lonLat[1]);
  tempLongitude.value = parseFloat(lonLat[0]);
  nameSoon();
};

// The name follows the pin, once it rests. It is asked for one place at a time, and dropped if the pin has moved on
let resting = 0;
const nameSoon = () => {
  clearTimeout(resting);
  const north = tempLatitude.value, east = tempLongitude.value;
  resting = setTimeout(async () => {
    const name = await contextStore.fetchPlaceNameForCoordinates(north, east);
    if (name && north === tempLatitude.value && east === tempLongitude.value) tempLocation.value = name;
  }, 600);
};
onUnmounted(() => clearTimeout(resting));

const acceptNewGeolocation = () => {
  tempLatitude.value = geolocationLatitude.value;
  tempLongitude.value = geolocationLongitude.value;
  tempLocation.value = '';
  nameSoon();
  const newCoordinates = fromLonLat([tempLongitude.value, tempLatitude.value]);
  if (view.value) {
    view.value.setCenter(newCoordinates);
    view.value.setZoom(12);
  }
}

// The pin comes to where one is, as soon as it is known: the name of the place takes longer. The first time, the browser asks for its permission
let isAsked = false;
const locate = async () => {
  if (geolocationLatitude.value != null) return acceptNewGeolocation();
  isAsked = true;
  await getGeolocation();
  isAsked = false;
};
watch(geolocationLatitude, north => { if (isAsked && north != null) nextTick(acceptNewGeolocation); });

// Update the geolocationCoordinates computed property
const geolocationCoordinates = computed(() => {
  if (geolocationLatitude.value && geolocationLongitude.value) {
    return fromLonLat([parseFloat(geolocationLongitude.value), parseFloat(geolocationLatitude.value)]);
  }
  return null;
});

const safeDestroyMap = (map) => {
  if (!map) return;
  
  try {
    const mapTarget = map.getTarget();
    if (mapTarget) {
      // Remove all listeners
      map.setTarget(null);
      // Clear target element
      if (typeof mapTarget === 'string') {
        const element = document.getElementById(mapTarget);
        if (element) {
          element.innerHTML = '';
        }
      }
    }
  } catch (error) {
    console.warn('Error during map cleanup:', error);
  }
};

// Update the destroyMap function
const destroyMap = () => {
  if (!map.value) return;

  try {
    // Remove event listeners first
    map.value.un('singleclick', handleMapClick);
    
    // Remove controls
    if (geocoder.value) {
      try {
        map.value.removeControl(geocoder.value);
        geocoder.value.dispose(); // Properly dispose geocoder
      } catch (e) {
        console.warn('Error removing geocoder:', e);
      }
      geocoder.value = null;
    }
    
    // Remove NT overlay listener
    if (ntTileLayer.value) {
      ntTileLayer.value.un('postrender', drawNTZones);
      ntTileLayer.value = null;
    }

    // Clear vector source
    if (vectorSource.value) {
      vectorSource.value.clear();
      vectorSource.value = null;
    }
    
    // Clear features
    markerFeature.value = null;
    geolocationFeature.value = null;
    
    // Safely destroy map
    safeDestroyMap(map.value);
    map.value = null;
    
    // Clear view
    if (view.value) {
      view.value.setCenter(null);
      view.value.setZoom(undefined);
      view.value = null;
    }
    
    mapInitialized.value = false;
  } catch (error) {
    console.warn('Error during map destruction:', error);
  }
};

// Update initMap function
const initMap = () => {
  if (!isOnline.value || mapInitialized.value) return;

  try {
    destroyMap();
    
    // Add error boundary
    const mapElement = document.getElementById('map-canvas');
    if (!mapElement) {
      console.warn('Map canvas element not found');
      return;
    }

    vectorSource.value = new VectorSource({
      wrapX: false // Prevent wrapping around globe
    });

    view.value = new View({
      center: fromLonLat([longitude.value || 0, latitude.value || 0]),
      zoom: zoomLevel.value,
      constrainResolution: true, // Prevent fractional zoom levels
      maxZoom: 18
    });

    ntTileLayer.value = new TileLayer({
      source: new OSM({ crossOrigin: 'anonymous' })
    });
    ntTileLayer.value.on('postrender', drawNTZones);

    map.value = new Map({
      target: 'map-canvas',
      layers: [
        ntTileLayer.value,
        new VectorLayer({
          source: vectorSource.value,
          updateWhileAnimating: false, // Optimize performance
          updateWhileInteracting: false
        })
      ],
      view: view.value,
      controls: [new ZoomControl()],
      pixelRatio: 2 // Better rendering on high-DPI displays
    });

    // Add touch-specific interactions
    map.value.on('pointermove', (e) => {
      e.preventDefault(); // Prevent unwanted scrolling
    });

    map.value.on('singleclick', handleMapClick);

    updateMarker();
    updateGeolocationMarker();

    // Setup geocoder after ensuring map is ready
    map.value.once('postrender', () => {
      mapInitialized.value = true;
      initGeocoder();
    });

  } catch (error) {
    console.error('Error initializing map:', error);
    mapInitialized.value = false;
  }
};

const updateMarker = () => {
  if (!vectorSource.value) return; // no map without a connection
  if (markerFeature.value) {
    vectorSource.value.removeFeature(markerFeature.value);
  }
  if (pointerCoordinates.value) {
    markerFeature.value = new Feature({
      geometry: new Point(pointerCoordinates.value)
    });
    markerFeature.value.setStyle(new Style({
      image: new Icon({
        src: props.viewType === 'spiral' ? mapMarkerCyanIcon : mapMarkerYellowIcon,
        scale: 0.5,
        anchor: [0.5, 0.95]
      })
    }));
    vectorSource.value.addFeature(markerFeature.value);
  }
};

const updateGeolocationMarker = () => {
  if (!vectorSource.value) return; // no map without a connection
  if (geolocationFeature.value) {
    vectorSource.value.removeFeature(geolocationFeature.value);
  }
  if (enableGeolocation.value && geolocationCoordinates.value) {
    geolocationFeature.value = new Feature({
      geometry: new Point(geolocationCoordinates.value)
    });
    geolocationFeature.value.setStyle([
      new Style({ image: new Circle({ radius: 17, fill: new Fill({ color: 'rgba(38, 111, 232, 0.2)' }) }) }),
      new Style({ image: new Circle({ radius: 7.5, fill: new Fill({ color: '#266fe8' }), stroke: new Stroke({ color: 'white', width: 3 }) }) })
    ]);
    vectorSource.value.addFeature(geolocationFeature.value);
  }
};

onMounted(() => {
  nextTick(async () => {
    if (isOnline.value) {
      initMap();
    }
    // Check permission on mount
    if (enableGeolocation.value) {
      await getGeolocation();
    }
  });

  // Event listeners
  window.addEventListener('online', updateOnlineStatus);
  window.addEventListener('offline', updateOnlineStatus);
  updateOnlineStatus();

  // Add permission change listener if supported
  if (navigator.permissions && navigator.permissions.query) {
    navigator.permissions.query({ name: 'geolocation' }).then(permissionStatus => {
      permissionStatus.onchange = () => {
        if (permissionStatus.state === 'granted') {
          enableGeolocation.value = true;
          getGeolocation();
        } else if (permissionStatus.state === 'denied') {
          enableGeolocation.value = false;
          geolocationStatus.value = 'permission denied';
        }
      };
    }).catch(console.warn);
  }
});

onUnmounted(() => {
  // Remove event listeners
  window.removeEventListener('online', updateOnlineStatus);
  window.removeEventListener('offline', updateOnlineStatus);
  
  contextStore.resetLocation();
  destroyMap();
});

// Watchers for updating markers
watch(pointerCoordinates, updateMarker);
watch([enableGeolocation, geolocationCoordinates], updateGeolocationMarker);

// Add a watch for isOnline
watch(isOnline, (newValue) => {
  if (newValue) {
    // If coming back online, reinitialize the map
    nextTick(() => {
      initMap();
    });
  } else {
    // If going offline, destroy the map
    destroyMap();
  }
});

// Emits
const emit = defineEmits(['close', 'save']);

// Custom debounce function instead of heavy lodash
function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

// Add this prop
const props = defineProps({
  viewType: {
    type: String,
    default: 'clock', // 'clock' or 'spiral'
    required: true
  }
});

</script>

<style lang="scss">
@import 'ol/ol.css';
@import 'ol-geocoder/dist/ol-geocoder.min.css';

.picker {
  --tone: #f3c843;
  --edge: rgb(20 38 46 / 0.14);
  display: flex; flex-direction: column; gap: 1rem;
  height: 100%; padding: 0 1.5rem max(1.2rem, env(safe-area-inset-bottom, 0px));

  &.spiral { --tone: #a9dde8; }
  .why { font-size: 0.92rem; line-height: 1.5; opacity: 0.8; text-wrap: pretty; }

  .chosen { display: flex; align-items: center; justify-content: space-between; gap: 1rem; min-height: 3.1rem; font-weight: 500; line-height: 1.35; }
  .chosen b { display: block; font-weight: 600; }
  .chosen span { font-size: 0.85rem; font-variant-numeric: tabular-nums; opacity: 0.7; }
  .main { flex: none; display: flex; align-items: center; gap: 0.6rem; padding: 0.8rem 1.5rem; border-radius: 99px; background: #14262e; color: var(--tone); font-weight: 500; }
  .main:disabled { opacity: 0.6; }
  .spin { width: 1.1rem; height: 1.1rem; animation: spin 1s linear infinite; }

  .around { padding-top: 0.9rem; border-top: 1px solid var(--edge); font-size: 0.95rem; }
  .switch { display: flex; align-items: center; gap: 0.7rem; min-height: 2.2rem; }
  .switch label { cursor: pointer; }
  .recenter { padding: 0.3rem 0.8rem; border-radius: 99px; background: #266fe8; color: #fff; font-size: 0.82rem; font-weight: 500; line-height: 1.35; } /* the blue of the dot on the map */
  .switch input { flex: none; margin: 0 0 0 auto; appearance: none; position: relative; width: 3rem; height: 1.7rem; border: 0; border-radius: 99px; background: rgb(20 38 46 / 0.16); box-shadow: inset -1px 1px 3px rgb(20 38 46 / 0.3); cursor: pointer; transition: background 0.2s; }
  .switch input::after { content: ''; position: absolute; top: 0.2rem; left: 0.2rem; width: 1.3rem; height: 1.3rem; border-radius: 50%; background: #fffdf6; box-shadow: -1px 1.5px 2px rgb(20 38 46 / 0.35); transition: transform 0.2s; }
  .switch input:checked { background: var(--tone); }
  .switch input:checked::after { transform: translateX(1.3rem); }
  .error { margin-top: 0.3rem; color: #a83a30; }
  .link { text-decoration: underline; text-underline-offset: 0.25em; }

  .by-hand { flex: 1; display: flex; flex-direction: column; gap: 0.8rem; }
  .by-hand label { display: flex; align-items: center; justify-content: space-between; gap: 1rem; font-weight: 500; }
  .by-hand input { width: 60%; padding: 0.6rem 0.9rem; border: 0; border-radius: 0.8rem; background: #fffdf6; box-shadow: inset -1px 1px 3px rgb(20 38 46 / 0.24); font-size: 16px; } /* smaller, an iPhone zooms on it */
}

/* THE MAP, sunk in the paper */
#map-container { position: relative; isolation: isolate; flex: 1; min-height: 12rem; border-radius: 1.2rem; overflow: hidden; background: #e8e2d3; }
#map-container::after { content: ''; position: absolute; inset: 0; z-index: 30; border-radius: inherit; box-shadow: inset -1px 2px 5px rgb(20 38 46 / 0.38); pointer-events: none; }
#map-canvas { position: absolute; inset: 0; z-index: 10; touch-action: none; cursor: move; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }

#map-canvas .ol-zoom { top: auto; left: auto; right: 0.75rem; bottom: 2.2rem; padding: 0; background: none; }
#map-canvas .ol-zoom button { width: 2.4rem; height: 2.4rem; margin: 0.35rem 0 0; border-radius: 50%; background: #fffdf6; color: #14262e; font-size: 1.2rem; box-shadow: -1px 2px 2px rgb(20 38 46 / 0.24), -3px 6px 10px rgb(20 38 46 / 0.16); }
/* Above the zoom, with the blue of the dot it brings the pin to */
#map-container .locate { position: absolute; z-index: 20; right: 0.75rem; bottom: 8.4rem; display: grid; place-items: center; width: 2.9rem; height: 2.9rem; border-radius: 50%; background: #fffdf6; color: #14262e; box-shadow: -1px 2px 2px rgb(20 38 46 / 0.24), -3px 6px 10px rgb(20 38 46 / 0.16); }
#map-container .locate svg { width: 1.6rem; fill: none; stroke: currentColor; stroke-width: 1.6; stroke-linecap: round; }
#map-container .locate .here { fill: #266fe8; stroke: none; }
#map-container .locate.searching .here { animation: seek 0.9s ease-in-out infinite alternate; }
#map-container .locate:focus-visible { outline: 2px solid #14262e; outline-offset: 2px; }
@keyframes seek { to { opacity: 0.15; } }
#map-canvas .ol-attribution { font-size: 0.6rem; }

#map-canvas .ol-geocoder {
  &.gcd-txt-container { top: 0.75rem; left: 0.75rem; right: 0.75rem; width: auto; height: auto; padding: 0; z-index: 20; }
  .gcd-txt-control { width: 100%; height: 2.9rem; border-radius: 99px; background: #fffdf6; box-shadow: -1px 2px 2px rgb(20 38 46 / 0.24), -4px 8px 14px rgb(20 38 46 / 0.17); }
  .gcd-txt-input { height: 100%; padding: 0 3rem 0 1.2rem; border: 0; border-radius: 99px; background: none; color: #14262e; font: 500 16px 'Poppins', system-ui, sans-serif; }
  .gcd-txt-input:focus { outline: 2px solid #14262e; outline-offset: 2px; box-shadow: none; }
  .gcd-txt-input::placeholder { color: rgb(20 38 46 / 0.55); }
  .gcd-txt-glass { display: none; }
  .gcd-txt-search { top: 0.35rem; right: 0.35rem; width: 2.2rem; height: 2.2rem; border-radius: 50%; background: #14262e; line-height: 2.2rem; }
  .gcd-txt-search::after { content: '→'; color: #f3c843; font-size: 1rem; }
  ul.gcd-txt-result { top: 3.4rem; left: 0; width: 100%; border: 0; border-radius: 1.2rem; overflow: hidden; background: #fffdf6; box-shadow: -1px 2px 2px rgb(20 38 46 / 0.24), -6px 12px 20px rgb(20 38 46 / 0.2); }
  ul.gcd-txt-result > li { padding: 0; background: none; border-top: 1px solid rgb(20 38 46 / 0.1); }
  ul.gcd-txt-result > li:first-child { border-top: 0; }
  ul.gcd-txt-result > li > a { display: block; padding: 0.75rem 1.2rem; color: #14262e; font: 500 0.92rem/1.35 'Poppins', system-ui, sans-serif; }
  ul.gcd-txt-result > li > a:hover { background: rgb(20 38 46 / 0.07); }
}
</style>
