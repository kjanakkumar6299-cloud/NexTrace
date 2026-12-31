(() => {
    "use strict";

    /* NexTrace AlgoX — Expanded Algorithm Visualizer */

    const $ = id => document.getElementById(id);
    const host = $("threeScene");
    const card = $("visualView");

    if (!host || !card || !window.THREE) {
        console.error("AlgoX: #threeScene, #visualView or Three.js is missing.");
        return;
    }

    const heading = card.querySelector(".visual-heading h2");
    const arrayLabel = card.querySelector(".array-label");
    const sceneWrap = card.querySelector(".scene-wrap");

    if (!sceneWrap) {
        console.error("AlgoX: .scene-wrap is missing.");
        return;
    }

    /* ---------- Controls ---------- */

    let toolbar = $("algoxDynamicToolbar");

    if (!toolbar) {
        toolbar = document.createElement("div");
        toolbar.id = "algoxDynamicToolbar";
        toolbar.className = "algox-dynamic-toolbar";

        toolbar.innerHTML = `
    <label>Category
      <select id="algoCategory">
        <option value="sorting">Sorting</option>
        <option value="searching">Searching</option>
        <option value="tree">Tree</option>
        <option value="graph">Graph</option>
        <option value="linkedlist">Linked List</option>
        <option value="stack">Stack</option>
        <option value="queue">Queue</option>
        <option value="hashtable">Hash Table</option>
      </select>
    </label>

    <label>Algorithm
      <select id="algoChoice"></select>
    </label>

    <label class="algo-input-label">Input
      <input id="algoInput" value="5,1,4,2,8">
    </label>

    <label class="algo-target-label">Target
      <input id="algoTarget" type="number" value="4">
    </label>

    <button id="algoBuild" type="button">Generate 3D</button>
  `;

        card.insertBefore(toolbar, sceneWrap);
    }

    const category = $("algoCategory");
    const algorithm = $("algoChoice");
    const input = $("algoInput");
    const targetInput = $("algoTarget");
    const buildButton = $("algoBuild");

    const algorithmGroups = {
        sorting: [
            "Bubble Sort",
            "Selection Sort",
            "Insertion Sort",
            "Merge Sort",
            "Quick Sort",
            "Heap Sort",
            "Shell Sort",
            "Counting Sort"
        ],

        searching: [
            "Linear Search",
            "Binary Search",
            "Jump Search",
            "Interpolation Search"
        ],

        tree: [
            "BST Insert",
            "BST Search",
            "BST Delete",
            "BST Inorder",
            "BST Preorder",
            "BST Postorder",
            "AVL Insert"
        ],

        graph: [
            "BFS",
            "DFS",
            "Dijkstra",
            "Bellman-Ford",
            "Floyd-Warshall",
            "Prim MST",
            "Kruskal MST"
        ],

        linkedlist: [
            "Linked List Build",
            "Linked List Search",
            "Linked List Insert",
            "Linked List Delete",
            "Linked List Reverse"
        ],

        stack: [
            "Stack Push",
            "Stack Pop",
            "Stack Peek"
        ],

        queue: [
            "Queue Enqueue",
            "Queue Dequeue",
            "Queue Circular Enqueue"
        ],

        hashtable: [
            "Hash Table Insert",
            "Hash Table Search",
            "Hash Table Delete"
        ]
    };

    function populateAlgorithms() {
        algorithm.innerHTML = "";

        (algorithmGroups[category.value] || []).forEach(name => {
            const option = document.createElement("option");
            option.value = name;
            option.textContent = name;
            algorithm.appendChild(option);
        });

        const defaults = {
            sorting: "5,1,4,2,8,3",
            searching: "5,1,4,2,8,3",
            tree: "50,30,70,20,40,60,80",
            graph: "0,1,2,3,4,5",
            linkedlist: "10,20,30,40,50",
            stack: "10,20,30,40",
            queue: "10,20,30,40",
            hashtable: "12,22,32,15,25"
        };

        input.value = defaults[category.value] || "5,1,4,2,8";
        buildTrace();
    }

    function readValues() {
        const vals = input.value
            .split(/[,\s]+/)
            .map(Number)
            .filter(Number.isFinite)
            .slice(0, 30);

        return vals.length ? vals : [5,1,4,2,8];
    }

    function clone(value) {
        return JSON.parse(JSON.stringify(value));
    }

    let trace = [];
    let step = 0;
    let playing = false;
    let timer = null;
    let speed = 1;
    let activeCategory = "sorting";

    function frame(state, active = [], kind = "step", message = "") {
        trace.push({
            state: clone(state),
            active: [...active],
            kind,
            message
        });
    }

    /* ---------- Three.js Scene ---------- */

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x080d20);
    scene.fog = new THREE.Fog(0x080d20, 28, 85);

    const camera = new THREE.PerspectiveCamera(
        45, 1, 0.1, 180
    );

    camera.position.set(8, 9, 17);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio || 1, 2)
    );

    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(
        camera,
        renderer.domElement
    );

    controls.enableDamping = true;
    controls.minDistance = 4;
    controls.maxDistance = 55;
    controls.maxPolarAngle = Math.PI / 2.02;

    scene.add(new THREE.AmbientLight(0xaabaff, 1.45));

    const keyLight = new THREE.PointLight(0x8b24ff, 120, 60);
    keyLight.position.set(0, 14, 8);
    scene.add(keyLight);

    const fillLight = new THREE.PointLight(0x00d9ff, 85, 55);
    fillLight.position.set(-12, 8, -8);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(90, 90),
        new THREE.MeshStandardMaterial({
            color: 0x101a38,
            roughness: 0.55,
            metalness: 0.35
        })
    );

    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.14;
    scene.add(floor);

    const grid = new THREE.GridHelper(
        80, 80, 0x6526c8, 0x1c315b
    );

    grid.position.y = -0.13;
    scene.add(grid);

    const world = new THREE.Group();
    scene.add(world);

    const mats = {
        normal: new THREE.MeshStandardMaterial({
            color: 0x087fff,
            emissive: 0x003b9c,
            emissiveIntensity: 0.65,
            metalness: 0.25,
            roughness: 0.28
        }),

        active: new THREE.MeshStandardMaterial({
            color: 0xe12bff,
            emissive: 0x9b00ff,
            emissiveIntensity: 1.25
        }),

        visited: new THREE.MeshStandardMaterial({
            color: 0x00d9b0,
            emissive: 0x007b68,
            emissiveIntensity: 0.85
        }),

        sorted: new THREE.MeshStandardMaterial({
            color: 0x18d995,
            emissive: 0x087b50,
            emissiveIntensity: 0.85
        }),

        edge: new THREE.LineBasicMaterial({
            color: 0x6e8dff,
            transparent: true,
            opacity: 0.9
        }),

        hotEdge: new THREE.LineBasicMaterial({
            color: 0xff45dd,
            transparent: true,
            opacity: 1
        })
    };

    function clearWorld() {
        while (world.children.length) {
            const obj = world.children.pop();

            obj.traverse(o => {
                if (o.geometry) o.geometry.dispose();

                if (o.material && !Object.values(mats).includes(o.material)) {
                    const materials = Array.isArray(o.material)
                        ? o.material
                        : [o.material];

                    materials.forEach(m => m.dispose());
                }
            });
        }
    }

    function line(a, b, hot = false) {
        const geometry = new THREE.BufferGeometry()
            .setFromPoints([a, b]);

        world.add(
            new THREE.Line(
                geometry,
                hot ? mats.hotEdge : mats.edge
            )
        );
    }

    function label(value, x, y, z, scale = 0.7) {
        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 128;

        const ctx = canvas.getContext("2d");

        ctx.clearRect(0, 0, 256, 128);
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 54px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "#00dfff";
        ctx.shadowBlur = 12;

        ctx.fillText(String(value), 128, 64);

        const texture = new THREE.CanvasTexture(canvas);

        const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                depthWrite: false
            })
        );

        sprite.position.set(x, y, z);
        sprite.scale.set(scale, scale * 0.5, 1);

        world.add(sprite);
    }

    function sphere(value, x, y, z, hot = false, visited = false) {
        const mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.48, 28, 20),
            hot ? mats.active : visited ? mats.visited : mats.normal
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;

        world.add(mesh);
        label(value, x, y + 0.78, z, 0.72);
    }

    function block(value, x, y, z, hot = false, visited = false, w = 1) {
        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(w, 0.72, 0.85),
            hot ? mats.active : visited ? mats.visited : mats.normal
        );

        mesh.position.set(x, y, z);
        mesh.castShadow = true;

        world.add(mesh);
        label(value, x, y + 0.58, z, 0.65);
    }

    /* ---------- Sorting Algorithms ---------- */

    function sortingTrace(a, name) {
        const n = a.length;

        frame({ values: a }, [], "start", `Start ${name}`);

        const push = (active, kind, msg) => {
            frame({ values: a }, active, kind, msg);
        };

        if (name === "Bubble Sort") {
            for (let i = 0; i < n - 1; i++) {
                let changed = false;

                for (let j = 0; j < n - i - 1; j++) {
                    push([j, j + 1], "compare",
                        `Compare ${a[j]} and ${a[j + 1]}`);

                    if (a[j] > a[j + 1]) {
                        [a[j], a[j + 1]] = [a[j + 1], a[j]];
                        changed = true;

                        push([j, j + 1], "swap",
                            `Swap ${a[j]} and ${a[j + 1]}`);
                    }
                }

                if (!changed) break;
            }

        } else if (name === "Selection Sort") {
            for (let i = 0; i < n - 1; i++) {
                let m = i;

                for (let j = i + 1; j < n; j++) {
                    push([m, j], "compare",
                        `Compare ${a[m]} and ${a[j]}`);

                    if (a[j] < a[m]) m = j;
                }

                [a[i], a[m]] = [a[m], a[i]];

                push([i, m], "swap",
                    `Place ${a[i]} at index ${i}`);
            }

        } else if (name === "Insertion Sort") {
            for (let i = 1; i < n; i++) {
                let key = a[i];
                let j = i - 1;

                while (j >= 0 && a[j] > key) {
                    a[j + 1] = a[j];

                    push([j, j + 1], "shift",
                        `Shift ${a[j]} right`);

                    j--;
                }

                a[j + 1] = key;

                push([j + 1], "insert",
                    `Insert ${key} at ${j + 1}`);
            }

        } else if (name === "Merge Sort") {
            function mergeSort(l, r) {
                if (r - l < 2) return;

                const m = (l + r) >> 1;

                mergeSort(l, m);
                mergeSort(m, r);

                const left = a.slice(l, m);
                const right = a.slice(m, r);

                let i = 0, j = 0, k = l;

                while (i < left.length && j < right.length) {
                    a[k] = left[i] <= right[j]
                        ? left[i++]
                        : right[j++];

                    push([k], "merge", `Write ${a[k]} at index ${k}`);
                    k++;
                }

                while (i < left.length) {
                    a[k] = left[i++];
                    push([k], "merge", `Write ${a[k]} at index ${k}`);
                    k++;
                }

                while (j < right.length) {
                    a[k] = right[j++];
                    push([k], "merge", `Write ${a[k]} at index ${k}`);
                    k++;
                }
            }

            mergeSort(0, n);

        } else if (name === "Quick Sort") {
            function qs(l, r) {
                if (l >= r) return;

                const pivot = a[r];
                let i = l;

                push([r], "pivot", `Pivot is ${pivot}`);

                for (let j = l; j < r; j++) {
                    push([j, r], "compare",
                        `Compare ${a[j]} with pivot ${pivot}`);

                    if (a[j] < pivot) {
                        [a[i], a[j]] = [a[j], a[i]];

                        push([i, j], "swap",
                            `Swap ${a[i]} and ${a[j]}`);

                        i++;
                    }
                }

                [a[i], a[r]] = [a[r], a[i]];

                push([i], "pivot", "Pivot placed");

                qs(l, i - 1);
                qs(i + 1, r);
            }

            qs(0, n - 1);

        } else if (name === "Heap Sort") {
            function heap(size, i) {
                let largest = i;
                const l = 2 * i + 1;
                const r = 2 * i + 2;

                if (l < size && a[l] > a[largest]) largest = l;
                if (r < size && a[r] > a[largest]) largest = r;

                if (largest !== i) {
                    [a[i], a[largest]] = [a[largest], a[i]];

                    push([i, largest], "swap", "Heapify swap");
                    heap(size, largest);
                }
            }

            for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
                heap(n, i);
            }

            for (let e = n - 1; e > 0; e--) {
                [a[0], a[e]] = [a[e], a[0]];

                push([0, e], "swap", "Move maximum to sorted end");
                heap(e, 0);
            }

        } else if (name === "Shell Sort") {
            for (
                let gap = Math.floor(n / 2);
                gap > 0;
                gap = Math.floor(gap / 2)
            ) {
                for (let i = gap; i < n; i++) {
                    const temp = a[i];
                    let j = i;

                    while (j >= gap && a[j - gap] > temp) {
                        a[j] = a[j - gap];

                        push([j - gap, j], "shift",
                            `Shift ${a[j]} by gap ${gap}`);

                        j -= gap;
                    }

                    a[j] = temp;
                    push([j], "insert", `Place ${temp}`);
                }
            }

        } else if (name === "Counting Sort") {
            if (
                a.some(v => !Number.isInteger(v)) ||
                Math.max(...a) - Math.min(...a) > 1000
            ) {
                push([], "warning",
                    "Counting Sort needs integers with a reasonable value range.");

            } else {
                const min = Math.min(...a);
                const max = Math.max(...a);
                const counts = Array(max - min + 1).fill(0);

                a.forEach(v => counts[v - min]++);

                let k = 0;

                counts.forEach((c, i) => {
                    while (c--) {
                        a[k] = i + min;

                        push([k], "count",
                            `Write ${a[k]} from count table`);

                        k++;
                    }
                });
            }
        }

        frame({ values: a }, [], "done",
            `Sorted: ${a.join(", ")}`);
    }

    /* ---------- Searching Algorithms ---------- */

    function searchingTrace(values, name) {
        const a =
            name === "Binary Search" || name === "Interpolation Search"
                ? [...values].sort((x, y) => x - y)
                : [...values];

        const target = Number(targetInput.value);

        frame({ values: a, target }, [], "start",
            `Search target ${target}`);

        const hit = i => frame(
            { values: a, target },
            [i],
            "found",
            `Found ${target} at index ${i}`
        );

        if (name === "Linear Search") {
            for (let i = 0; i < a.length; i++) {
                frame({ values: a, target }, [i], "compare",
                    `Check index ${i}: ${a[i]}`);

                if (a[i] === target) {
                    hit(i);
                    break;
                }
            }
        }

        if (name === "Binary Search") {
            let l = 0;
            let r = a.length - 1;

            while (l <= r) {
                const m = (l + r) >> 1;

                frame({ values: a, target }, [l, m, r],
                    "compare", `low=${l}, mid=${m}, high=${r}`);

                if (a[m] === target) {
                    hit(m);
                    break;
                }

                if (a[m] < target) l = m + 1;
                else r = m - 1;
            }
        }

        if (name === "Jump Search") {
            const n = a.length;
            const jump = Math.max(1, Math.floor(Math.sqrt(n)));

            let start = 0;
            let end = jump;

            while (
                start < n &&
                a[Math.min(end, n) - 1] < target
                ) {
                frame({ values: a, target },
                    [Math.min(end, n) - 1],
                    "compare",
                    "Jump to next block"
                );

                start = end;
                end += jump;
            }

            for (let i = start; i < Math.min(end, n); i++) {
                frame({ values: a, target }, [i],
                    "compare", `Linear check ${a[i]}`);

                if (a[i] === target) {
                    hit(i);
                    break;
                }

                if (a[i] > target) break;
            }
        }

        if (name === "Interpolation Search") {
            let l = 0;
            let r = a.length - 1;

            while (
                l <= r &&
                target >= a[l] &&
                target <= a[r]
                ) {
                if (a[l] === a[r]) {
                    if (a[l] === target) hit(l);
                    break;
                }

                const p = l + Math.floor(
                    (target - a[l]) * (r - l) / (a[r] - a[l])
                );

                frame({ values: a, target }, [p],
                    "compare", `Probe index ${p}`);

                if (a[p] === target) {
                    hit(p);
                    break;
                }

                if (a[p] < target) l = p + 1;
                else r = p - 1;
            }
        }

        if (!trace.some(f => f.kind === "found")) {
            frame({ values: a, target }, [],
                "missing", `${target} not found`);
        }
    }

    /* ---------- BST and AVL Tree ---------- */

    function treeTrace(values, name) {
        const make = v => ({
            v,
            left: null,
            right: null,
            h: 1
        });

        let root = null;

        const height = n => n ? n.h : 0;

        const update = n => {
            if (n) {
                n.h = 1 + Math.max(height(n.left), height(n.right));
            }
            return n;
        };

        const rotateRight = y => {
            const x = y.left;
            const t = x.right;

            x.right = y;
            y.left = t;

            update(y);
            update(x);

            return x;
        };

        const rotateLeft = x => {
            const y = x.right;
            const t = y.left;

            y.left = x;
            x.right = t;

            update(x);
            update(y);

            return y;
        };

        function insert(node, v, avl = false) {
            if (!node) return make(v);

            if (v < node.v) {
                node.left = insert(node.left, v, avl);
            } else if (v > node.v) {
                node.right = insert(node.right, v, avl);
            } else {
                return node;
            }

            update(node);

            if (!avl) return node;

            const b = height(node.left) - height(node.right);

            if (b > 1 && v < node.left.v) {
                return rotateRight(node);
            }

            if (b < -1 && v > node.right.v) {
                return rotateLeft(node);
            }

            if (b > 1 && v > node.left.v) {
                node.left = rotateLeft(node.left);
                return rotateRight(node);
            }

            if (b < -1 && v < node.right.v) {
                node.right = rotateRight(node.right);
                return rotateLeft(node);
            }

            return node;
        }

        function remove(node, v) {
            if (!node) return null;

            if (v < node.v) {
                node.left = remove(node.left, v);

            } else if (v > node.v) {
                node.right = remove(node.right, v);

            } else {
                if (!node.left) return node.right;
                if (!node.right) return node.left;

                let s = node.right;

                while (s.left) s = s.left;

                node.v = s.v;
                node.right = remove(node.right, s.v);
            }

            return update(node);
        }

        function layout() {
            const nodes = [];
            const edges = [];
            let x = 0;

            function walk(n, depth, parent) {
                if (!n) return;

                walk(n.left, depth + 1, n);

                const item = {
                    v: n.v,
                    x: (x++ - (values.length - 1) / 2) * 1.65,
                    y: 6 - depth * 2,
                    z: 0
                };

                nodes.push(item);

                if (parent !== null) {
                    edges.push([parent, n.v]);
                }

                walk(n.right, depth + 1, n);
            }

            walk(root, 0, null);

            function place(n, xp, yp, offset, path) {
                if (!n) return;

                const item = nodes.find(q => q.v === n.v);

                if (item) {
                    item.x = xp;
                    item.y = yp;
                    item.path = path;
                }

                place(n.left, xp - offset, yp - 2,
                    offset * 0.52, path + "L");

                place(n.right, xp + offset, yp - 2,
                    offset * 0.52, path + "R");
            }

            if (root) {
                place(
                    root,
                    0,
                    6,
                    Math.max(1.5, Math.min(5, values.length * 0.35)),
                    ""
                );
            }

            return { nodes, edges };
        }

        function record(active, kind, msg) {
            frame(layout(), active, kind, msg);
        }

        const seed = values.length
            ? values
            : [50, 30, 70, 20, 40, 60, 80];

        root = insert(null, seed[0], name === "AVL Insert");

        record([seed[0]], "insert", `Create root ${seed[0]}`);

        if (name === "BST Insert" || name === "AVL Insert") {
            seed.slice(1).forEach(v => {
                root = insert(root, v, name === "AVL Insert");

                record(
                    [v],
                    "insert",
                    `${name === "AVL Insert" ? "AVL insert" : "Insert"} ${v}; rebalance if needed`
                );
            });

        } else {
            seed.slice(1).forEach(v => {
                root = insert(root, v, false);
            });

            record([], "start", "Build starting BST");
        }

        if (name === "BST Search") {
            const t = Number(targetInput.value);
            let n = root;

            while (n) {
                record([n.v], "compare",
                    `Compare ${t} with ${n.v}`);

                if (n.v === t) {
                    record([t], "found", `Found ${t}`);
                    break;
                }

                n = t < n.v ? n.left : n.right;
            }

            if (!n) {
                record([], "missing", `${t} not found`);
            }
        }

        if (name === "BST Delete") {
            const t = Number(targetInput.value);

            record([t], "delete", `Delete ${t}`);

            root = remove(root, t);

            record([], "done", "Delete operation complete");
        }

        if (
            name.includes("Inorder") ||
            name.includes("Preorder") ||
            name.includes("Postorder")
        ) {
            const order = [];

            function walk(n) {
                if (!n) return;

                if (name.includes("Preorder")) {
                    order.push(n.v);
                    record([n.v], "visit", `Visit ${n.v}`);
                }

                walk(n.left);

                if (name.includes("Inorder")) {
                    order.push(n.v);
                    record([n.v], "visit", `Visit ${n.v}`);
                }

                walk(n.right);

                if (name.includes("Postorder")) {
                    order.push(n.v);
                    record([n.v], "visit", `Visit ${n.v}`);
                }
            }

            walk(root);

            record(
                [],
                "done",
                `${name.replace("BST ", "")}: ${order.join(", ")}`
            );
        }

        record([], "done", `${name} complete`);
    }

    /* ---------- Graph Algorithms ---------- */

    function graphTrace(name) {
        const nodes = Array.from({ length: 7 }, (_, id) => {
            const a = id * Math.PI * 2 / 7;

            return {
                id,
                x: Math.cos(a) * 4,
                y: 1.5 + (id % 2) * 0.6,
                z: Math.sin(a) * 4
            };
        });

        const edges = [
            [0,1,2],
            [0,2,4],
            [1,3,1],
            [1,4,7],
            [2,4,1],
            [3,5,3],
            [4,5,2],
            [5,6,2],
            [2,6,8]
        ];

        const adj = Array.from({ length: 7 }, () => []);

        edges.forEach(([a,b,w]) => {
            adj[a].push([b,w]);
            adj[b].push([a,w]);
        });

        const record = (active, visited, msg, kind = "visit", extra = {}) => {
            frame({
                nodes,
                edges,
                visited: [...visited],
                ...extra
            }, active, kind, msg);
        };

        let visited = [];

        frame({ nodes, edges, visited }, [],
            "start", `Start ${name}`);

        if (name === "BFS") {
            const q = [0];
            visited = [0];

            while (q.length) {
                const v = q.shift();

                record([v], visited, `Visit ${v}`);

                adj[v].forEach(([u]) => {
                    if (!visited.includes(u)) {
                        visited.push(u);
                        q.push(u);

                        record([u], visited,
                            `Discover ${u}`, "discover");
                    }
                });
            }

        } else if (name === "DFS") {
            function dfs(v) {
                visited.push(v);

                record([v], visited, `Visit ${v}`);

                adj[v].forEach(([u]) => {
                    if (!visited.includes(u)) dfs(u);
                });
            }

            dfs(0);

        } else if (name === "Dijkstra") {
            const d = Array(7).fill(Infinity);
            const used = [];

            d[0] = 0;

            for (let k = 0; k < 7; k++) {
                let v = -1;

                for (let i = 0; i < 7; i++) {
                    if (
                        !used.includes(i) &&
                        (v < 0 || d[i] < d[v])
                    ) {
                        v = i;
                    }
                }

                if (v < 0 || !Number.isFinite(d[v])) break;

                used.push(v);

                record(
                    [v],
                    used,
                    `Choose ${v}, distance ${d[v]}`,
                    "select",
                    {
                        distance: d.map(x =>
                            Number.isFinite(x) ? x : "∞"
                        )
                    }
                );

                adj[v].forEach(([u,w]) => {
                    if (d[u] > d[v] + w) {
                        d[u] = d[v] + w;

                        record(
                            [u],
                            used,
                            `Relax ${v} → ${u}: distance ${d[u]}`,
                            "relax",
                            {
                                distance: d.map(x =>
                                    Number.isFinite(x) ? x : "∞"
                                )
                            }
                        );
                    }
                });
            }

        } else if (name === "Bellman-Ford") {
            const d = Array(7).fill(Infinity);
            d[0] = 0;

            for (let pass = 1; pass < 7; pass++) {
                let changed = false;

                edges.forEach(([a,b,w]) => {
                    if (d[a] + w < d[b]) {
                        d[b] = d[a] + w;
                        changed = true;
                    }

                    if (d[b] + w < d[a]) {
                        d[a] = d[b] + w;
                        changed = true;
                    }

                    record(
                        [a,b],
                        visited,
                        `Relax edge ${a}-${b}`,
                        "relax",
                        {
                            distance: d.map(x =>
                                Number.isFinite(x) ? x : "∞"
                            )
                        }
                    );
                });

                if (!changed) break;
            }

        } else if (name === "Floyd-Warshall") {
            const d = Array.from({ length: 7 }, (_, i) =>
                Array.from({ length: 7 }, (_, j) =>
                    i === j ? 0 : Infinity
                )
            );

            edges.forEach(([a,b,w]) => {
                d[a][b] = d[b][a] = w;
            });

            for (let k = 0; k < 7; k++) {
                for (let i = 0; i < 7; i++) {
                    for (let j = 0; j < 7; j++) {
                        if (d[i][k] + d[k][j] < d[i][j]) {
                            d[i][j] = d[i][k] + d[k][j];

                            record(
                                [i,j,k],
                                visited,
                                `Improve path ${i} → ${j} via ${k}`,
                                "relax",
                                {
                                    distance: d.map(row =>
                                        row.map(x =>
                                            Number.isFinite(x) ? x : "∞"
                                        )
                                    )
                                }
                            );
                        }
                    }
                }
            }

        } else if (
            name === "Prim MST" ||
            name === "Kruskal MST"
        ) {
            const chosen = [];

            if (name === "Prim MST") {
                const used = new Set([0]);

                while (used.size < 7) {
                    let best = null;

                    edges.forEach(e => {
                        if (
                            used.has(e[0]) !== used.has(e[1]) &&
                            (!best || e[2] < best[2])
                        ) {
                            best = e;
                        }
                    });

                    if (!best) break;

                    chosen.push(best);

                    used.add(
                        used.has(best[0]) ? best[1] : best[0]
                    );

                    record(
                        [best[0], best[1]],
                        [...used],
                        `Add edge ${best[0]}-${best[1]} (weight ${best[2]})`,
                        "mst",
                        { chosen }
                    );
                }

            } else {
                const parent = Array.from({ length: 7 }, (_, i) => i);

                const find = x =>
                    parent[x] === x
                        ? x
                        : (parent[x] = find(parent[x]));

                edges
                    .slice()
                    .sort((a,b) => a[2] - b[2])
                    .forEach(e => {
                        let a = find(e[0]);
                        let b = find(e[1]);

                        if (a !== b) {
                            parent[a] = b;
                            chosen.push(e);

                            record(
                                [e[0], e[1]],
                                visited,
                                `Choose edge ${e[0]}-${e[1]} (weight ${e[2]})`,
                                "mst",
                                { chosen }
                            );
                        }
                    });
            }
        }

        frame({ nodes, edges, visited }, [],
            "done", `${name} completed`);
    }
    /* ---------- Linked List, Stack, Queue, Hash Table ---------- */

    function structureTrace(values, type, name) {
        let data = [];
        let table = {};

        const rec = (active, msg, kind = "operation") => {
            frame(
                { values: [...data], table: clone(table) },
                active,
                kind,
                msg
            );
        };

        if (type === "linkedlist") {
            data = [...values.slice(0, 10)];
            rec([], "Build linked list");

            if (name === "Linked List Search") {
                const t = Number(targetInput.value);

                for (let i = 0; i < data.length; i++) {
                    rec([i], `Check node ${data[i]}`, "compare");

                    if (data[i] === t) {
                        rec([i], `Found ${t}`, "found");
                        break;
                    }
                }

            } else if (name === "Linked List Insert") {
                const v = Number(targetInput.value);
                const index = Math.floor(data.length / 2);

                data.splice(index, 0, v);

                rec([index], `Insert ${v} in the middle`);

            } else if (name === "Linked List Delete") {
                const t = Number(targetInput.value);
                const i = data.indexOf(t);

                if (i >= 0) {
                    data.splice(i, 1);
                    rec([i], `Delete node ${t}`, "delete");
                } else {
                    rec([], `${t} not found`, "missing");
                }

            } else if (name === "Linked List Reverse") {
                data.reverse();
                rec([], "Reverse node links");

            } else {
                data.forEach((v, i) => {
                    rec([i], `Create node ${v}`);
                });
            }

        } else if (type === "stack") {
            data = [...values.slice(0, 10)];
            rec([], "Initial stack");

            if (name === "Stack Push") {
                const v = Number(targetInput.value);
                data.push(v);

                rec([data.length - 1], `Push ${v}`);

            } else if (name === "Stack Pop") {
                const v = data.pop();

                rec([], `Pop ${v}`);

            } else if (name === "Stack Peek") {
                rec(
                    data.length ? [data.length - 1] : [],
                    `Top is ${data[data.length - 1] ?? "empty"}`
                );
            }

        } else if (type === "queue") {
            data = [...values.slice(0, 10)];
            rec([], "Initial queue");

            if (
                name === "Queue Enqueue" ||
                name === "Queue Circular Enqueue"
            ) {
                const v = Number(targetInput.value);
                data.push(v);

                rec([data.length - 1], `Enqueue ${v}`);

            } else if (name === "Queue Dequeue") {
                const v = data.shift();

                rec([], `Dequeue ${v}`);
            }

        } else if (type === "hashtable") {
            values.slice(0, 12).forEach(v => {
                const k = ((v % 7) + 7) % 7;

                if (!table[k]) table[k] = [];

                table[k].push(v);

                rec([k], `Insert ${v} into bucket ${k}`);
            });

            const t = Number(targetInput.value);
            const k = ((t % 7) + 7) % 7;

            if (name === "Hash Table Search") {
                rec(
                    [k],
                    table[k]?.includes(t)
                        ? `Found ${t} in bucket ${k}`
                        : `${t} not found`,
                    "compare"
                );

            } else if (name === "Hash Table Insert") {
                if (!table[k]) table[k] = [];

                table[k].push(t);

                rec([k], `Insert ${t} into bucket ${k}`);

            } else if (name === "Hash Table Delete") {
                const i = (table[k] || []).indexOf(t);

                if (i >= 0) {
                    table[k].splice(i, 1);
                }

                rec(
                    [k],
                    i >= 0 ? `Delete ${t}` : `${t} not found`,
                    "delete"
                );
            }
        }

        rec([], `${name} completed`, "done");
    }

    /* ---------- Build Algorithm Trace ---------- */

    function buildTrace() {
        stop();

        trace = [];
        step = 0;

        activeCategory = category.value;

        const vals = readValues();
        const name = algorithm.value;

        if (activeCategory === "sorting") {
            sortingTrace([...vals], name);

        } else if (activeCategory === "searching") {
            searchingTrace(vals, name);

        } else if (activeCategory === "tree") {
            treeTrace(vals, name);

        } else if (activeCategory === "graph") {
            graphTrace(name);

        } else {
            structureTrace(vals, activeCategory, name);
        }

        if (!trace.length) {
            frame({ values: vals }, [], "done", "No steps generated");
        }

        if (heading) {
            heading.textContent = `${name} – 3D Visualization`;
        }

        if (arrayLabel) {
            arrayLabel.textContent =
                activeCategory === "graph"
                    ? "Graph: 7 nodes"
                    : `Input: [${vals.join(", ")}]`;
        }

        renderStep(0);
    }

    /* ---------- 3D Array Renderer ---------- */

    function renderArray(state, active, kind) {
        const vals = state.values || [];

        const max = Math.max(
            1,
            ...vals.map(Math.abs)
        );

        const gap = Math.min(
            1.55,
            11 / Math.max(1, vals.length)
        );

        vals.forEach((v, i) => {
            const h = 0.55 + Math.abs(v) / max * 4.4;
            const x = (i - (vals.length - 1) / 2) * gap;

            const mat =
                kind === "done"
                    ? mats.sorted
                    : active.includes(i)
                        ? mats.active
                        : mats.normal;

            const mesh = new THREE.Mesh(
                new THREE.BoxGeometry(gap * 0.72, h, 0.9),
                mat
            );

            mesh.position.set(x, h / 2, 0);
            mesh.castShadow = true;

            world.add(mesh);

            label(v, x, h + 0.4, 0, 0.64);
            label(i, x, 0.12, 0.58, 0.4);
        });
    }

    /* ---------- 3D Tree Renderer ---------- */

    function renderTree(state, active) {
        const nodes = state.nodes || [];
        const byPath = {};

        nodes.forEach(n => {
            byPath[n.path] = n;
        });

        nodes.forEach(n => {
            if (!n.path) return;

            const parent = byPath[n.path.slice(0, -1)];

            if (parent) {
                line(
                    new THREE.Vector3(parent.x, parent.y, 0),
                    new THREE.Vector3(n.x, n.y, 0),
                    active.includes(n.v)
                );
            }
        });

        nodes.forEach(n => {
            sphere(
                n.v,
                n.x,
                n.y,
                0,
                active.includes(n.v)
            );
        });
    }

    /* ---------- 3D Graph Renderer ---------- */

    function renderGraph(state, active, kind) {
        const nodes = state.nodes || [];
        const lookup = {};

        nodes.forEach(n => {
            lookup[n.id] = n;
        });

        const chosen = state.chosen || [];

        (state.edges || []).forEach(e => {
            const a = lookup[e[0]];
            const b = lookup[e[1]];

            if (!a || !b) return;

            const selected = chosen.some(c =>
                (c[0] === e[0] && c[1] === e[1]) ||
                (c[0] === e[1] && c[1] === e[0])
            );

            line(
                new THREE.Vector3(a.x, a.y, a.z),
                new THREE.Vector3(b.x, b.y, b.z),
                selected
            );
        });

        nodes.forEach(n => {
            sphere(
                n.id,
                n.x,
                n.y,
                n.z,
                active.includes(n.id),
                (state.visited || []).includes(n.id)
            );
        });
    }

    /* ---------- 3D Data Structure Renderer ---------- */

    function renderStructure(state, active) {
        const vals = state.values || [];
        const table = state.table || {};

        if (activeCategory === "hashtable") {
            Object.keys(table).forEach(key => {
                const x = (Number(key) - 3) * 2;

                block(
                    `B${key}`,
                    x,
                    1,
                    0,
                    active.includes(Number(key))
                );

                (table[key] || []).forEach((v, j) => {
                    block(
                        v,
                        x,
                        2 + j * 0.9,
                        0,
                        false,
                        true,
                        0.72
                    );
                });
            });

            return;
        }

        const gap = 1.45;

        vals.forEach((v, i) => {
            const x = (i - (vals.length - 1) / 2) * gap;
            let y = 0.55;

            if (activeCategory === "stack") {
                y = i * 0.86 + 0.5;
            }

            if (
                activeCategory === "linkedlist" &&
                i < vals.length - 1
            ) {
                line(
                    new THREE.Vector3(x + 0.5, y, 0),
                    new THREE.Vector3(x + gap - 0.5, y, 0)
                );
            }

            if (activeCategory === "queue" && i === 0) {
                label("FRONT", x, 1.3, 0, 0.55);
            }

            if (
                activeCategory === "queue" &&
                i === vals.length - 1
            ) {
                label("REAR", x, 1.3, 0, 0.55);
            }

            block(
                v,
                x,
                y,
                0,
                active.includes(i)
            );
        });

        if (activeCategory === "stack" && vals.length) {
            label("TOP", 0, vals.length * 0.86 + 1, 0);
        }
    }

    /* ---------- Render Current Step ---------- */

    function renderStep(index) {
        if (!trace.length) return;

        step = Math.max(
            0,
            Math.min(index, trace.length - 1)
        );

        const f = trace[step];

        clearWorld();

        if (activeCategory === "tree") {
            renderTree(f.state, f.active);

        } else if (activeCategory === "graph") {
            renderGraph(f.state, f.active, f.kind);

        } else if (
            ["linkedlist", "stack", "queue", "hashtable"]
                .includes(activeCategory)
        ) {
            renderStructure(f.state, f.active);

        } else {
            renderArray(f.state, f.active, f.kind);
        }

        const arrayState = $("arrayState");

        if (arrayState) {
            arrayState.innerHTML = "";

            const vals =
                f.state.values ||
                f.state.visited ||
                f.state.order ||
                [];

            vals.forEach((v, i) => {
                const el = document.createElement("span");

                el.className = "array-cell";

                if (
                    f.active.includes(i) ||
                    f.active.includes(v)
                ) {
                    el.classList.add("active");
                }

                el.textContent = v;

                arrayState.appendChild(el);
            });
        }

        if ($("passStatus")) {
            $("passStatus").textContent =
                `● Step: ${step + 1} / ${trace.length}`;
        }

        if ($("compareStatus")) {
            $("compareStatus").textContent =
                `➜ ${f.kind.toUpperCase()}`;
        }

        if ($("swapStatus")) {
            $("swapStatus").textContent =
                `● Active: ${
                    f.active.length
                        ? f.active.join(", ")
                        : "None"
                }`;
        }

        if ($("currentPass")) {
            $("currentPass").textContent =
                `◉ ${category.options[category.selectedIndex].text}`;
        }

        if ($("stepExplanation")) {
            $("stepExplanation").textContent =
                `Step ${step + 1}: ${f.message}`;
        }

        if ($("stepSlider")) {
            $("stepSlider").max = trace.length - 1;
            $("stepSlider").value = step;
        }
    }

    /* ---------- Playback Controls ---------- */

    function stop() {
        playing = false;

        if (timer) {
            clearTimeout(timer);
        }

        timer = null;

        if ($("playPause")) {
            $("playPause").textContent = "▶";
        }
    }

    function tick() {
        if (!playing) return;

        if (step >= trace.length - 1) {
            stop();
            return;
        }

        renderStep(step + 1);

        timer = setTimeout(
            tick,
            850 / speed
        );
    }

    function play() {
        if (playing) {
            stop();
            return;
        }

        if (step >= trace.length - 1) {
            renderStep(0);
        }

        playing = true;

        if ($("playPause")) {
            $("playPause").textContent = "Ⅱ";
        }

        tick();
    }

    /* ---------- Event Listeners ---------- */

    category.addEventListener(
        "change",
        populateAlgorithms
    );

    algorithm.addEventListener(
        "change",
        buildTrace
    );

    buildButton.addEventListener(
        "click",
        buildTrace
    );

    if ($("playPause")) {
        $("playPause").onclick = play;
    }

    if ($("nextStep")) {
        $("nextStep").onclick = () => {
            stop();
            renderStep(step + 1);
        };
    }

    if ($("previousStep")) {
        $("previousStep").onclick = () => {
            stop();
            renderStep(step - 1);
        };
    }

    if ($("firstStep")) {
        $("firstStep").onclick = () => {
            stop();
            renderStep(0);
        };
    }

    if ($("lastStep")) {
        $("lastStep").onclick = () => {
            stop();
            renderStep(trace.length - 1);
        };
    }

    if ($("stepSlider")) {
        $("stepSlider").oninput = e => {
            stop();
            renderStep(Number(e.target.value));
        };
    }

    if ($("speedSelect")) {
        $("speedSelect").onchange = e => {
            speed = Number(e.target.value) || 1;
        };
    }

    /* ---------- Responsive Canvas ---------- */

    function resize() {
        const w = host.clientWidth;
        const h = host.clientHeight;

        if (!w || !h) return;

        camera.aspect = w / h;
        camera.updateProjectionMatrix();

        renderer.setSize(w, h);
    }

    window.addEventListener("resize", resize);

    if (window.ResizeObserver) {
        new ResizeObserver(resize).observe(host);
    }

    /* ---------- Animation Loop ---------- */

    function animate() {
        requestAnimationFrame(animate);

        controls.update();
        renderer.render(scene, camera);
    }

    /* ---------- Start Engine ---------- */

    populateAlgorithms();
    resize();
    animate();

    window.AlgoXVisualizer = {
        initialize: buildTrace,
        stop,
        getTrace: () => trace,
        renderStep,
        getCurrentStep: () => step
    };

})();