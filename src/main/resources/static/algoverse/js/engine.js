
/* ==========================================================
   ALGOVERSE - PROFESSIONAL 3D VISUALIZATION ENGINE
   Three.js | Sorting | Array | Stack | Queue
   Linked List | Heap | Binary Tree | Graph
========================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* ==========================================================
   GLOBAL STATE
========================================================== */

let scene = null;
let camera = null;
let renderer = null;
let controls = null;
let container = null;

let resizeObserver = null;
let animationFrameId = null;
let animationId = 0;

let currentGroup = null;
let previousPositions = new Map();

const COLORS = {
    blue: 0x087dff,
    purple: 0xb52cff,
    green: 0x00e6a0,
    yellow: 0xffbd32,
    red: 0xff386b,
    white: 0xffffff,
    line: 0x9c58ff
};

const ANIMATION_DURATION = 550;

/* ==========================================================
   INITIALIZE ENGINE
========================================================== */

export function initEngine(element) {

    if (!element) {
        throw new Error("3D visualization container not found.");
    }

    // Avoid duplicate renderers.
    disposeEngine();

    container = element;
    container.innerHTML = "";

    try {

        scene = new THREE.Scene();

        scene.background = new THREE.Color(0x080b1b);
        scene.fog = new THREE.Fog(0x080b1b, 25, 55);

        camera = new THREE.PerspectiveCamera(
            42,
            1,
            0.1,
            150
        );

        camera.position.set(0, 8, 17);

        renderer = new THREE.WebGLRenderer({
            antialias: true,
            alpha: false,
            powerPreference: "high-performance"
        });

        renderer.setPixelRatio(
            Math.min(window.devicePixelRatio || 1, 2)
        );

        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.2;

        renderer.domElement.style.width = "100%";
        renderer.domElement.style.height = "100%";
        renderer.domElement.style.display = "block";

        container.appendChild(renderer.domElement);

        controls = new OrbitControls(
            camera,
            renderer.domElement
        );

        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.enablePan = true;
        controls.minDistance = 6;
        controls.maxDistance = 35;
        controls.maxPolarAngle = Math.PI * 0.48;

        controls.target.set(0, 1.5, 0);

        createLights();
        createEnvironment();

        if (typeof ResizeObserver !== "undefined") {
            resizeObserver = new ResizeObserver(resize);
            resizeObserver.observe(container);
        } else {
            window.addEventListener("resize", resize);
        }

        resize();
        animate();

    } catch (error) {

        console.error("Three.js initialization failed:", error);

        disposeEngine();

        throw new Error(
            "3D engine initialization failed: " + error.message
        );
    }
}

/* ==========================================================
   LIGHTS
========================================================== */

function createLights() {

    scene.add(
        new THREE.AmbientLight(0xffffff, 1.5)
    );

    const mainLight = new THREE.DirectionalLight(
        0xffffff,
        2
    );

    mainLight.position.set(-5, 12, 8);
    mainLight.castShadow = true;
    mainLight.shadow.mapSize.set(2048, 2048);

    scene.add(mainLight);

    const blueLight = new THREE.PointLight(
        0x087dff,
        100,
        30
    );

    blueLight.position.set(-6, 4, 3);
    scene.add(blueLight);

    const purpleLight = new THREE.PointLight(
        0xb52cff,
        120,
        30
    );

    purpleLight.position.set(6, 4, 3);
    scene.add(purpleLight);
}

/* ==========================================================
   ENVIRONMENT
========================================================== */

function createEnvironment() {

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(100, 100),
        new THREE.MeshStandardMaterial({
            color: 0x090e22,
            roughness: 0.7,
            metalness: 0.3
        })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.16;
    floor.receiveShadow = true;

    scene.add(floor);

    const grid = new THREE.GridHelper(
        100,
        80,
        0x7828cb,
        0x29234e
    );

    grid.position.y = -0.14;
    grid.material.transparent = true;
    grid.material.opacity = 0.4;

    scene.add(grid);

    const platform = new THREE.Mesh(
        new THREE.CylinderGeometry(
            5.5,
            5.5,
            0.28,
            96
        ),
        new THREE.MeshStandardMaterial({
            color: 0x111538,
            metalness: 0.8,
            roughness: 0.25,
            emissive: 0x29105c,
            emissiveIntensity: 0.5
        })
    );

    platform.position.y = 0.02;
    platform.receiveShadow = true;

    scene.add(platform);

    const ring = new THREE.Mesh(
        new THREE.TorusGeometry(
            5.55,
            0.045,
            16,
            120
        ),
        new THREE.MeshBasicMaterial({
            color: 0xc02cff
        })
    );

    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.04;

    scene.add(ring);
}

/* ==========================================================
   RESIZE
========================================================== */

