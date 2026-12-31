
/* =========================================================
   ALGOVERSE - SORTING & SEARCHING ALGORITHMS
   Compatible with app.js and engine.js
========================================================= */

function createStep(values, message, active = [], sorted = []) {
    return {
        values: [...values],
        active: [...active],
        sorted: [...sorted],
        message,
        operation: "compare"
    };
}

function validateArray(input) {
    const values = Array.isArray(input)
        ? [...input]
        : String(input).split(/[,\s]+/).filter(Boolean).map(Number);

    if (!values.length) {
        throw new Error("Enter array values first.");
    }

    if (values.length > 30) {
        throw new Error("Maximum 30 values allowed.");
    }

    if (values.some(value => !Number.isFinite(value))) {
        throw new Error("Array must contain only valid numbers.");
    }

    return values;
}

/* =========================================================
   ALGORITHM INFORMATION
========================================================= */

export const algorithmInfo = {
    bubble: {
        name: "Bubble Sort",
        complexity: "O(n²)",
        space: "O(1)",
        description: "Repeatedly compares adjacent elements and swaps them when they are in the wrong order.",
        code: `for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < n - i - 1; j++) {
        if (arr[j] > arr[j + 1]) {
            [arr[j], arr[j + 1]] =
                [arr[j + 1], arr[j]];
        }
    }
}`
    },

    selection: {
        name: "Selection Sort",
        complexity: "O(n²)",
        space: "O(1)",
        description: "Finds the minimum element and places it at the beginning of the unsorted section.",
        code: `for (let i = 0; i < n - 1; i++) {
    let min = i;

    for (let j = i + 1; j < n; j++) {
        if (arr[j] < arr[min]) min = j;
    }

    [arr[i], arr[min]] = [arr[min], arr[i]];
}`
    },

    insertion: {
        name: "Insertion Sort",
        complexity: "O(n²)",
        space: "O(1)",
        description: "Builds a sorted section by inserting each element into its correct position.",
        code: `for (let i = 1; i < n; i++) {
    let key = arr[i];
    let j = i - 1;

    while (j >= 0 && arr[j] > key) {
        arr[j + 1] = arr[j];
        j--;
    }

    arr[j + 1] = key;
}`
    },

    merge: {
        name: "Merge Sort",
        complexity: "O(n log n)",
        space: "O(n)",
        description: "Divides the array into smaller parts and merges them in sorted order.",
        code: `function mergeSort(arr) {
    if (arr.length <= 1) return arr;

    const mid = Math.floor(arr.length / 2);
    const left = mergeSort(arr.slice(0, mid));
    const right = mergeSort(arr.slice(mid));

    return merge(left, right);
}`
    },

    quick: {
        name: "Quick Sort",
        complexity: "O(n log n) average",
        space: "O(log n) average",
        description: "Selects a pivot and partitions elements around it.",
        code: `function quickSort(arr, low, high) {
    if (low < high) {
        const pivot = partition(arr, low, high);
        quickSort(arr, low, pivot - 1);
        quickSort(arr, pivot + 1, high);
    }
}`
    },

    heap: {
        name: "Heap Sort",
        complexity: "O(n log n)",
        space: "O(1)",
        description: "Builds a max heap and repeatedly moves the maximum element to the end.",
        code: `function heapSort(arr) {
    buildMaxHeap(arr);

    for (let i = arr.length - 1; i > 0; i--) {
        [arr[0], arr[i]] = [arr[i], arr[0]];
        heapify(arr, i, 0);
    }
}`
    }
};

/* =========================================================
   BUBBLE SORT
========================================================= */

function bubbleSort(values) {
    const arr = [...values];
    const steps = [];
    const sorted = [];

    steps.push(createStep(arr, "Starting Bubble Sort."));

    for (let i = 0; i < arr.length - 1; i++) {
        for (let j = 0; j < arr.length - i - 1; j++) {
            steps.push(createStep(
                arr,
                `Compare ${arr[j]} and ${arr[j + 1]}.`,
                [j, j + 1],
                [...sorted]
            ));

            if (arr[j] > arr[j + 1]) {
                [arr[j], arr[j + 1]] = [arr[j + 1], arr[j]];

                steps.push(createStep(
                    arr,
                    `Swap ${arr[j + 1]} and ${arr[j]}.`,
                    [j, j + 1],
                    [...sorted]
                ));
            }
        }

        sorted.unshift(arr.length - i - 1);
    }

    if (arr.length) sorted.unshift(0);

    steps.push(createStep(arr, "Bubble Sort completed.", [], sorted));
    return steps;
}

/* =========================================================
   SELECTION SORT
========================================================= */

