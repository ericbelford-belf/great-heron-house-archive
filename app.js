'use strict';
const $ = (s, root=document) => root.querySelector(s);
const $$ = (s, root=document) => [...root.querySelectorAll(s)];
const sourceMap = Object.fromEntries(sources.map(s=>[s.id,s]));
const escapeHTML = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function sourceLink(id,label='Read source ↗') { const s=sourceMap[id]; return `<a href="${escapeHTML(s.url)}" target="_blank" rel="noopener">${escapeHTML(label)}</a>`; }
$$('[data-source]').forEach(a=>{const s=sourceMap[a.dataset.source];a.href=s.url;a.target='_blank';a.rel='noopener';a.title=s.title;});

function renderGallery(container, matchesGroup) {
  $(container).innerHTML = gallery.map((photo, index) => {
    if (!matchesGroup(photo, index)) return '';
    return `<figure><button class="image-button" data-photo="${index}" aria-label="Enlarge ${escapeHTML(photo.title)}">
      <img src="${escapeHTML(photo.src)}" alt="${escapeHTML(photo.title)}" loading="lazy">
      <span class="image-open" aria-hidden="true">↗</span></button>
      <figcaption>${escapeHTML(photo.title)}</figcaption></figure>`;
  }).join('');
}
renderGallery('#photo-grid', (photo, index) => index > 0 && photo.group !== 'award');
renderGallery('#award-gallery', photo => photo.group === 'award');
$('#timeline').innerHTML=timeline.map(t=>`<article><div class="timeline-top"><span class="timeline-year">${t.year}</span><span class="timeline-type">${t.type}</span></div><h3>${t.title}</h3><p>${t.text}</p>${sourceLink(t.source)}</article>`).join('');
const deedPages = new Map(drawings.flatMap((drawing, index) => {
  const matched = /deed-2022-page(\d+)\.jpg$/.exec(drawing.src);
  return matched ? [[Number(matched[1]), index]] : [];
}));
$('#easements').innerHTML = easements.map((easement, index) => {
  const range = /^pp?\.\s*(\d+)(?:[–-](\d+))?/.exec(easement.page);
  const buttons = range ? [...deedPages].filter(([page]) =>
    page >= Number(range[1]) && page <= Number(range[2] || range[1])
  ).map(([page, drawing]) =>
    `<button type="button" class="text-button" data-drawing="${drawing}">Read deed page ${page}</button>`
  ).join('') : '';
  const related = easement.tag === 'Cross-references';
  return `<details class="easement" ${index === 0 ? 'open' : ''}>
    <summary><span class="ease-title">${escapeHTML(easement.title)}</span><span class="ease-plus" aria-hidden="true">+</span></summary>
    <div class="ease-body"><span class="eyebrow">${escapeHTML(easement.tag)} · ${escapeHTML(easement.page)}</span>
      <p>${escapeHTML(easement.text)}</p><div class="inline-links">${buttons}
      ${sourceLink(related ? 'related' : 'deed22', related ? 'Look up the related instruments' : 'Look up 2022R-04831')}</div>
    </div></details>`;
}).join('');

const drawingSelect = $('#drawing-select');
drawingSelect.innerHTML=drawings.map((d,i)=>`<option value="${i}">${d.title}</option>`).join('');
function updateDrawing(){const d=drawings[Number(drawingSelect.value)];$('#drawing-image').src=d.src;$('#drawing-image').alt=d.title;$('#drawing-caption').textContent=d.caption;$('#drawing-source').href=sourceMap[d.source].url;$('#drawing-preview').setAttribute('aria-label',`Enlarge ${d.title}`);}
drawingSelect.addEventListener('change',updateDrawing);updateDrawing();

const viewer = $('#viewer');
const canvas = $('#viewer-canvas');
const viewerImage = $('#viewer-image');
const zoom = $('#zoom');
let viewerItems = drawings;
let viewerIndex = 0;
let returnFocus = null;

function sizeViewerImage() {
  if (!viewer.open || !viewerImage.complete || !viewerImage.naturalWidth) return;
  const styles = getComputedStyle(canvas);
  const width = canvas.clientWidth - parseFloat(styles.paddingLeft) - parseFloat(styles.paddingRight);
  const height = canvas.clientHeight - parseFloat(styles.paddingTop) - parseFloat(styles.paddingBottom);
  const fit = Math.min(width / viewerImage.naturalWidth, height / viewerImage.naturalHeight);
  viewerImage.style.width = `${Math.floor(viewerImage.naturalWidth * fit * Number(zoom.value) / 100)}px`;
}

function setZoom(value) {
  zoom.value = String(value);
  $('#zoom-value').textContent = `${value}%`;
  canvas.classList.toggle('zoomed', value !== 100);
  sizeViewerImage();
  if (value === 100) canvas.scrollTo(0, 0);
}

