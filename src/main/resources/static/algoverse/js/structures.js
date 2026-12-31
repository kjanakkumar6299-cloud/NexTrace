
/* ALGOVERSE - DATA STRUCTURE OPERATIONS */

const makeStep = (values, message, active = [], operation = "") => ({
    values: [...values],
    active: [...active],
    sorted: [],
    message,
    operation
});

export function generateStructureSteps(type, current, operation, value, heapType = "min") {
    const data = [...current];
    const steps = [];
    const v = Number(value);

    steps.push(makeStep(data, "Starting data structure state.", [], "start"));

    if (type === "stack") {
        if (operation === "push") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.unshift(v);
            steps.push(makeStep(data, `Push ${v} onto the top of the stack.`, [0], "push"));
        } else if (operation === "pop") {
            if (!data.length) throw new Error("Stack is empty.");
            const removed = data.shift();
            steps.push(makeStep(data, `Pop ${removed} from the top of the stack.`, [], "pop"));
        } else if (operation === "peek") {
            if (!data.length) throw new Error("Stack is empty.");
            steps.push(makeStep(data, `Top element is ${data[0]}.`, [0], "peek"));
        } else if (operation === "clear") {
            data.length = 0;
            steps.push(makeStep(data, "Stack cleared.", [], "clear"));
        }
    }

    else if (type === "queue") {
        if (operation === "enqueue") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.push(v);
            steps.push(makeStep(data, `Enqueue ${v} at the rear.`, [data.length - 1], "enqueue"));
        } else if (operation === "dequeue") {
            if (!data.length) throw new Error("Queue is empty.");
            const removed = data.shift();
            steps.push(makeStep(data, `Dequeue ${removed} from the front.`, [], "dequeue"));
        } else if (operation === "front") {
            if (!data.length) throw new Error("Queue is empty.");
            steps.push(makeStep(data, `Front element is ${data[0]}.`, [0], "front"));
        } else if (operation === "clear") {
            data.length = 0;
            steps.push(makeStep(data, "Queue cleared.", [], "clear"));
        }
    }

    else if (type === "array") {
        if (operation === "insert") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.push(v);
            steps.push(makeStep(data, `Insert ${v} at the end of the array.`, [data.length - 1], "insert"));
        } else if (operation === "delete") {
            if (!data.length) throw new Error("Array is empty.");
            const index = Number.isInteger(v) ? v : data.length - 1;
            if (index < 0 || index >= data.length) throw new Error("Enter a valid array index.");
            const removed = data.splice(index, 1)[0];
            steps.push(makeStep(data, `Delete ${removed} from index ${index}.`, [], "delete"));
        } else if (operation === "search") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            const index = data.indexOf(v);
            steps.push(makeStep(data, index >= 0 ? `Found ${v} at index ${index}.` : `${v} not found.`, index >= 0 ? [index] : [], index >= 0 ? "found" : "not-found"));
        } else if (operation === "update") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            if (!data.length) throw new Error("Array is empty.");
            data[data.length - 1] = v;
            steps.push(makeStep(data, `Updated the last element to ${v}.`, [data.length - 1], "update"));
        }
    }

    else if (type === "linked-list") {
        if (operation === "insert") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.push(v);
            steps.push(makeStep(data, `Insert node ${v} at the end of the linked list.`, [data.length - 1], "insert"));
        } else if (operation === "delete") {
            if (!data.length) throw new Error("Linked list is empty.");
            const index = Number.isInteger(v) ? v : 0;
            if (index < 0 || index >= data.length) throw new Error("Enter a valid node index.");
            const removed = data.splice(index, 1)[0];
            steps.push(makeStep(data, `Delete node ${removed} at index ${index}.`, [], "delete"));
        } else if (operation === "search") {
            const index = data.indexOf(v);
            steps.push(makeStep(data, index >= 0 ? `Found node ${v} at index ${index}.` : `Node ${v} not found.`, index >= 0 ? [index] : [], index >= 0 ? "found" : "not-found"));
        }
    }

    else if (type === "heap") {
        const before = [...data];
        const compare = (a, b) => heapType === "min" ? a < b : a > b;

        if (operation === "insert") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.push(v);
            let i = data.length - 1;
            steps.push(makeStep(data, `Insert ${v} at the next available heap position.`, [i], "insert"));
            while (i > 0) {
                const p = Math.floor((i - 1) / 2);
                steps.push(makeStep(data, `Compare ${data[i]} with parent ${data[p]}.`, [i, p], "compare"));
                if (!compare(data[i], data[p])) break;
                [data[i], data[p]] = [data[p], data[i]];
                steps.push(makeStep(data, "Swap child with parent.", [i, p], "swap"));
                i = p;
            }
        } else if (operation === "delete") {
            if (!data.length) throw new Error("Heap is empty.");
            const removed = data[0];
            const last = data.pop();
            if (data.length) data[0] = last;
            steps.push(makeStep(data, `Remove root ${removed}.`, [0], "delete"));

            let i = 0;
            while (true) {
                const l = 2 * i + 1, r = 2 * i + 2;
                let best = i;
                if (l < data.length && compare(data[l], data[best])) best = l;
                if (r < data.length && compare(data[r], data[best])) best = r;
                if (best === i) break;
                [data[i], data[best]] = [data[best], data[i]];
                steps.push(makeStep(data, "Heapify: swap with the correct child.", [i, best], "swap"));
                i = best;
            }
        } else if (operation === "peek") {
            if (!data.length) throw new Error("Heap is empty.");
            steps.push(makeStep(data, `Root element is ${data[0]}.`, [0], "peek"));
        } else if (operation === "clear") {
            data.length = 0;
            steps.push(makeStep(data, "Heap cleared.", [], "clear"));
        }
    }

    else if (type === "tree") {
        if (operation === "insert") {
            if (!Number.isFinite(v)) throw new Error("Enter a valid number.");
            data.push(v);
            steps.push(makeStep(data, `Insert ${v} into the binary search tree.`, [data.length - 1], "insert"));
        } else if (operation === "search") {
            let i = 0;
            while (i < data.length) {
                steps.push(makeStep(data, `Visit node ${data[i]}.`, [i], "visit"));
                if (data[i] === v) break;
                i = v < data[i] ? 2 * i + 1 : 2 * i + 2;
            }
            steps.push(makeStep(data, i < data.length ? `Found ${v}.` : `${v} not found.`, i < data.length ? [i] : [], i < data.length ? "found" : "not-found"));
        } else if (operation === "clear") {
            data.length = 0;
            steps.push(makeStep(data, "Tree cleared.", [], "clear"));
        }
    }

    else if (type === "graph") {
        if (operation === "bfs" || operation === "dfs") {
            const order = [];
            const visited = new Set();
            const adjacency = data.map((_, i) => {
                const list = [];
                if (i > 0) list.push(i - 1);
                if (i < data.length - 1) list.push(i + 1);
                if (i + 2 < data.length) list.push(i + 2);
                return list;
            });

            const visit = (start) => {
                if (operation === "bfs") {
                    const queue = [start];
                    while (queue.length) {
                        const node = queue.shift();
                        if (visited.has(node)) continue;
                        visited.add(node);
                        order.push(node);
                        steps.push(makeStep(data, `Visit graph node ${data[node]}.`, [node], "visit"));
                        adjacency[node].forEach(n => { if (!visited.has(n)) queue.push(n); });
                    }
                } else {
                    const stack = [start];
                    while (stack.length) {
                        const node = stack.pop();
                        if (visited.has(node)) continue;
                        visited.add(node);
                        order.push(node);
                        steps.push(makeStep(data, `Visit graph node ${data[node]}.`, [node], "visit"));
                        [...adjacency[node]].reverse().forEach(n => { if (!visited.has(n)) stack.push(n); });
                    }
                }
            };

            if (data.length) visit(0);
            steps.push(makeStep(data, `${operation.toUpperCase()} order: ${order.map(i => data[i]).join(" → ")}`, order, "complete"));
        } else if (operation === "clear") {
            data.length = 0;
            steps.push(makeStep(data, "Graph cleared.", [], "clear"));
        }
    }

    return { steps, result: data };
}

