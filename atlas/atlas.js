'use strict';
const base = 'https://gis.maine.gov/image/rest/services/';
const flights = {
  early: {
    file: 'spring-2003-2005.jpg', label: '2003–05',
    description: 'Maine GeoLibrary’s spring 2003–05 collection shows the cove before the 2006–07 Weir commission. The tile record gives a collection range.',
    source: base + 'Regional/orthoRegional1Foot2003to2005/ImageServer/3642'
  },
  nine: {
    file: 'fall-2009.jpg', label: '2009',
    description: 'Maine GeoLibrary’s November 2009 Midcoast survey shows the cove soon after the town’s recorded 2007 construction year.',
    source: base + 'Regional/orthoRegionalMidcoast2009/ImageServer/3005'
  },
  eighteen: {
    file: 'spring-2018.jpg', label: '2018',
    description: 'Maine GeoLibrary’s spring 2018 survey records the same stretch of shoreline in its regional mapping program.',
    source: base + 'Regional/orthoRegional2018/ImageServer/989'
  },
  latest: {
    file: 'summer-2022.jpg', label: '2022',
    description: 'July 16, 2022. Maine DEP commissioned this low-tide flight for coastal and eelgrass mapping. Imagery by Bluesky Geospatial, with James W. Sewall and Normandeau Associates.',
    source: 'https://maine.maps.arcgis.com/sharing/rest/content/items/2db5ed7fc14044f6bccc085a106317ac/info/metadata/metadata.xml?format=default&output=html'
  }
};
const byId = id => document.getElementById(id);
const map = byId('map');
const plot = byId('plot');
const canvas = byId('outline');
const showOutline = byId('boundary');
const compare = byId('compare');
const position = byId('position');
function drawOutline() {
  const box = map.getBoundingClientRect();
  const width = Math.min(box.width, box.height * 1.5);
  const height = width / 1.5;
  if (!width || !height) return;
  plot.style.width = width + 'px';
  plot.style.height = height + 'px';
  const ratio = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const context = canvas.getContext('2d');
  if (!context || !showOutline.checked) return;
  context.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
  context.lineJoin = 'round';
  context.beginPath();
  for (const [i, point] of parcelOutline.entries()) {
    const x = width * point[0] / 1200;
    const y = height * point[1] / 800;
    if (i === 0) context.moveTo(x, y);
    else context.lineTo(x, y);
  }
  context.closePath();
  context.strokeStyle = '#142c24';
  context.lineWidth = 4;
  context.stroke();
  context.strokeStyle = '#ffedaf';
  context.lineWidth = 2;
  context.stroke();
}
function updateDivider() {
  const shown = compare.checked && !compare.disabled;
  for (const id of ['earlier','divider','early-tag','late-tag','swipe']) byId(id).hidden = !shown;
  const percentage = position.value;
  byId('earlier').style.clipPath = 'inset(0 ' + (100 - percentage) + '% 0 0)';
  byId('divider').style.left = percentage + '%';
  byId('early-tag').hidden = !shown || percentage < 24;
  byId('late-tag').hidden = !shown || percentage > 84;
}
function selectFlight() {
  const key = document.querySelector('input[name="flight"]:checked').value;
  const flight = flights[key];
  byId('aerial').src = flight.file;
  byId('aerial').alt = 'Mill Cove shoreline and the Great Heron Drive neighborhood in the ' + flight.label + ' aerial survey.';
  byId('caption').textContent = flight.description;
  byId('flight-link').href = flight.source;
  byId('late-tag').textContent = flight.label;
  compare.disabled = key === 'early';
  if (compare.disabled) compare.checked = false;
  updateDivider();
}
document.querySelectorAll('input[name="flight"]').forEach(input => input.addEventListener('change',selectFlight));
showOutline.addEventListener('change',drawOutline);
compare.addEventListener('change',updateDivider);
position.addEventListener('input',updateDivider);
new ResizeObserver(drawOutline).observe(map);
selectFlight();
drawOutline();