function resize() {

    if (!renderer || !container || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height, false);
}

/* ==========================================================
   ANIMATION LOOP
========================================================== */

function animate() {

    animationFrameId = requestAnimationFrame(animate);

    if (controls) {
        controls.update();
    }

    if (renderer && scene && camera) {
        renderer.render(scene, camera);
    }
}

/* ==========================================================
   MATERIAL
========================================================== */

function makeMaterial(color) {

    return new THREE.MeshPhysicalMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.25,
        metalness: 0.35,
        roughness: 0.25,
        clearcoat: 1
    });
}

/* ==========================================================
   TEXT LABEL
========================================================== */


/* ==========================================================
   RESPONSIVE 3D TEXT LABEL
   Supports short and long numeric values
========================================================== */

function makeLabel(value) {
    const canvas = document.createElement("canvas");

    canvas.width = 768;
    canvas.height = 256;

    const ctx = canvas.getContext("2d");
    const text = String(value);

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Automatically fit text inside the label.
    let fontSize = 150;
    ctx.font = `bold ${fontSize}px Arial`;

    while (
        ctx.measureText(text).width > 680 &&
        fontSize > 40
        ) {
        fontSize -= 5;
        ctx.font = `bold ${fontSize}px Arial`;
    }

    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = 14;

    ctx.fillText(text, 384, 128);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = renderer
        ? renderer.capabilities.getMaxAnisotropy()
        : 1;

    const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthTest: false,
            depthWrite: false
        })
    );

    // Width adapts to the number of characters.
    const labelWidth = Math.min(
        2.0,
        Math.max(1.15, 0.65 + text.length * 0.30)
    );

    sprite.scale.set(labelWidth, 0.65, 1);

    return sprite;
}


/* ==========================================================
   CONNECTION LINES
========================================================== */

function addLine(parent, start, end, color = COLORS.line) {

    const geometry = new THREE.BufferGeometry()
        .setFromPoints([start, end]);

    const material = new THREE.LineBasicMaterial({
        color,
        transparent: true,
        opacity: 0.95
    });

    const line = new THREE.Line(geometry, material);

    parent.add(line);

    return line;
}

/* ==========================================================
   POSITION KEY
   Matches duplicate values by occurrence.
========================================================== */

function createPositionKeys(values) {

    const counts = new Map();

    return values.map(value => {

        const key = String(value);
        const count = counts.get(key) || 0;

        counts.set(key, count + 1);

        return `${key}__${count}`;
    });
}

/* ==========================================================
   CREATE BAR
========================================================== */

function createBar(parent, value, index, count, step) {

    const numericValues = step.values
        .map(v => Math.abs(Number(v)) || 0);

    const max = Math.max(...numericValues, 1);

    const spacing = Math.min(1.35, 10 / Math.max(count, 1));

    const height =
        0.55 + (Math.abs(Number(value)) / max) * 3.5;

    const x = (index - (count - 1) / 2) * spacing;

    const active = step.active?.includes(index);
    const sorted = step.sorted?.includes(index);

    const color = sorted
        ? COLORS.green
        : active
            ? COLORS.purple
            : COLORS.blue;

    const group = new THREE.Group();

    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(
            spacing * 0.82,
            height,
            0.75
        ),
        makeMaterial(color)
    );

    mesh.position.y = height / 2 + 0.24;
    mesh.castShadow = true;

    group.add(mesh);

    const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(mesh.geometry),
        new THREE.LineBasicMaterial({
            color: active ? 0xffb8ff : 0x6bd4ff
        })
    );

    edges.position.copy(mesh.position);
    group.add(edges);

    const label = makeLabel(value);

    label.position.set(
        0,
        height / 2 + 0.24,
        0.48
    );

    group.add(label);

    const target = new THREE.Vector3(x, 0, 0);

    parent.add(group);

    return { group, target };
}

/* ==========================================================
   DRAW ARRAY / SORTING
========================================================== */

function drawBars(parent, step, oldPositions) {

    const values = step.values || [];
    const keys = createPositionKeys(values);

    const items = [];
    const nextPositions = new Map();

    values.forEach((value, index) => {

        const key = keys[index];

        const item = createBar(
            parent,
            value,
            index,
            values.length,
            step
        );

        const old = oldPositions.get(key);

        if (old) {
            item.group.position.copy(old);
        } else {
            item.group.position.set(
                item.target.x,
                -2,
                item.target.z
            );
        }

        items.push({
            group: item.group,
            start: item.group.position.clone(),
            target: item.target
        });

        nextPositions.set(key, item.target.clone());
    });

    return { items, nextPositions };
}

/* ==========================================================
   DRAW STACK / QUEUE / LINKED LIST
========================================================== */