export const topicOperations = {
    array: ["insert", "delete", "search", "update"],
    "linked-list": ["insert", "delete", "search"],
    stack: ["push", "pop", "peek", "clear"],
    queue: ["enqueue", "dequeue", "front", "clear"],
    heap: ["insert", "delete", "peek", "clear"],
    tree: ["insert", "search", "clear"],
    graph: ["bfs", "dfs", "clear"]
};

export const operationLabels = {
    insert: "Insert", delete: "Delete", search: "Search",
    update: "Update", push: "Push", pop: "Pop",
    peek: "Peek", clear: "Clear", enqueue: "Enqueue",
    dequeue: "Dequeue", front: "Front",
    bfs: "Breadth First Search", dfs: "Depth First Search"
};



/* =========================================================
   CUSTOM INPUT PARSER - GRAPH SUPPORT
========================================================= */

export function parseGraphInput(input) {
    const lines = String(input || "")
        .replace(/;\s*(Nodes|Edges)\s*:/gi, "\n$1:")
        .replace(/\s+(Edges)\s*:/i, "\n$1:")
        .split("\n")
        .map(line => line.trim())
        .filter(Boolean);

    let nodes = [];
    let edges = [];

    for (const line of lines) {
        const separator = line.indexOf(":");

        if (separator === -1) {
            throw new Error("Use: Nodes: A,B,C and Edges: A-B,B-C");
        }

        const key = line.slice(0, separator).trim().toLowerCase();
        const value = line.slice(separator + 1).trim();

        if (key === "nodes") {
            nodes = value.split(",").map(x => x.trim()).filter(Boolean);
        } else if (key === "edges") {
            edges = value
                ? value.split(",").map(edge => {
                    const pair = edge.split("-").map(x => x.trim());

                    if (pair.length !== 2 || !pair[0] || !pair[1]) {
                        throw new Error("Invalid graph edge: " + edge);
                    }

                    return pair;
                })
                : [];
        }
    }

    if (!nodes.length) {
        throw new Error("Enter at least one graph node.");
    }

    if (nodes.length > 30) {
        throw new Error("Maximum 30 graph nodes allowed.");
    }

    if (new Set(nodes).size !== nodes.length) {
        throw new Error("Duplicate graph nodes are not allowed.");
    }

    const adjacency = new Map(nodes.map(node => [node, []]));

    edges.forEach(([a, b]) => {
        if (!adjacency.has(a) || !adjacency.has(b)) {
            throw new Error(`Unknown graph node in edge ${a}-${b}.`);
        }

        adjacency.get(a).push(b);
        adjacency.get(b).push(a);
    });

    return { nodes, edges, adjacency };
}

export function parseCustomInput(type, input) {
    if (type === "graph") {
        return parseGraphInput(input);
    }

    const values = String(input || "")
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);

    if (!values.length || values.some(value => !Number.isFinite(value))) {
        throw new Error("Enter valid numeric values.");
    }

    if (values.length > 30) {
        throw new Error("Maximum 30 values allowed.");
    }

    return values;
}
