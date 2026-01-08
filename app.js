document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('canvas');
    const ctx = canvas.getContext('2d');

    const App = {
        // State
        isPanning: false,
        isDragging: false,
        isResizing: false,
        isDrawingConnection: false,
        panStart: { x: 0, y: 0 },
        dragStart: { x: 0, y: 0 },
        resizeHandle: null,
        connectionStart: { x: 0, y: 0, shape: null },
        scale: 1,
        translate: { x: 0, y: 0 },
        canvasObjects: [],
        connections: [],
        draggedShape: null,
        selectedObject: null,
        copiedObject: null,
        mousePosition: { x: 0, y: 0 },
        gridSize: 20,

        init() {
            this.ui.init();
            this.eventHandlers.init();
            this.resizeCanvas();
            this.data.loadDemo();
            HistoryManager.saveState(this.canvasObjects, this.connections);
        },

        resizeCanvas() {
            const container = document.querySelector('.canvas-container');
            canvas.width = container.offsetWidth;
            canvas.height = container.offsetHeight;
            Renderer.draw();
        },

        data: {
            demoData: {
                objects: [
                    { id: 1, type: 'circle', x: 50, y: 150, radius: 25, text: 'Start', color: '#90ee90' },
                    { id: 2, type: 'rectangle', x: 150, y: 125, width: 100, height: 50, text: 'Receive Order' },
                    { id: 3, type: 'diamond', x: 300, y: 125, width: 100, height: 50, text: 'Check Stock' },
                    { id: 4, type: 'rectangle', x: 450, y: 50, width: 100, height: 50, text: 'Order from Supplier' },
                    { id: 5, type: 'rectangle', x: 450, y: 200, width: 100, height: 50, text: 'Pack Order' },
                    { id: 6, type: 'rectangle', x: 600, y: 200, width: 100, height: 50, text: 'Ship Order' },
                    { id: 7, type: 'circle', x: 750, y: 225, radius: 25, text: 'End', color: '#ffcccb' }
                ],
                connections: [
                    { from: 1, to: 2 }, { from: 2, to: 3 }, { from: 3, to: 4, label: 'Out of Stock' },
                    { from: 3, to: 5, label: 'In Stock' }, { from: 4, to: 5 }, { from: 5, to: 6 }, { from: 6, to: 7 }
                ]
            },
            loadDemo() {
                App.canvasObjects = JSON.parse(JSON.stringify(this.demoData.objects));
                App.connections = JSON.parse(JSON.stringify(this.demoData.connections));
                Renderer.draw();
            },
            save() {
                const data = { objects: App.canvasObjects, connections: App.connections };
                localStorage.setItem('pfdData', JSON.stringify(data));
                alert('Diagram saved!');
            },
            load() {
                const data = localStorage.getItem('pfdData');
                if (data) {
                    const parsedData = JSON.parse(data);
                    App.canvasObjects = parsedData.objects;
                    App.connections = parsedData.connections;
                    HistoryManager.saveState(App.canvasObjects, App.connections);
                    Renderer.draw();
                    alert('Diagram loaded!');
                } else {
                    alert('No saved data found.');
                }
            },
            clear() {
                if (confirm('Are you sure you want to clear the canvas?')) {
                    App.canvasObjects = [];
                    App.connections = [];
                    HistoryManager.saveState(App.canvasObjects, App.connections);
                    Renderer.draw();
                }
            },
            exportPNG() {
                const dataUrl = canvas.toDataURL('image/png');
                fetch(dataUrl).then(res => res.blob()).then(blob => {
                    this.downloadFile(blob, 'diagram.png', 'image/png');
                });
            },
            exportSVG() {
                let svgContent = `<svg width="${canvas.width}" height="${canvas.height}" xmlns="http://www.w3.org/2000/svg">`;
                App.connections.forEach(conn => {
                    const fromShape = App.canvasObjects.find(obj => obj.id === conn.from);
                    const toShape = App.canvasObjects.find(obj => obj.id === conn.to);
                    if (fromShape && toShape) {
                        const fromCenter = ShapeUtils.getShapeCenter(fromShape);
                        const toCenter = ShapeUtils.getShapeCenter(toShape);
                        svgContent += `<line x1="${fromCenter.x}" y1="${fromCenter.y}" x2="${toCenter.x}" y2="${toCenter.y}" stroke="black" stroke-width="2"/>`;
                        if (conn.label) {
                            svgContent += `<text x="${(fromCenter.x + toCenter.x) / 2}" y="${(fromCenter.y + toCenter.y) / 2 - 10}" font-family="Arial" font-size="14" text-anchor="middle" fill="black">${conn.label}</text>`;
                        }
                    }
                });
                App.canvasObjects.forEach(obj => {
                    switch (obj.type) {
                        case 'rectangle': svgContent += `<rect x="${obj.x}" y="${obj.y}" width="${obj.width}" height="${obj.height}" fill="${obj.color || '#fff'}" stroke="black" stroke-width="2"/>`; break;
                        case 'circle': svgContent += `<circle cx="${obj.x + obj.radius}" cy="${obj.y + obj.radius}" r="${obj.radius}" fill="${obj.color || '#fff'}" stroke="black" stroke-width="2"/>`; break;
                        case 'diamond': svgContent += `<polygon points="${obj.x + obj.width / 2},${obj.y} ${obj.x + obj.width},${obj.y + obj.height / 2} ${obj.x + obj.width / 2},${obj.y + obj.height} ${obj.x},${obj.y + obj.height / 2}" fill="${obj.color || '#fff'}" stroke="black" stroke-width="2"/>`; break;
                        case 'arrow': svgContent += `<polygon points="${obj.x},${obj.y + obj.height / 4} ${obj.x + obj.width / 2},${obj.y + obj.height / 4} ${obj.x + obj.width / 2},${obj.y} ${obj.x + obj.width},${obj.y + obj.height / 2} ${obj.x + obj.width / 2},${obj.y + obj.height} ${obj.x + obj.width / 2},${obj.y + obj.height * 3/4} ${obj.x},${obj.y + obj.height * 3/4}" fill="${obj.color || '#fff'}" stroke="black" stroke-width="2"/>`; break;
                    }
                    if (obj.text) {
                        let textX, textY;
                        if (obj.type === 'circle') { textX = obj.x + obj.radius; textY = obj.y + obj.radius; }
                        else { textX = obj.x + obj.width / 2; textY = obj.y + obj.height / 2; }
                        svgContent += `<text x="${textX}" y="${textY}" font-family="Arial" font-size="16" text-anchor="middle" dominant-baseline="middle">${obj.text}</text>`;
                    }
                });
                svgContent += `</svg>`;
                this.downloadFile(svgContent, 'diagram.svg', 'image/svg+xml');
            },
            exportJSON() {
                const data = { objects: App.canvasObjects, connections: App.connections };
                this.downloadFile(JSON.stringify(data, null, 2), 'diagram.json', 'application/json');
            },
            downloadFile(data, filename, type) {
                const blob = new Blob([data], { type: type });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = filename;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            }
        },

        ui: {
            propertiesContent: document.getElementById('properties-content'),
            undoBtn: document.getElementById('undo-btn'),
            redoBtn: document.getElementById('redo-btn'),

            init() {
                document.getElementById('save-btn').addEventListener('click', () => App.data.save());
                document.getElementById('load-btn').addEventListener('click', () => App.data.load());
                document.getElementById('clear-btn').addEventListener('click', () => App.data.clear());
                document.getElementById('export-png-btn').addEventListener('click', () => App.data.exportPNG());
                document.getElementById('export-svg-btn').addEventListener('click', () => App.data.exportSVG());
                document.getElementById('export-json-btn').addEventListener('click', () => App.data.exportJSON());
                this.undoBtn.addEventListener('click', () => HistoryManager.undo());
                this.redoBtn.addEventListener('click', () => HistoryManager.redo());
                document.querySelectorAll('.shape').forEach(shape => {
                    shape.addEventListener('dragstart', (e) => {
                        App.draggedShape = e.target.dataset.shape;
                    });
                });
            },
            updateUndoRedoButtons() {
                this.undoBtn.disabled = HistoryManager.historyIndex <= 0;
                this.redoBtn.disabled = HistoryManager.historyIndex >= HistoryManager.history.length - 1;
            },
            updatePropertiesPanel() {
                this.propertiesContent.innerHTML = '';
                const obj = App.selectedObject;
                if (obj) {
                    let dimensionInputs = '';
                    if (obj.type === 'circle') {
                        dimensionInputs = `<div><label>Radius:</label><input type="number" id="radius-input" value="${Math.round(obj.radius)}"></div>`;
                    } else {
                        dimensionInputs = `
                            <div><label>Width:</label><input type="number" id="width-input" value="${Math.round(obj.width)}"></div>
                            <div><label>Height:</label><input type="number" id="height-input" value="${Math.round(obj.height)}"></div>`;
                    }

                    this.propertiesContent.innerHTML = `
                        <div><label>Text:</label><input type="text" id="text-input" value="${obj.text || ''}"></div>
                        <div><label>Color:</label><input type="color" id="color-input" value="${obj.color || '#ffffff'}"></div>
                        <div><label>X:</label><input type="number" id="x-input" value="${Math.round(obj.x)}"></div>
                        <div><label>Y:</label><input type="number" id="y-input" value="${Math.round(obj.y)}"></div>
                        ${dimensionInputs}`;

                    document.getElementById('text-input').addEventListener('input', (e) => { obj.text = e.target.value; Renderer.draw(); });
                    document.getElementById('color-input').addEventListener('input', (e) => { obj.color = e.target.value; Renderer.draw(); });
                    document.getElementById('x-input').addEventListener('input', (e) => { obj.x = parseInt(e.target.value, 10); Renderer.draw(); });
                    document.getElementById('y-input').addEventListener('input', (e) => { obj.y = parseInt(e.target.value, 10); Renderer.draw(); });
                    if (obj.type === 'circle') {
                        document.getElementById('radius-input').addEventListener('input', (e) => { obj.radius = parseInt(e.target.value, 10); Renderer.draw(); });
                        document.getElementById('radius-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                    } else {
                        document.getElementById('width-input').addEventListener('input', (e) => { obj.width = parseInt(e.target.value, 10); Renderer.draw(); });
                        document.getElementById('height-input').addEventListener('input', (e) => { obj.height = parseInt(e.target.value, 10); Renderer.draw(); });
                        document.getElementById('width-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                        document.getElementById('height-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                    }

                    document.getElementById('text-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                    document.getElementById('color-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                    document.getElementById('x-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                    document.getElementById('y-input').addEventListener('change', () => HistoryManager.saveState(App.canvasObjects, App.connections));
                }
            }
        },

        eventHandlers: {
            init() {
                canvas.addEventListener('dragover', this.onDragOver);
                canvas.addEventListener('drop', this.onDrop);
                canvas.addEventListener('mousedown', this.onMouseDown);
                canvas.addEventListener('mousemove', this.onMouseMove);
                canvas.addEventListener('mouseup', this.onMouseUp);
                canvas.addEventListener('mouseleave', this.onMouseLeave);
                canvas.addEventListener('wheel', this.onWheel);
                window.addEventListener('keydown', this.onKeyDown);
                window.addEventListener('resize', () => App.resizeCanvas());
            },
            onDragOver(e) { e.preventDefault(); },
            onDrop(e) {
                e.preventDefault();
                if (!App.draggedShape) return;
                let mouseX = (e.clientX - canvas.offsetLeft - App.translate.x) / App.scale;
                let mouseY = (e.clientY - canvas.offsetTop - App.translate.y) / App.scale;
                mouseX = Math.round(mouseX / App.gridSize) * App.gridSize;
                mouseY = Math.round(mouseY / App.gridSize) * App.gridSize;

                let newShape;
                switch (App.draggedShape) {
                    case 'rectangle': newShape = { id: Date.now(), type: 'rectangle', x: mouseX - 50, y: mouseY - 25, width: 100, height: 50, text: 'Rectangle' }; break;
                    case 'circle': newShape = { id: Date.now(), type: 'circle', x: mouseX - 25, y: mouseY - 25, radius: 25, text: 'Circle' }; break;
                    case 'diamond': newShape = { id: Date.now(), type: 'diamond', x: mouseX - 50, y: mouseY - 25, width: 100, height: 50, text: 'Diamond' }; break;
                    case 'arrow': newShape = { id: Date.now(), type: 'arrow', x: mouseX - 50, y: mouseY - 25, width: 100, height: 50, text: 'Arrow' }; break;
                }
                App.canvasObjects.push(newShape);
                HistoryManager.saveState(App.canvasObjects, App.connections);
                Renderer.draw();
                App.draggedShape = null;
            },
            onMouseDown(e) {
                const mouseX = (e.clientX - canvas.offsetLeft - App.translate.x) / App.scale;
                const mouseY = (e.clientY - canvas.offsetTop - App.translate.y) / App.scale;

                App.selectedObject = null; App.resizeHandle = null;

                for (let i = App.canvasObjects.length - 1; i >= 0; i--) {
                    const obj = App.canvasObjects[i];
                    const handle = ShapeUtils.getResizeHandleAt(mouseX, mouseY, obj);
                    if (handle) {
                        App.isResizing = true; App.resizeHandle = handle; App.selectedObject = obj;
                        App.dragStart = { x: obj.x, y: obj.y, width: obj.width, height: obj.height, radius: obj.radius };
                        break;
                    }
                    if (ShapeUtils.isPointInShape(mouseX, mouseY, obj)) {
                        App.selectedObject = obj;
                        if (e.ctrlKey || e.metaKey) {
                            App.isDrawingConnection = true; App.connectionStart.shape = App.selectedObject;
                        } else {
                            App.isDragging = true;
                            App.dragStart.x = mouseX - App.selectedObject.x; App.dragStart.y = mouseY - App.selectedObject.y;
                        }
                        break;
                    }
                }
                if (!App.selectedObject) {
                    App.isPanning = true;
                    App.panStart.x = e.clientX - App.translate.x; App.panStart.y = e.clientY - App.translate.y;
                }
                App.ui.updatePropertiesPanel();
                Renderer.draw();
            },
            onMouseMove(e) {
                App.mousePosition = { x: e.clientX, y: e.clientY };
                const mouseX = (e.clientX - canvas.offsetLeft - App.translate.x) / App.scale;
                const mouseY = (e.clientY - canvas.offsetTop - App.translate.y) / App.scale;

                if (App.isResizing && App.selectedObject) {
                    ShapeUtils.resizeShape(mouseX, mouseY);
                } else if (App.isDragging && App.selectedObject) {
                    App.selectedObject.x = mouseX - App.dragStart.x;
                    App.selectedObject.y = mouseY - App.dragStart.y;
                } else if (App.isPanning) {
                    App.translate.x = e.clientX - App.panStart.x;
                    App.translate.y = e.clientY - App.panStart.y;
                }
                Renderer.draw();
            },
            onMouseUp(e) {
                if (App.isDragging && App.selectedObject) {
                    App.selectedObject.x = Math.round(App.selectedObject.x / App.gridSize) * App.gridSize;
                    App.selectedObject.y = Math.round(App.selectedObject.y / App.gridSize) * App.gridSize;
                    HistoryManager.saveState(App.canvasObjects, App.connections);
                } else if (App.isResizing) {
                    HistoryManager.saveState(App.canvasObjects, App.connections);
                }
                if (App.isDrawingConnection) {
                    const mouseX = (e.clientX - canvas.offsetLeft - App.translate.x) / App.scale;
                    const mouseY = (e.clientY - canvas.offsetTop - App.translate.y) / App.scale;
                    let toShape = null;
                    for (let i = App.canvasObjects.length - 1; i >= 0; i--) {
                        if (ShapeUtils.isPointInShape(mouseX, mouseY, App.canvasObjects[i])) {
                            toShape = App.canvasObjects[i]; break;
                        }
                    }
                    if (toShape && toShape.id !== App.connectionStart.shape.id) {
                        App.connections.push({ from: App.connectionStart.shape.id, to: toShape.id });
                        HistoryManager.saveState(App.canvasObjects, App.connections);
                    }
                }
                App.isPanning = false; App.isDragging = false; App.isResizing = false; App.isDrawingConnection = false;
                App.ui.updatePropertiesPanel();
                Renderer.draw();
            },
            onMouseLeave() {
                App.isPanning = false; App.isDragging = false; App.isResizing = false; App.isDrawingConnection = false;
            },
            onWheel(e) {
                e.preventDefault();
                const zoomIntensity = 0.1;
                const wheel = e.deltaY < 0 ? 1 : -1;
                const zoom = Math.exp(wheel * zoomIntensity);
                const mouseX = e.clientX - canvas.offsetLeft;
                const mouseY = e.clientY - canvas.offsetTop;
                const mousePoint = { x: (mouseX - App.translate.x) / App.scale, y: (mouseY - App.translate.y) / App.scale };
                App.scale *= zoom;
                App.translate.x = mouseX - mousePoint.x * App.scale;
                App.translate.y = mouseY - mousePoint.y * App.scale;
                Renderer.draw();
            },
            onKeyDown(e) {
                if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
                    if (App.selectedObject) { App.copiedObject = JSON.parse(JSON.stringify(App.selectedObject)); }
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
                    if (App.copiedObject) {
                        const newShape = JSON.parse(JSON.stringify(App.copiedObject));
                        newShape.id = Date.now(); newShape.x += 20; newShape.y += 20;
                        App.canvasObjects.push(newShape); App.selectedObject = newShape;
                        HistoryManager.saveState(App.canvasObjects, App.connections);
                        Renderer.draw();
                    }
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); HistoryManager.undo();
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'y') { e.preventDefault(); HistoryManager.redo();
                } else if ((e.ctrlKey || e.metaKey) && e.key === 's') { e.preventDefault(); App.data.save();
                } else if ((e.key === 'Delete' || e.key === 'Backspace') && App.selectedObject) {
                    App.connections = App.connections.filter(conn => conn.from !== App.selectedObject.id && conn.to !== App.selectedObject.id);
                    App.canvasObjects = App.canvasObjects.filter(obj => obj.id !== App.selectedObject.id);
                    App.selectedObject = null;
                    App.ui.updatePropertiesPanel();
                    HistoryManager.saveState(App.canvasObjects, App.connections);
                    Renderer.draw();
                }
            }
        }
    };

    const Renderer = {
        draw() {
            ctx.save();
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.translate(App.translate.x, App.translate.y);
            ctx.scale(App.scale, App.scale);
            this.drawGrid();
            this.drawConnections();
            this.drawShapes();
            if (App.selectedObject) { this.drawResizeHandles(App.selectedObject); }
            if (App.isDrawingConnection) { this.drawConnectionLine(); }
            ctx.restore();
        },
        drawGrid() {
            ctx.strokeStyle = '#ddd'; ctx.lineWidth = 1 / App.scale;
            const viewLeft = -App.translate.x / App.scale;
            const viewTop = -App.translate.y / App.scale;
            const viewRight = (canvas.width - App.translate.x) / App.scale;
            const viewBottom = (canvas.height - App.translate.y) / App.scale;
            const startX = Math.floor(viewLeft / App.gridSize) * App.gridSize;
            const startY = Math.floor(viewTop / App.gridSize) * App.gridSize;

            for (let x = startX; x < viewRight; x += App.gridSize) {
                ctx.beginPath(); ctx.moveTo(x, viewTop); ctx.lineTo(x, viewBottom); ctx.stroke();
            }
            for (let y = startY; y < viewBottom; y += App.gridSize) {
                ctx.beginPath(); ctx.moveTo(viewLeft, y); ctx.lineTo(viewRight, y); ctx.stroke();
            }
        },
        drawConnections() {
            App.connections.forEach(conn => {
                const fromShape = App.canvasObjects.find(obj => obj.id === conn.from);
                const toShape = App.canvasObjects.find(obj => obj.id === conn.to);
                if (fromShape && toShape) {
                    const fromCenter = ShapeUtils.getShapeCenter(fromShape);
                    const toCenter = ShapeUtils.getShapeCenter(toShape);
                    ctx.beginPath(); ctx.moveTo(fromCenter.x, fromCenter.y); ctx.lineTo(toCenter.x, toCenter.y);
                    ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke();
                    if (conn.label) {
                        ctx.fillStyle = '#000'; ctx.font = '14px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                        ctx.fillText(conn.label, (fromCenter.x + toCenter.x) / 2, (fromCenter.y + toCenter.y) / 2 - 10);
                    }
                }
            });
        },
        drawShapes() {
            App.canvasObjects.forEach(obj => {
                ctx.fillStyle = obj.color || '#fff';
                ctx.strokeStyle = '#000'; ctx.lineWidth = 2;
                if (obj === App.selectedObject) { ctx.strokeStyle = 'blue'; ctx.lineWidth = 3; }
                ctx.beginPath();
                switch (obj.type) {
                    case 'rectangle': ctx.rect(obj.x, obj.y, obj.width, obj.height); break;
                    case 'circle': ctx.arc(obj.x + obj.radius, obj.y + obj.radius, obj.radius, 0, 2 * Math.PI); break;
                    case 'diamond':
                        ctx.moveTo(obj.x + obj.width / 2, obj.y);
                        ctx.lineTo(obj.x + obj.width, obj.y + obj.height / 2);
                        ctx.lineTo(obj.x + obj.width / 2, obj.y + obj.height);
                        ctx.lineTo(obj.x, obj.y + obj.height / 2);
                        ctx.closePath(); break;
                    case 'arrow':
                        ctx.moveTo(obj.x, obj.y + obj.height / 4);
                        ctx.lineTo(obj.x + obj.width / 2, obj.y + obj.height / 4);
                        ctx.lineTo(obj.x + obj.width / 2, obj.y);
                        ctx.lineTo(obj.x + obj.width, obj.y + obj.height / 2);
                        ctx.lineTo(obj.x + obj.width / 2, obj.y + obj.height);
                        ctx.lineTo(obj.x + obj.width / 2, obj.y + (obj.height * 3 / 4));
                        ctx.lineTo(obj.x, obj.y + (obj.height * 3 / 4));
                        ctx.closePath(); break;
                }
                ctx.fill(); ctx.stroke();
                if (obj.text) {
                    ctx.fillStyle = '#000'; ctx.font = '16px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    let textX, textY;
                    if (obj.type === 'circle') { textX = obj.x + obj.radius; textY = obj.y + obj.radius; }
                    else { textX = obj.x + obj.width / 2; textY = obj.y + obj.height / 2; }
                    ctx.fillText(obj.text, textX, textY);
                }
            });
        },
        drawResizeHandles(obj) {
            if (!obj) return;
            const handles = ShapeUtils.getResizeHandles(obj);
            ctx.fillStyle = 'blue';
            for (const handle in handles) {
                const pos = handles[handle];
                ctx.fillRect(pos.x - 4, pos.y - 4, 8, 8);
            }
        },
        drawConnectionLine() {
            const mouseX = (App.mousePosition.x - canvas.offsetLeft - App.translate.x) / App.scale;
            const mouseY = (App.mousePosition.y - canvas.offsetTop - App.translate.y) / App.scale;
            const fromCenter = ShapeUtils.getShapeCenter(App.connectionStart.shape);
            ctx.beginPath(); ctx.moveTo(fromCenter.x, fromCenter.y); ctx.lineTo(mouseX, mouseY);
            ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
        }
    };

    const HistoryManager = {
        history: [],
        historyIndex: -1,

        saveState(objects, connections) {
            if (this.historyIndex < this.history.length - 1) {
                this.history = this.history.slice(0, this.historyIndex + 1);
            }
            const state = {
                objects: JSON.parse(JSON.stringify(objects)),
                connections: JSON.parse(JSON.stringify(connections))
            };
            this.history.push(state);
            this.historyIndex++;
            App.ui.updateUndoRedoButtons();
        },
        undo() {
            if (this.historyIndex > 0) {
                this.historyIndex--;
                const state = this.history[this.historyIndex];
                App.canvasObjects = JSON.parse(JSON.stringify(state.objects));
                App.connections = JSON.parse(JSON.stringify(state.connections));
                App.selectedObject = null;
                App.ui.updatePropertiesPanel();
                Renderer.draw();
            }
            App.ui.updateUndoRedoButtons();
        },
        redo() {
            if (this.historyIndex < this.history.length - 1) {
                this.historyIndex++;
                const state = this.history[this.historyIndex];
                App.canvasObjects = JSON.parse(JSON.stringify(state.objects));
                App.connections = JSON.parse(JSON.stringify(state.connections));
                App.selectedObject = null;
                App.ui.updatePropertiesPanel();
                Renderer.draw();
            }
            App.ui.updateUndoRedoButtons();
        }
    };

    const ShapeUtils = {
        getShapeCenter(shape) {
            if (shape.type === 'circle') { return { x: shape.x + shape.radius, y: shape.y + shape.radius }; }
            else { return { x: shape.x + shape.width / 2, y: shape.y + shape.height / 2 }; }
        },
        isPointInShape(x, y, obj) {
            if (!obj) return false;
            switch (obj.type) {
                case 'rectangle': return x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height;
                case 'circle': const dx = x - (obj.x + obj.radius); const dy = y - (obj.y + obj.radius); return dx * dx + dy * dy <= obj.radius * obj.radius;
                case 'diamond': const centerX = obj.x + obj.width / 2; const centerY = obj.y + obj.height / 2; return Math.abs(x - centerX) / (obj.width / 2) + Math.abs(y - centerY) / (obj.height / 2) <= 1;
                case 'arrow': return x >= obj.x && x <= obj.x + obj.width && y >= obj.y && y <= obj.y + obj.height;
            }
            return false;
        },
        getResizeHandles(obj) {
            if (obj.type === 'circle') {
                return {
                    top: { x: obj.x + obj.radius, y: obj.y },
                    right: { x: obj.x + obj.radius * 2, y: obj.y + obj.radius },
                    bottom: { x: obj.x + obj.radius, y: obj.y + obj.radius * 2 },
                    left: { x: obj.x, y: obj.y + obj.radius }
                };
            }
            return {
                topLeft: { x: obj.x, y: obj.y }, topRight: { x: obj.x + obj.width, y: obj.y },
                bottomLeft: { x: obj.x, y: obj.y + obj.height }, bottomRight: { x: obj.x + obj.width, y: obj.y + obj.height }
            };
        },
        getResizeHandleAt(x, y, obj) {
            const handles = this.getResizeHandles(obj);
            for (const handle in handles) {
                const pos = handles[handle];
                if (x >= pos.x - 4 && x <= pos.x + 4 && y >= pos.y - 4 && y <= pos.y + 4) { return handle; }
            }
            return null;
        },
        resizeShape(mouseX, mouseY) {
            const { selectedObject, dragStart, resizeHandle, gridSize } = App;
            const originalX = dragStart.x; const originalY = dragStart.y;
            const originalWidth = dragStart.width; const originalHeight = dragStart.height;

            switch (resizeHandle) {
                case 'topLeft':
                    selectedObject.width = Math.max(gridSize, originalWidth + (originalX - mouseX));
                    selectedObject.height = Math.max(gridSize, originalHeight + (originalY - mouseY));
                    selectedObject.x = mouseX; selectedObject.y = mouseY; break;
                case 'topRight':
                    selectedObject.width = Math.max(gridSize, mouseX - originalX);
                    selectedObject.height = Math.max(gridSize, originalHeight + (originalY - mouseY));
                    selectedObject.y = mouseY; break;
                case 'bottomLeft':
                    selectedObject.width = Math.max(gridSize, originalWidth + (originalX - mouseX));
                    selectedObject.height = Math.max(gridSize, mouseY - originalY);
                    selectedObject.x = mouseX; break;
                case 'bottomRight':
                    selectedObject.width = Math.max(gridSize, mouseX - originalX);
                    selectedObject.height = Math.max(gridSize, mouseY - originalY); break;
                case 'top': selectedObject.radius = Math.max(gridSize / 2, dragStart.radius + (originalY - mouseY)); selectedObject.y = mouseY; break;
                case 'right': selectedObject.radius = Math.max(gridSize / 2, Math.abs(mouseX - originalX) / 2); break;
                case 'bottom': selectedObject.radius = Math.max(gridSize / 2, (mouseY - originalY) / 2); break;
                case 'left': selectedObject.radius = Math.max(gridSize / 2, dragStart.radius + (originalX - mouseX)); selectedObject.x = mouseX; break;
            }
        }
    };

    App.init();
});