function drawLinear(parent, step, type, oldPositions) {

    const values = step.values || [];
    const keys = createPositionKeys(values);

    const items = [];
    const nextPositions = new Map();

    const spacing = Math.min(
        1.3,
        10 / Math.max(values.length, 1)
    );

    values.forEach((value, index) => {

        let x = (index - (values.length - 1) / 2) * spacing;
        let y = 0.75;

        if (type === "stack") {
            x = 0;
            y = 0.65 + (values.length - index - 1) * 0.95;
        }

        const group = new THREE.Group();

        const active = step.active?.includes(index);

        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(1.1, 0.82, 0.72),
            makeMaterial(active ? COLORS.purple : COLORS.blue)
        );

        mesh.castShadow = true;
        group.add(mesh);

        const label = makeLabel(value);
        label.position.z = 0.48;

        group.add(label);

        const target = new THREE.Vector3(x, y, 0);
        const old = oldPositions.get(keys[index]);

        group.position.copy(
            old || new THREE.Vector3(x, -2, 0)
        );

        parent.add(group);

        items.push({
            group,
            start: group.position.clone(),
            target
        });

        nextPositions.set(keys[index], target.clone());
    });

    if (type !== "stack") {

        for (let i = 0; i < items.length - 1; i++) {

            const a = items[i].target.clone();
            const b = items[i + 1].target.clone();

            a.x += 0.57;
            b.x -= 0.57;

            addLine(parent, a, b);
        }
    }

    return { items, nextPositions };
}

/* ==========================================================
   DRAW TREE / HEAP
   Null entries are not rendered as nodes.
========================================================== */

function drawTree(parent, step, oldPositions) {

    const values = step.values || [];

    const items = [];
    const nextPositions = new Map();

    const positions = new Map();

    values.forEach((value, index) => {

        if (value === null || value === undefined) return;

        const depth = Math.floor(Math.log2(index + 1));
        const first = Math.pow(2, depth) - 1;
        const offset = index - first;
        const count = Math.pow(2, depth);

        const position = new THREE.Vector3(
            ((offset + 0.5) / count - 0.5) * 9,
            4.4 - depth * 1.5,
            0
        );

        positions.set(index, position);
    });

    // Draw only valid parent-child connections.
    positions.forEach((position, index) => {

        if (index === 0) return;

        const parentIndex = Math.floor((index - 1) / 2);
        const parentPosition = positions.get(parentIndex);

        if (parentPosition) {
            addLine(parent, parentPosition, position);
        }
    });

    const keys = createPositionKeys(values);

    values.forEach((value, index) => {

        if (value === null || value === undefined) return;

        const position = positions.get(index);
        const group = new THREE.Group();

        const active = step.active?.includes(index);

        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 48, 48),
            makeMaterial(active ? COLORS.purple : COLORS.blue)
        );

        sphere.castShadow = true;
        group.add(sphere);

        const label = makeLabel(value);
        label.position.z = 0.55;

        group.add(label);

        const old = oldPositions.get(keys[index]);

        group.position.copy(
            old || new THREE.Vector3(position.x, -1, 0)
        );

        parent.add(group);

        items.push({
            group,
            start: group.position.clone(),
            target: position
        });

        nextPositions.set(keys[index], position.clone());
    });

    return { items, nextPositions };
}

/* ==========================================================
   GRAPH EDGE NORMALIZATION
========================================================== */

function getGraphEdges(graphData) {

    if (!graphData?.edges) return [];

    return graphData.edges.map(edge => {

        if (Array.isArray(edge)) {
            return [String(edge[0]), String(edge[1])];
        }

        if (typeof edge === "string") {
            const parts = edge.split("-").map(v => v.trim());

            return parts.length === 2
                ? [parts[0], parts[1]]
                : null;
        }

        if (edge && typeof edge === "object") {
            const from = edge.from ?? edge.source;
            const to = edge.to ?? edge.target;

            if (from !== undefined && to !== undefined) {
                return [String(from), String(to)];
            }
        }

        return null;

    }).filter(Boolean);
}

/* ==========================================================
   DRAW GRAPH
========================================================== */

