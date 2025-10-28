document.addEventListener("DOMContentLoaded", function() {
    const root = document.getElementById('designer-app');
    if (!root) return;

    const productId = root.dataset.productId;
    const productImageUrl = root.dataset.productImageUrl;
    const customizableAreasData = root.dataset.customizableAreas;
    let customizableAreas = customizableAreasData ? JSON.parse(customizableAreasData) : [];
    let existingDesignId = null; // no design loaded initially (start fresh)
    let areaColors = {}; // Store colors for each area

    const canvas = new fabric.Canvas('designer', { preserveObjectStacking: true });

    // Slight expansion to avoid anti-aliased gaps between adjacent areas
    const EXPAND_PX = 1;

    function expandPolygonPoints(points, expandPx) {
        if (!points || points.length < 3) return points;
        // Compute centroid
        let cx = 0, cy = 0;
        for (const p of points) { cx += p.x; cy += p.y; }
        cx /= points.length; cy /= points.length;
        // Push each point away from centroid by expandPx
        return points.map(p => {
            const dx = p.x - cx; const dy = p.y - cy;
            const len = Math.hypot(dx, dy) || 1;
            const factor = (len + expandPx) / len;
            return { x: cx + dx * factor, y: cy + dy * factor };
        });
    }

    // --- Set product background image (always visible) ---
    if (productImageUrl && productImageUrl.length) {
        fabric.Image.fromURL(productImageUrl, function(img) {
            const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
            img.set({ left: 0, top: 0, selectable: false });
            img.scaleToWidth(img.width * scale);
            canvas.setBackgroundImage(img, canvas.renderAll.bind(canvas), {
                originX: 'left',
                originY: 'top'
            });
            console.log("Base product image set:", img);
            
            // Initialize customizable areas after background is set
            if (customizableAreas && customizableAreas.length > 0) {
                initializeCustomizableAreas(img, scale);
            }
        }, { crossOrigin: 'anonymous' });
    }

    // --- Initialize customizable areas with color overlays ---
    function initializeCustomizableAreas(backgroundImg, scale) {
        const selectorDiv = document.getElementById('customizable-areas-selector');
        const controlsDiv = document.getElementById('area-color-controls');
        
        if (!selectorDiv || !controlsDiv) return;

        // Show the color selector UI
        selectorDiv.style.display = 'block';

        // Create color picker for each customizable area
        customizableAreas.forEach((area, index) => {
            const areaName = area.name || `Area ${index + 1}`;
            const areaDiv = document.createElement('div');
            areaDiv.innerHTML = `
                <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
                    <label style="font-weight: bold; min-width: 150px;">${areaName}:</label>
                    <input type="color" id="area-color-${index}" value="#ffffff" class="area-color-picker" data-area-index="${index}">
                    <button class="apply-area-color" data-area-index="${index}" style="padding: 0.5rem 1rem; background: #2563eb; color: white; border: none; border-radius: 4px; cursor: pointer;">Apply</button>
                </div>
            `;
            controlsDiv.appendChild(areaDiv);

            // Default white color for each area
            areaColors[index] = '#ffffff';
        });

        // Add event listeners for color pickers
        document.querySelectorAll('.area-color-picker').forEach(picker => {
            picker.addEventListener('change', function() {
                const index = parseInt(this.dataset.areaIndex);
                areaColors[index] = this.value;
            });
        });

        // Add event listeners for apply buttons
        document.querySelectorAll('.apply-area-color').forEach(btn => {
            btn.addEventListener('click', function() {
                const index = parseInt(this.dataset.areaIndex);
                const color = areaColors[index];
                applyColorToArea(index, color, scale);
            });
        });
    }

    // --- Apply color to a specific area ---
    function applyColorToArea(areaIndex, color, scale) {
        if (!customizableAreas[areaIndex]) return;

        const area = customizableAreas[areaIndex];

        // Remove existing color overlay for this area if it exists
        const existingOverlays = canvas.getObjects().filter(obj => obj.areaIndex === areaIndex);
        existingOverlays.forEach(obj => canvas.remove(obj));

        let overlay;
        if (area.type === 'polygon' && Array.isArray(area.points) && area.points.length >= 3) {
            // Build scaled polygon from saved points
            const scaledPoints = area.points.map(p => ({ x: p.x * scale, y: p.y * scale }));
            const expanded = expandPolygonPoints(scaledPoints, EXPAND_PX);
            overlay = new fabric.Polygon(expanded, {
                fill: color,
                stroke: color,
                strokeWidth: 1,
                strokeUniform: true,
                strokeLineJoin: 'round',
                paintFirst: 'fill',
                selectable: false,
                evented: false,
                areaIndex: areaIndex,
                opacity: 1,
            });
        } else {
            // Fallback to rectangle using bounding box
            overlay = new fabric.Rect({
                left: (area.x || 0) * scale - EXPAND_PX,
                top: (area.y || 0) * scale - EXPAND_PX,
                width: (area.width || 0) * scale + EXPAND_PX * 2,
                height: (area.height || 0) * scale + EXPAND_PX * 2,
                fill: color,
                stroke: color,
                strokeWidth: 1,
                strokeUniform: true,
                paintFirst: 'fill',
                selectable: false,
                evented: false,
                areaIndex: areaIndex,
                opacity: 1,
            });
        }

        // Use normal blending so color remains solid and not washed out
        overlay.globalCompositeOperation = 'source-over';

        canvas.add(overlay);
        // Ensure the most recently colored area appears on top (avoids being hidden by others)
        canvas.bringToFront(overlay);
        canvas.renderAll();
    }

    // --- Add text button ---
    document.getElementById('add-text').addEventListener('click', () => {
        const text = new fabric.IText('Double-click to edit', {
            left: 100, top: 100, fontSize: 28, fill: '#000'
        });
        canvas.add(text).setActiveObject(text);
        console.log("Text added:", text);
    });

    // --- Upload image and add to canvas ---
    document.getElementById('upload-image').addEventListener('change', function(e) {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = function(evt) {
            fabric.Image.fromURL(evt.target.result, function(img) {
                img.set({ left: 50, top: 50 });
                img.scaleToWidth(200);
                canvas.add(img);
                console.log("Image added:", img);
            }, { crossOrigin: 'anonymous' });
        };
        reader.readAsDataURL(file);
    });

    // --- Save or update design ---
    function saveDesign() {
        canvas.discardActiveObject();
        canvas.renderAll();

        const configJSON = JSON.stringify(canvas.toJSON(['selectable']));
        const previewDataUrl = canvas.toDataURL({ format: 'png' });
        const token = document.querySelector('meta[name="csrf-token"]').content;

        // create new design if no design loaded, else update
        const method = existingDesignId ? 'PATCH' : 'POST';
        const url = existingDesignId
            ? `/products/${productId}/designs/${existingDesignId}`
            : `/products/${productId}/designs`;

        fetch(url, {
            method: method,
            headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': token },
            body: JSON.stringify({
                design: { configuration: configJSON, preview_data_url: previewDataUrl }
            })
        })
            .then(r => r.json().then(j => ({ ok: r.ok, json: j })))
            .then(resp => {
                const msgEl = document.getElementById('save-result');
                if (resp.ok) {
                    msgEl.style.color = "green";
                    msgEl.textContent = existingDesignId ? "Design updated!" : "New design saved!";

                    // if it’s a new design, store ID for later updates
                    if (!existingDesignId && resp.json.id) {
                        existingDesignId = resp.json.id;
                        root.dataset.designId = existingDesignId;
                    }

                    console.log(existingDesignId ? "Design updated:" : "New design created:", resp.json);

                    updateGallery(resp.json);
                } else {
                    msgEl.style.color = "red";
                    msgEl.textContent = "Error: " + (resp.json.errors || resp.json.error || JSON.stringify(resp.json));
                }
            })
            .catch(err => {
                console.error(err);
                const msgEl = document.getElementById('save-result');
                msgEl.style.color = "red";
                msgEl.textContent = "Network error";
            });
    }

    document.getElementById('save-design').addEventListener('click', saveDesign);

    // --- Load design from gallery ---
    function loadDesign(designId) {
        const token = document.querySelector('meta[name="csrf-token"]').content;
        fetch(`/products/${productId}/designs/${designId}`, {
            headers: { 'X-CSRF-Token': token }
        })
            .then(r => r.json())
            .then(data => {
                if (!data.configuration) return alert("Failed to load design");

                // clear current canvas except product background
                const bg = canvas.backgroundImage;
                canvas.clear();
                if (bg) canvas.setBackgroundImage(bg, canvas.renderAll.bind(canvas));

                // load JSON into canvas
                canvas.loadFromJSON(data.configuration, () => {
                    canvas.renderAll();
                    existingDesignId = data.id; // switch to update mode
                    root.dataset.designId = data.id;
                    console.log("Design loaded for editing:", data);
                });
            })
            .catch(err => {
                console.error(err);
                alert("Error loading design");
            });
    }

    // --- Gallery thumbnail click listeners ---
    function initGalleryListeners() {
        document.querySelectorAll('.design-thumbnail').forEach((thumb) => {
            thumb.addEventListener('click', (e) => {
                const designId = e.target.dataset.designId;
                loadDesign(designId);
            });
        });
    }
    initGalleryListeners();

    // --- Update gallery in real time ---
    function updateGallery(design) {
        const gallery = document.getElementById('design-gallery');
        if (!gallery) return;

        let thumb = gallery.querySelector(`img[data-design-id='${design.id}']`);
        if (thumb) {
            thumb.src = design.preview_url + `?t=${new Date().getTime()}`;
        } else {
            const wrapper = document.createElement('div');
            wrapper.className = 'design-item';
            wrapper.style.textAlign = 'center';
            wrapper.innerHTML = `
                <img src="${design.preview_url}" 
                     style="border:1px solid #ccc; cursor:pointer;"
                     data-design-id="${design.id}" 
                     class="design-thumbnail">
                <div style="font-size:12px; color:#666; margin-top:4px;">
                  ${new Date().toLocaleString()}
                </div>
            `;
            gallery.prepend(wrapper);
        }
        initGalleryListeners();
        console.log("Gallery updated:", design.id);
    }

    // --- Text formatting toolbar (live updates) ---
    function updateActiveObject() {
        const active = canvas.getActiveObject();
        if (!active) return;
        if (active.type === 'i-text') {
            const fontFamily = document.getElementById('font-family')?.value;
            if (fontFamily) active.set({ fontFamily });
            const fontSize = parseInt(document.getElementById('font-size')?.value);
            if (fontSize) active.set({ fontSize });
            const color = document.getElementById('font-color')?.value;
            if (color) active.set({ fill: color });
            active.setCoords();
            canvas.requestRenderAll();
        }
    }

    ['font-family','font-size','font-color'].forEach(id => {
        document.getElementById(id)?.addEventListener('change', updateActiveObject);
    });

    document.getElementById('bold-btn')?.addEventListener('click', () => {
        const a = canvas.getActiveObject();
        if (!a || a.type !== 'i-text') return;
        a.set({ fontWeight: a.fontWeight === 'bold' ? 'normal' : 'bold' });
        a.setCoords(); canvas.requestRenderAll();
    });

    document.getElementById('italic-btn')?.addEventListener('click', () => {
        const a = canvas.getActiveObject();
        if (!a || a.type !== 'i-text') return;
        a.set({ fontStyle: a.fontStyle === 'italic' ? 'normal' : 'italic' });
        a.setCoords(); canvas.requestRenderAll();
    });

    document.getElementById('underline-btn')?.addEventListener('click', () => {
        const a = canvas.getActiveObject();
        if (!a || a.type !== 'i-text') return;
        a.set({ underline: !a.underline });
        a.setCoords(); canvas.requestRenderAll();
    });

    canvas.on('mouse:dblclick', function(e) {
        const obj = e.target;
        if (obj && obj.type === 'i-text') {
            canvas.setActiveObject(obj);
            obj.enterEditing();
        }
    });

    console.log("🎨 Designer initialized (default new design mode) for product:", productId);
});


// --- Carousel scroll controls ---
document.addEventListener("DOMContentLoaded", function() {
    const gallery = document.getElementById('design-gallery');
    const prevBtn = document.getElementById('carousel-prev');
    const nextBtn = document.getElementById('carousel-next');

    if (gallery && prevBtn && nextBtn) {
        prevBtn.addEventListener('click', () => {
            gallery.scrollBy({ left: -200, behavior: 'smooth' });
        });
        nextBtn.addEventListener('click', () => {
            gallery.scrollBy({ left: 200, behavior: 'smooth' });
        });
    }
});