function selectionSort(values) {
    const arr = [...values];
    const steps = [];
    const sorted = [];

    steps.push(createStep(arr, "Starting Selection Sort."));

    for (let i = 0; i < arr.length - 1; i++) {
        let min = i;

        for (let j = i + 1; j < arr.length; j++) {
            steps.push(createStep(
                arr,
                `Compare ${arr[j]} with current minimum ${arr[min]}.`,
                [min, j],
                [...sorted]
            ));

            if (arr[j] < arr[min]) min = j;
        }

        if (min !== i) {
            [arr[i], arr[min]] = [arr[min], arr[i]];

            steps.push(createStep(
                arr,
                `Place minimum ${arr[i]} at index ${i}.`,
                [i, min],
                [...sorted]
            ));
        }

        sorted.push(i);
    }

    if (arr.length) sorted.push(arr.length - 1);

    steps.push(createStep(arr, "Selection Sort completed.", [], sorted));
    return steps;
}

/* =========================================================
   INSERTION SORT
========================================================= */

function insertionSort(values) {
    const arr = [...values];
    const steps = [];

    steps.push(createStep(arr, "Starting Insertion Sort."));

    for (let i = 1; i < arr.length; i++) {
        const key = arr[i];
        let j = i - 1;

        steps.push(createStep(
            arr,
            `Select ${key} to insert into the sorted section.`,
            [i]
        ));

        while (j >= 0 && arr[j] > key) {
            steps.push(createStep(
                arr,
                `Move ${arr[j]} one position to the right.`,
                [j, j + 1]
            ));

            arr[j + 1] = arr[j];
            j--;
        }

        arr[j + 1] = key;

        steps.push(createStep(
            arr,
            `Insert ${key} at index ${j + 1}.`,
            [j + 1]
        ));
    }

    steps.push(createStep(
        arr,
        "Insertion Sort completed.",
        [],
        arr.map((_, index) => index)
    ));

    return steps;
}

/* =========================================================
   MERGE SORT
========================================================= */

function mergeSortSteps(values) {
    const arr = [...values];
    const steps = [];

    steps.push(createStep(arr, "Starting Merge Sort."));

    function mergeSort(left, right) {
        if (left >= right) return;

        const mid = Math.floor((left + right) / 2);

        steps.push(createStep(
            arr,
            `Divide array from index ${left} to ${right}.`,
            [left, mid, right]
        ));

        mergeSort(left, mid);
        mergeSort(mid + 1, right);

        const leftPart = arr.slice(left, mid + 1);
        const rightPart = arr.slice(mid + 1, right + 1);

        let i = 0;
        let j = 0;
        let k = left;

        while (i < leftPart.length && j < rightPart.length) {
            steps.push(createStep(
                arr,
                `Compare ${leftPart[i]} and ${rightPart[j]}.`,
                [k]
            ));

            if (leftPart[i] <= rightPart[j]) {
                arr[k++] = leftPart[i++];
            } else {
                arr[k++] = rightPart[j++];
            }

            steps.push(createStep(
                arr,
                "Merge the smaller value into its position.",
                [k - 1]
            ));
        }

        while (i < leftPart.length) {
            arr[k++] = leftPart[i++];
        }

        while (j < rightPart.length) {
            arr[k++] = rightPart[j++];
        }

        steps.push(createStep(
            arr,
            `Merged section ${left} to ${right}.`,
            Array.from(
                { length: right - left + 1 },
                (_, index) => left + index
            )
        ));
    }

    mergeSort(0, arr.length - 1);

    steps.push(createStep(
        arr,
        "Merge Sort completed.",
        [],
        arr.map((_, index) => index)
    ));

    return steps;
}

/* =========================================================
   QUICK SORT
========================================================= */

function quickSortSteps(values) {
    const arr = [...values];
    const steps = [];

    steps.push(createStep(arr, "Starting Quick Sort."));

    function partition(low, high) {
        const pivot = arr[high];
        let i = low - 1;

        steps.push(createStep(
            arr,
            `Choose ${pivot} as pivot.`,
            [high]
        ));

        for (let j = low; j < high; j++) {
            steps.push(createStep(
                arr,
                `Compare ${arr[j]} with pivot ${pivot}.`,
                [j, high]
            ));

            if (arr[j] <= pivot) {
                i++;

                if (i !== j) {
                    [arr[i], arr[j]] = [arr[j], arr[i]];

                    steps.push(createStep(
                        arr,
                        "Move smaller element to the left of pivot.",
                        [i, j]
                    ));
                }
            }
        }

        [arr[i + 1], arr[high]] = [arr[high], arr[i + 1]];

        steps.push(createStep(
            arr,
            `Pivot ${pivot} placed at its correct position.`,
            [i + 1]
        ));

        return i + 1;
    }

    function sort(low, high) {
        if (low < high) {
            const pivot = partition(low, high);
            sort(low, pivot - 1);
            sort(pivot + 1, high);
        }
    }

    sort(0, arr.length - 1);

    steps.push(createStep(
        arr,
        "Quick Sort completed.",
        [],
        arr.map((_, index) => index)
    ));

    return steps;
}