function drawGraph(parent, step, oldPositions, graphData = null) {

    const values = graphData?.nodes?.length
        ? graphData.nodes
        : (step.values || []);

    const items = [];
    const nextPositions = new Map();

    const positions = new Map();

    values.forEach((value, index) => {

        const angle =
            (index / Math.max(values.length, 1)) * Math.PI * 2;

        const position = new THREE.Vector3(
            Math.cos(angle) * 3.6,
            2.1 + Math.sin(angle * 2) * 0.35,
            Math.sin(angle) * 1.7
        );

        positions.set(String(value), position);
    });

    const edges = getGraphEdges(graphData);

    // Use the actual user-provided edges.
    edges.forEach(([from, to]) => {

        const start = positions.get(from);
        const end = positions.get(to);

        if (start && end) {
            addLine(parent, start, end);
        }
    });

    // If no graph edges are provided, show nodes only.
    const keys = createPositionKeys(values);

    values.forEach((value, index) => {

        const group = new THREE.Group();

        const active = step.active?.includes(index);

        const sphere = new THREE.Mesh(
            new THREE.SphereGeometry(0.55, 48, 48),
            makeMaterial(active ? COLORS.purple : COLORS.blue)
        );

        sphere.castShadow = true;
        group.add(sphere);

        const label = makeLabel(value);
        label.position.z = 0.62;

        group.add(label);

        const target = positions.get(String(value));
        const old = oldPositions.get(keys[index]);

        group.position.copy(
            old || new THREE.Vector3(target.x, -2, target.z)
        );

        parent.add(group);

        items.push({
            group,
            start: group.position.clone(),
            target
        });

        nextPositions.set(keys[index], target.clone());
    });

    return { items, nextPositions };
}

/* ==========================================================
   CLEAR OLD VISUALIZATION
========================================================== */

function clearGroup(group) {

    if (!group) return;

    group.traverse(object => {

        if (object.geometry) {
            object.geometry.dispose();
        }

        if (object.material) {

            const materials = Array.isArray(object.material)
                ? object.material
                : [object.material];

            materials.forEach(material => {

                if (material.map) {
                    material.map.dispose();
                }

                material.dispose();
            });
        }
    });

    if (scene) {
        scene.remove(group);
    }
}

function clearPreviousVisualization() {

    if (currentGroup) {
        clearGroup(currentGroup);
        currentGroup = null;
    }
}

/* ==========================================================
   ANIMATE OBJECTS
========================================================== */

function easeOut(t) {
    return 1 - Math.pow(1 - t, 3);
}

function animateItems(items, myId) {

    const startTime = performance.now();

    function update() {

        if (myId !== animationId) return;

        const elapsed = Math.min(
            (performance.now() - startTime) / ANIMATION_DURATION,
            1
        );

        const eased = easeOut(elapsed);

        items.forEach(item => {

            item.group.position.lerpVectors(
                item.start,
                item.target,
                eased
            );

            item.group.position.y +=
                Math.sin(eased * Math.PI) * 0.12;

            item.group.scale.setScalar(
                0.82 + eased * 0.18
            );
        });

        if (elapsed < 1) {

            requestAnimationFrame(update);

        } else {

            items.forEach(item => {

                item.group.position.copy(item.target);
                item.group.scale.setScalar(1);
            });
        }
    }

    update();
}

/* ==========================================================
   PUBLIC RENDER FUNCTION
   Third argument: optional graphData
========================================================== */

export function renderStep(type, step, graphData = null) {

    if (!scene || !step) return;

    animationId++;

    const myId = animationId;

    // Preserve old positions before clearing old objects.
    const oldPositions = previousPositions;

    clearPreviousVisualization();

    const group = new THREE.Group();

    scene.add(group);

    let result;

    if (
        type === "sorting" ||
        type === "array" ||
        type === "searching" ||
        type === "dynamic"
    ) {
        result = drawBars(group, step, oldPositions);
    }

    else if (
        type === "stack" ||
        type === "queue" ||
        type === "linked-list"
    ) {
        result = drawLinear(
            group,
            step,
            type,
            oldPositions
        );
    }

    else if (type === "heap" || type === "tree") {
        result = drawTree(
            group,
            step,
            oldPositions
        );
    }

    else if (type === "graph" || type === "traversal") {
        result = drawGraph(
            group,
            step,
            oldPositions,
            graphData
        );
    }

    currentGroup = group;

    previousPositions = result?.nextPositions || new Map();

    animateItems(result?.items || [], myId);

    if (controls) {

        const target = type === "stack"
            ? new THREE.Vector3(0, 2.2, 0)
            : new THREE.Vector3(0, 1.5, 0);

        controls.target.copy(target);
    }
}

/* ==========================================================
   CLEANUP
========================================================== */

export function disposeEngine() {

    animationId++;

    if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    if (resizeObserver) {
        resizeObserver.disconnect();
        resizeObserver = null;
    }

    window.removeEventListener("resize", resize);

    if (controls) {
        controls.dispose();
        controls = null;
    }

    clearPreviousVisualization();

    if (renderer) {
        renderer.dispose();

        if (renderer.domElement.parentElement) {
            renderer.domElement.remove();
        }

        renderer = null;
    }

    if (scene) {
        scene.clear();
        scene = null;
    }

    camera = null;
    container = null;

    previousPositions = new Map();
}