function showImage(index) {
  viewerIndex = (index + viewerItems.length) % viewerItems.length;
  const item = viewerItems[viewerIndex];
  const source = sourceMap[item.source];
  $('#viewer-title').textContent = item.title;
  viewerImage.alt = item.title;
  viewerImage.src = item.src;
  $('#viewer-caption').textContent = `${item.caption} — ${source.publisher}`;
  $('#viewer-original').href = item.original || source.url;
  setZoom(100);
}

function openViewer(items, index) {
  returnFocus = document.activeElement;
  viewerItems = items;
  viewer.showModal();
  document.body.style.overflow = 'hidden';
  showImage(index);
  $('#close-viewer').focus();
}

viewerImage.addEventListener('load', sizeViewerImage);
window.addEventListener('resize', sizeViewerImage);
viewer.addEventListener('close', () => {
  document.body.style.overflow = '';
  returnFocus?.focus();
});
$('#close-viewer').addEventListener('click', () => viewer.close());
$('#previous-image').addEventListener('click', () => showImage(viewerIndex - 1));
$('#next-image').addEventListener('click', () => showImage(viewerIndex + 1));
viewer.addEventListener('keydown', event => {
  if (event.target === zoom || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showImage(viewerIndex + (event.key === 'ArrowLeft' ? -1 : 1));
});
zoom.addEventListener('input', () => setZoom(Number(zoom.value)));
$('#reset-zoom').addEventListener('click', () => setZoom(100));
for (const button of [$('#enlarge-drawing'), $('#drawing-preview')]) {
  button.addEventListener('click', () => openViewer(drawings, Number(drawingSelect.value)));
}
$$('[data-photo]').forEach(button => button.addEventListener('click', () => openViewer(gallery, Number(button.dataset.photo))));
$('[data-building-record]').addEventListener('click', () => {
  const buildingRecord = drawings.findIndex(drawing => drawing.source === 'card');
  openViewer(drawings, buildingRecord);
});
$$('[data-drawing]').forEach(button => button.addEventListener('click', () => openViewer(drawings, Number(button.dataset.drawing))));

const filter=$('#source-filter'),search=$('#source-search');
[...new Set(sources.map(s=>s.category))].forEach(c=>{const option=document.createElement('option');option.value=c;option.textContent=c;filter.append(option);});
const sourceLimit = 6;
let showAllSources = false;
let printAllSources = false;
const moreSources = $('#more-sources');
function renderSources() {
  const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const filtered = words.length > 0 || filter.value !== 'all';
  const matched = printAllSources ? sources : sources.filter(source => {
    if (filter.value !== 'all' && source.category !== filter.value) return false;
    const text = [source.title, source.category, source.publisher, source.date, source.note, source.kind].join(' ').toLowerCase();
    return words.every(word => text.includes(word));
  });
  const visible = printAllSources || filtered || showAllSources ? matched : matched.slice(0, sourceLimit);
  $('#source-list').innerHTML = visible.map(source => `<article class="source-item">
    <div><h3>${sourceLink(source.id, source.title)}</h3><p class="source-publisher">${escapeHTML(source.publisher)}</p>
    <span class="source-date">${escapeHTML(source.date)}</span><div class="source-tags"><span>${escapeHTML(source.category)}</span><span>${escapeHTML(source.kind)}</span></div></div>
    <p class="source-note">${escapeHTML(source.note)}</p></article>`).join('');
  $('#source-count').textContent = `${visible.length} of ${sources.length} sources`;
  $('#no-results').hidden = matched.length > 0;
  $('#clear-search').hidden = !filtered || printAllSources;
  moreSources.hidden = filtered || printAllSources || matched.length <= sourceLimit;
  moreSources.textContent = showAllSources ? 'Show fewer sources' : `Show all ${sources.length} sources`;
  moreSources.setAttribute('aria-expanded', String(showAllSources));
}
moreSources.addEventListener('click', () => {
  showAllSources = !showAllSources;
  renderSources();
  if (showAllSources) $('#source-list').children[sourceLimit]?.querySelector('a')?.focus();
});
window.addEventListener('beforeprint', () => { printAllSources = true; renderSources(); });
window.addEventListener('afterprint', () => { printAllSources = false; renderSources(); });
search.addEventListener('input',renderSources);filter.addEventListener('change',renderSources);$('#clear-search').addEventListener('click',()=>{search.value='';filter.value='all';renderSources();search.focus();});
document.addEventListener('keydown',e=>{if(e.key==='/'&&!viewer.open&&!$('#request-dialog').open&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('#library').scrollIntoView({behavior:'smooth'});search.focus({preventScroll:true});}});renderSources();

const requests={
town:{title:'Request the town property file',contact:'To: West Bath Code Enforcement · codes@westbathmaine.gov',text:'Subject: Public records for 51 Great Heron Drive — R03-022-003\n\nHello,\n\nI am the homeowner at 51 Great Heron Drive, West Bath (map/lot R03-022-003, account 1329, Lot 3 of Mill Cove Subdivision). I would like electronic copies of the complete property file, from subdivision and original construction through the present.\n\nPlease include available building, electrical, plumbing, septic/HHE-200, shoreland, driveway and waterfront/dock permits; applications, plans, amendments, decisions, inspection records, certificates of occupancy and completion, and any related notices or correspondence.\n\nThe current owners are Eric B. and Pamela G. Belford. Earlier files may be indexed under Barry B. and Rebecca J. Kempson or Jane C. and Robert J. Weir. The house is recorded as built in 2007. The state septic index has a 2006 entry for “Great Heron Dr (Lot 3), Weir, Jane C & Robert J.”\n\nPlease also include the Mill Cove Subdivision approval recorded as approved May 11, 2004, and any amendments affecting Lot 3. If another office holds records, please identify the custodian. Please let me know of any fees before producing paid copies.\n\nThank you.'},
archive: {
  title: 'Request the Weir project records',
  contact: 'Maine Historical Society · research@mainehistory.org',
  text: `Subject: Weir residence in the Carol A. Wilson collection (Coll. 4220)

Hello,

My family owns 51 Great Heron Drive in West Bath. I am researching the house that your collection catalogs as the Weir residence. I would appreciate help locating the following material in the Carol A. Wilson architecture collection.

• Drawings, 39-D-3, Maine Memory Network 151402. Which of the 78 items are available to consult or reproduce? I am interested in the plans, sections, elevations and any drawings that record the house as built.
• Weir project file, Series 1, Box 5, Folder 11, and the Weir digital administrative records in sub-series 4.3, Box 20. Is a file list available? I am particularly interested in construction correspondence with Frohmiller Construction Company, which the 2010 AIA Maine catalog credits as the contractor.
• Commission photographs, Box 18, Folder 6. Do the photographs carry dates or photographer credits?
• Weir residence industry awards file, 2010, Box 8, Folder 6. I found the AIA Maine Merit Award in the chapter’s published catalog. Does the folder include jury comments, original presentation material or a record of the AIA New England submission?
• Northern Exposure (2017), Brown Research Library call number 728 W692, and the digital publication files in Box 20. Could you confirm the pages for the Weir residence and any photography credits? Wilson’s CV lists Edgar Allen Beem’s “Cardinal Virtue,” published in the January/February 2009 issue of Design New England. Does that article feature the Weir house?

Please let me know about reading-room access, digital copies and reproduction costs. I would also appreciate the credit and permission requirements for displaying selected items on my house-history website. Please send a cost estimate before making copies.

Thank you.`
},
deeds:{title:'Request the remaining land records',contact:'To: Sagadahoc County Registry of Deeds · deeds@sagadahoccountyme.gov',text:'Subject: Copies of records referenced by 2022R-04831 — Lot 3, Mill Cove\n\nHello,\n\nI am researching my home at 51 Great Heron Drive, West Bath, parcel R03-022-003, Lot 3 of Mill Cove Subdivision. I have reviewed the 2022 warranty deed, document 2022R-04831, and the 2004 deed at Book 2435, page 88.\n\nPlease advise how to obtain legible copies of these related records, including all pages and exhibits:\n• Mill Cove Subdivision: Plan Book 39, pages 75–76 (recorded May 19, 2004)\n• Declaration of covenants/restrictions: Book 2403, page 76 (recorded May 27, 2004)\n• Easement deed: Book 2747, page 160\n• 2018R-05068, 2018R-05069, 2018R-05070 and 2018R-05071\n• Prior title: 2018R-06437\n• Earlier source of title: Book 2027, page 88\n\nPlease let me know the copying/certification options and fees before proceeding. I understand that this request is for recorded documents and does not ask the Registry to provide a title opinion.\n\nThank you.'}
};
const requestDialog=$('#request-dialog');let requestFocus=null;
$$('[data-request]').forEach(b=>b.addEventListener('click',()=>{const r=requests[b.dataset.request];requestFocus=b;$('#request-title').textContent=r.title;$('#request-contact').textContent=r.contact;$('#request-text').value=r.text;$('#copy-status').textContent='Draft only · not sent';$('#copy-request').textContent='Copy draft';requestDialog.showModal();document.body.style.overflow='hidden';$('#close-request').focus();}));
$('#close-request').addEventListener('click',()=>requestDialog.close());requestDialog.addEventListener('close',()=>{document.body.style.overflow='';requestFocus?.focus();});
$('#copy-request').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#request-text').value);$('#copy-status').textContent='Copied · ready to paste';$('#copy-request').textContent='Copied ✓';}catch{const t=$('#request-text');t.focus();t.select();$('#copy-status').textContent='Select and copy the draft with Ctrl+C / ⌘C.';}});
$('#print-page').addEventListener('click',()=>window.print());