/* =========================================================
   HEAP SORT
========================================================= */

function heapSortSteps(values) {
    const arr = [...values];
    const steps = [];
    const n = arr.length;

    steps.push(createStep(arr, "Starting Heap Sort."));

    function heapify(size, root) {
        let largest = root;
        const left = 2 * root + 1;
        const right = 2 * root + 2;

        if (left < size) {
            steps.push(createStep(
                arr,
                `Compare ${arr[left]} with ${arr[largest]}.`,
                [left, largest]
            ));

            if (arr[left] > arr[largest]) largest = left;
        }

        if (right < size) {
            steps.push(createStep(
                arr,
                `Compare ${arr[right]} with ${arr[largest]}.`,
                [right, largest]
            ));

            if (arr[right] > arr[largest]) largest = right;
        }

        if (largest !== root) {
            [arr[root], arr[largest]] = [arr[largest], arr[root]];

            steps.push(createStep(
                arr,
                "Swap to maintain max heap.",
                [root, largest]
            ));

            heapify(size, largest);
        }
    }

    for (let i = Math.floor(n / 2) - 1; i >= 0; i--) {
        heapify(n, i);
    }

    steps.push(createStep(arr, "Max Heap created."));

    const sorted = [];

    for (let i = n - 1; i > 0; i--) {
        [arr[0], arr[i]] = [arr[i], arr[0]];
        sorted.push(i);

        steps.push(createStep(
            arr,
            `Move maximum ${arr[i]} to final position.`,
            [0, i],
            [...sorted]
        ));

        heapify(i, 0);
    }

    if (n) sorted.push(0);

    steps.push(createStep(
        arr,
        "Heap Sort completed.",
        [],
        sorted
    ));

    return steps;
}

/* =========================================================
   PUBLIC SORTING FUNCTION
========================================================= */

export function generateSortingSteps(input, algorithm = "bubble") {
    const values = validateArray(input);

    switch (algorithm) {
        case "bubble":
            return bubbleSort(values);

        case "selection":
            return selectionSort(values);

        case "insertion":
            return insertionSort(values);

        case "merge":
            return mergeSortSteps(values);

        case "quick":
            return quickSortSteps(values);

        case "heap":
            return heapSortSteps(values);

        default:
            throw new Error(`Unknown sorting algorithm: ${algorithm}`);
    }
}

/* =========================================================
   SEARCHING ALGORITHMS
========================================================= */

export function generateSearchSteps(input, target, algorithm = "linear") {
    const values = validateArray(input);
    const number = Number(target);

    if (!Number.isFinite(number)) {
        throw new Error("Enter a valid search value.");
    }

    const steps = [];

    if (algorithm === "linear") {
        steps.push(createStep(values, `Start Linear Search for ${number}.`));

        for (let i = 0; i < values.length; i++) {
            steps.push(createStep(
                values,
                `Check index ${i}: ${values[i]}.`,
                [i]
            ));

            if (values[i] === number) {
                steps.push(createStep(
                    values,
                    `Found ${number} at index ${i}.`,
                    [i]
                ));

                return steps;
            }
        }

        steps.push(createStep(
            values,
            `${number} was not found in the array.`
        ));

        return steps;
    }

    if (algorithm === "binary") {
        for (let i = 1; i < values.length; i++) {
            if (values[i] < values[i - 1]) {
                throw new Error(
                    "Binary Search requires an already sorted array. Please sort your input first."
                );
            }
        }

        let left = 0;
        let right = values.length - 1;

        steps.push(createStep(
            values,
            `Start Binary Search for ${number}.`
        ));

        while (left <= right) {
            const mid = Math.floor((left + right) / 2);

            steps.push(createStep(
                values,
                `Check middle index ${mid}: ${values[mid]}.`,
                [left, mid, right]
            ));

            if (values[mid] === number) {
                steps.push(createStep(
                    values,
                    `Found ${number} at index ${mid}.`,
                    [mid]
                ));

                return steps;
            }

            if (values[mid] < number) {
                left = mid + 1;
            } else {
                right = mid - 1;
            }
        }

        steps.push(createStep(
            values,
            `${number} was not found in the array.`
        ));

        return steps;
    }

    throw new Error(`Unknown searching algorithm: ${algorithm}`);
}
