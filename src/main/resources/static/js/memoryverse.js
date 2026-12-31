/* =========================================================
   MEMORYVERSE MEMORY LAB
   Code execution + educational memory trace + visualizations
   Backend:
     POST /api/execute
     POST /api/memory/trace
     GET  /api/memory/health
     GET  /api/execute/languages
   ========================================================= */

(() => {
 "use strict";

 const $ = (id) => document.getElementById(id);

 const API = {
  execute: "/api/execute",
  languages: "/api/execute/languages",
  trace: "/api/memory/trace",
  health: "/api/memory/health"
 };

 const editor = $("codeEditor");
 const languageSelect = $("language");

 if (!editor || !languageSelect) {
  console.error(
      "MemoryVerse: codeEditor or language selector is missing."
  );
  return;
 }

 const starterCode = {
  java: `public class Main {
    public static void main(String[] args) {
        int marks = 85;
        int i = 10;
        int total = marks + i;
        String name = "Janak";

        System.out.println("Marks: " + marks);
        System.out.println("Total: " + total);
        System.out.println("Name: " + name);
    }
}`,
  python: `marks = 85
i = 10
total = marks + i
name = "Janak"

print("Marks:", marks)
print("Total:", total)
print("Name:", name)`,
  c: `#include <stdio.h>

int main(void) {
    int marks = 85;
    int i = 10;
    int total = marks + i;
    char name[] = "Janak";

    printf("Marks: %d\\n", marks);
    printf("Total: %d\\n", total);
    printf("Name: %s\\n", name);
    return 0;
}`,
  cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    int marks = 85;
    int i = 10;
    int total = marks + i;
    string name = "Janak";

    cout << "Marks: " << marks << endl;
    cout << "Total: " << total << endl;
    cout << "Name: " << name << endl;
    return 0;
}`,
  javascript: `const marks = 85;
const i = 10;
const total = marks + i;
const name = "Janak";

console.log("Marks:", marks);
console.log("Total:", total);
console.log("Name:", name);`,
  typescript: `const marks: number = 85;
const i: number = 10;
const total: number = marks + i;
const name: string = "Janak";

console.log("Marks:", marks);
console.log("Total:", total);
console.log("Name:", name);`,
  go: `package main

import "fmt"

func main() {
    marks := 85
    i := 10
    total := marks + i
    name := "Janak"

    fmt.Println("Marks:", marks)
    fmt.Println("Total:", total)
    fmt.Println("Name:", name)
}`,
  rust: `fn main() {
    let marks = 85;
    let i = 10;
    let total = marks + i;
    let name = "Janak";

    println!("Marks: {}", marks);
    println!("Total: {}", total);
    println!("Name: {}", name);
}`,
  php: `<?php
$marks = 85;
$i = 10;
$total = $marks + $i;
$name = "Janak";

echo "Marks: $marks\\n";
echo "Total: $total\\n";
echo "Name: $name\\n";
?>`,
  ruby: `marks = 85
i = 10
total = marks + i
name = "Janak"

puts "Marks: #{marks}"
puts "Total: #{total}"
puts "Name: #{name}"`,
  bash: `marks=85
i=10
total=$((marks + i))
name="Janak"

echo "Marks: $marks"
echo "Total: $total"
echo "Name: $name"`
 };

 let traceSteps = [];
 let stepIndex = 0;
 let busy = false;
 let estimatedTrace = true;
 let selectedObject = "Student";

 // ---------------------------------------------------------
 // HELPERS
 // ---------------------------------------------------------

 function setText(id, value) {
  const element = $(id);
  if (element) element.textContent = String(value ?? "");
 }

 function setStatus(message, type = "") {
  const element = $("executionStatus");
  if (!element) return;

  element.textContent = message;
  element.dataset.status = type;
  element.classList.remove("success", "error", "loading");

  if (type) element.classList.add(type);
 }

 function language() {
  const value = languageSelect.value.toLowerCase();

  const aliases = {
   "c++": "cpp",
   js: "javascript",
   ts: "typescript",
   py: "python",
   sh: "bash"
  };

  return aliases[value] || value;
 }

 function formatBytes(bytes) {
  const n = Number(bytes);

  if (!Number.isFinite(n) || n < 0) return "—";
  if (n < 1024) return `${Math.round(n)} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(2)} KB`;

  return `${(n / (1024 * 1024)).toFixed(3)} MB`;
 }



 let memoryDisplayUnit = "MB";

 function formatMemoryUnit(bytes) {
  const value = Number(bytes);

  if (!Number.isFinite(value) || value < 0) {
   return "N/A";
  }

  if (memoryDisplayUnit === "Bytes") {
   return `${Math.round(value).toLocaleString("en-IN")} B`;
  }

  if (memoryDisplayUnit === "KB") {
   return `${(value / 1024).toFixed(2)} KB`;
  }

  return `${(value / (1024 * 1024)).toFixed(4)} MB`;
 }


 function updateMemoryOverview(usedBytes, committedBytes, maxBytes) {
  const used = Number(usedBytes);
  const committed = Number(committedBytes);
  const max = Number(maxBytes);

  const validUsed =
      usedBytes != null &&
      Number.isFinite(used) &&
      used >= 0;

  const validCommitted =
      committedBytes != null &&
      Number.isFinite(committed) &&
      committed >= 0;

  const validMax =
      maxBytes != null &&
      Number.isFinite(max) &&
      max > 0;

  // Heap Used
  setText(
      "heapUsed",
      validUsed ? formatMemoryUnit(used) : "N/A"
  );

  setText(
      "heapBytes",
      validUsed
          ? `${Math.round(used).toLocaleString("en-IN")} B`
          : "N/A"
  );

  // Heap Committed
  setText(
      "heapCommitted",
      validCommitted ? formatMemoryUnit(committed) : "N/A"
  );

  setText(
      "heapCommittedBytes",
      validCommitted
          ? `${Math.round(committed).toLocaleString("en-IN")} B`
          : "Runtime value unavailable"
  );

  // Heap Max
  setText(
      "heapMax",
      validMax ? formatMemoryUnit(max) : "N/A"
  );

  setText(
      "heapMaxBytes",
      validMax
          ? `${Math.round(max).toLocaleString("en-IN")} B`
          : "Runtime value unavailable"
  );

  // Memory meters
  const usedMeter = $("heapUsedMeter");
  const committedMeter = $("heapCommittedMeter");
  const maxMeter = $("heapMaxMeter");

  if (usedMeter) {
   usedMeter.style.width =
       validMax && validUsed
           ? `${Math.min(100, (used / max) * 100)}%`
           : "0%";
  }

  if (committedMeter) {
   committedMeter.style.width =
       validMax && validCommitted
           ? `${Math.min(100, (committed / max) * 100)}%`
           : "0%";
  }

  if (maxMeter) {
   maxMeter.style.width = validMax ? "100%" : "0%";
  }
 }

 function firstDefined(object, keys, fallback = undefined) {
  if (!object || typeof object !== "object") return fallback;

  for (const key of keys) {
   if (object[key] !== undefined && object[key] !== null) {
    return object[key];
   }
  }

  return fallback;
 }

 function setBusy(value) {
  busy = value;

  ["runBtn", "stepBtn"].forEach((id) => {
   if ($(id)) $(id).disabled = value;
  });
 }

 function updateLineNumbers() {
  const lineNumbers = $("lineNumbers");
  if (!lineNumbers) return;

  const count = Math.max(1, editor.value.split("\n").length);

  lineNumbers.textContent = Array.from(
      { length: count },
      (_, index) => index + 1
  ).join("\n");
 }

 function writeOutput(value, append = false) {
  const element = $("executionOutput");
  if (!element) return;

  const valueText = String(value ?? "");

  element.textContent = append && element.textContent
      ? element.textContent + "\n" + valueText
      : valueText;

  element.scrollTop = element.scrollHeight;
 }

 async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const raw = await response.text();

  let data = {};

  try {
   data = raw ? JSON.parse(raw) : {};
  } catch {
   data = { output: raw };
  }

  if (!response.ok) {
   throw new Error(
       firstDefined(
           data,
           ["message", "error", "stderr", "output"],
           `HTTP ${response.status}`
       )
   );
  }

  return data;
 }

 // Handles common Spring Boot and Piston response structures.
 function parseExecutionResponse(data) {
  let payload = data;

  for (let i = 0; i < 5; i++) {
   if (!payload || typeof payload !== "object") break;

   const nested = firstDefined(
       payload,
       ["data", "body", "result", "response"],
       null
   );

   if (
       nested &&
       typeof nested === "object" &&
       !payload.run &&
       payload.stdout === undefined &&
       payload.output === undefined
   ) {
    payload = nested;
   } else {
    break;
   }
  }

  const run = payload.run || {};
  const compile = payload.compile || {};

  const stdout = firstDefined(
      run,
      ["stdout", "output", "out"],
      firstDefined(payload, ["stdout", "output", "out"], "")
  );

  const stderr = [
   firstDefined(run, ["stderr", "error"], ""),
   firstDefined(compile, ["stderr", "error"], ""),
   firstDefined(payload, ["stderr", "error"], "")
  ].filter(Boolean).join("\n");

  const compileOutput = [
   firstDefined(compile, ["stdout", "output"], ""),
   firstDefined(payload, ["compileOutput", "compile_output"], "")
  ].filter(Boolean).join("\n");

  const exitCode = firstDefined(
      run,
      ["code", "exitCode", "exit_code"],
      firstDefined(payload, ["exitCode", "exit_code", "code"], 0)
  );

  return {
   stdout: String(stdout ?? ""),
   stderr: String(stderr),
   compileOutput: String(compileOutput),
   exitCode: Number(exitCode),
   signal: firstDefined(run, ["signal"], "")
  };
 }



 function renderRuntimeMetrics(data) {
  let payload = data;

  for (let i = 0; i < 5; i++) {
   if (!payload || typeof payload !== "object") break;

   const nested = firstDefined(
       payload,
       ["data", "body", "result", "response"],
       null
   );

   if (
       nested &&
       typeof nested === "object" &&
       !payload.run &&
       payload.stdout === undefined &&
       payload.output === undefined
   ) {
    payload = nested;
   } else {
    break;
   }
  }

  const run = payload?.run || {};
  const memory = Number(run.memory);
  const cpuTime = Number(run.cpu_time);
  const wallTime = Number(run.wall_time);

  let panel = document.getElementById("pistonRuntimeMetrics");


  if (!panel) {
   panel = document.createElement("section");
   panel.id = "pistonRuntimeMetrics";
   panel.style.cssText =
       "margin:12px 0;padding:14px;border:1px solid #16465c;" +
       "border-radius:10px;background:#061827;color:#d9f5ff;" +
       "font:13px/1.7 system-ui,sans-serif;";

   const overview = document.querySelector("#heapUsed")
       ?.parentElement?.parentElement?.parentElement?.parentElement;

   const editor =
       document.querySelector(".code-panel") ||
       document.querySelector(".editor-panel") ||
       document.querySelector("#codeEditor");

   if (editor) {
    editor.insertAdjacentElement("afterend", panel);
   } else if (overview?.parentElement) {
    overview.insertAdjacentElement("afterend", panel);
   } else {
    document.body.appendChild(panel);
   }
  }


  const memoryOverview = document.querySelector("#heapUsed")
      ?.parentElement?.parentElement?.parentElement?.parentElement;

  if (memoryOverview && panel.parentElement !== memoryOverview) {
   memoryOverview.appendChild(panel);
  }

  panel.style.width = "100%";
  panel.style.boxSizing = "border-box";
  panel.style.margin = "8px 0 0";


  const memoryText = Number.isFinite(memory) && memory >= 0
      ? `${(memory / (1024 * 1024)).toFixed(2)} MiB`
      : "Not provided";

  const timeText = (value) =>
      Number.isFinite(value) && value >= 0 ? `${value} ms` : "Not provided";

  panel.innerHTML = `
    <strong style="color:#36d7ff;font-size:14px">
      Execution Runtime Metrics
    </strong>
    <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-top:10px">
      <div><span style="color:#9ab8ca">Process memory</span><br><strong>${memoryText}</strong></div>
      <div><span style="color:#9ab8ca">CPU time</span><br><strong>${timeText(cpuTime)}</strong></div>
      <div><span style="color:#9ab8ca">Elapsed time</span><br><strong>${timeText(wallTime)}</strong></div>
    </div>
    <small style="display:block;color:#9ab8ca;margin-top:8px">
      Piston process metrics — not JVM Heap Used, Committed or Max.
    </small>
  `;
 }

 // ---------------------------------------------------------
 // EDUCATIONAL TRACE FALLBACK
 // It estimates source-level state; it is not a real heap dump.
 // ---------------------------------------------------------

 function makeEstimatedTrace(source) {
  const lines = String(source || "").split("\n");
  const steps = [];
  const variables = {};
  const objects = {};
  let heapBytes = 0;

  function addObject(id, type, fields = {}, value = null, bytes = 32) {
   if (!objects[id]) {
    heapBytes += bytes;
   }

   objects[id] = {
    id,
    name: id,
    type,
    address: `estimated:0x${(
        0x1000 + Object.keys(objects).indexOf(id) * 16
    ).toString(16)}`,
    fields,
    value,
    sizeBytesEstimated: bytes
   };
  }

  function getObjects() {
   return Object.values(objects).map(obj => ({
    ...obj,
    fields: { ...(obj.fields || {}) }
   }));
  }

  function snapshot(line, statement, change) {
   steps.push({
    index: steps.length,
    line,
    statement,
    memoryChange: change,
    variables: { ...variables },
    objects: getObjects(),
    objectCount: Object.keys(objects).length,
    heapBytes
   });
  }

  function clean(value) {
   return String(value || "")
       .trim()
       .replace(/;\s*$/, "");
  }

  function parseValue(value) {
   const v = clean(value);

   if (/^-?\d+(\.\d+)?$/.test(v)) {
    return { type: "primitive", value: Number(v), bytes: 4 };
   }

   if (/^(true|false)$/i.test(v)) {
    return { type: "primitive", value: v.toLowerCase(), bytes: 4 };
   }

   if (/^(null|None|nil|undefined)$/i.test(v)) {
    return { type: "primitive", value: v, bytes: 4 };
   }

   const quoted = v.match(/^(["'`])(.*)\1$/);
   if (quoted) {
    return {
     type: "String",
     value: quoted[2],
     bytes: 24 + quoted[2].length * 2
    };
   }

   const arrayMatch = v.match(/^\[(.*)\]$/);
   if (arrayMatch) {
    return {
     type: "Array",
     value: arrayMatch[1]
         ? arrayMatch[1].split(",").map(clean)
         : [],
     bytes: 24
    };
   }

   return { type: "value", value: v, bytes: 4 };
  }

  function parseStudentFields(expression) {
   const match = expression.match(
       /new\s+Student\s*\(\s*(["'])(.*?)\1\s*,\s*(\d+)\s*\)/
   );

   if (!match) return null;

   return {
    name: match[2],
    age: Number(match[3])
   };
  }

  snapshot(1, "Program started", "Initial execution frame");

  lines.forEach((raw, index) => {
   const lineNo = index + 1;
   const line = raw.trim();

   if (
       !line ||
       line.startsWith("//") ||
       line.startsWith("/*") ||
       line.startsWith("*") ||
       line.startsWith("#") ||
       line === "{" ||
       line === "}" ||
       line === "};"
   ) {
    return;
   }

   const patterns = [
    /^(?:(?:public|private|static|final)\s+)*(?:int|long|short|byte|double|float|boolean|char|String|var|Object|Integer|Student|List<[^>]+>|int\[\]|String\[\])\s+([A-Za-z_$]\w*)\s*=\s*(.+?);?$/,
    /^(?:(?:const|let|var)\s+)([A-Za-z_$]\w*)\s*(?::\s*[\w<>\[\]]+)?\s*=\s*(.+?);?$/,
    /^\$([A-Za-z_]\w*)\s*=\s*(.+?);?$/,
    /^([A-Za-z_]\w*)\s*:=\s*(.+)$/,
    /^([A-Za-z_]\w*)\s*=\s*(.+?);?$/
   ];

   let match = null;

   for (const pattern of patterns) {
    match = line.match(pattern);
    if (match) break;
   }

   if (match) {
    const name = match[1];
    const expression = clean(match[2]);
    const studentFields = parseStudentFields(expression);

    variables[name] = expression;

    if (studentFields) {
     addObject(name, "Student", studentFields, null, 24);
    } else {
     const parsed = parseValue(expression);

     if (parsed.type === "String") {
      addObject(
          name,
          "String",
          { value: parsed.value, length: parsed.value.length },
          parsed.value,
          parsed.bytes
      );
     } else if (parsed.type === "Array") {
      const fields = {};
      parsed.value.forEach((item, i) => {
       fields[`[${i}]`] = item;
      });

      addObject(name, "Array", fields, parsed.value, 24 + parsed.value.length * 4);
     }
    }

    snapshot(
        lineNo,
        line,
        `${name} assigned ${expression}; memory estimate updated`
    );
    return;
   }

   const assignment = line.match(
       /^([A-Za-z_$]\w*)\s*=\s*(.+?);?$/
   );

   if (assignment && variables[assignment[1]] !== undefined) {
    const name = assignment[1];
    const expression = clean(assignment[2]);
    variables[name] = expression;

    snapshot(lineNo, line, `${name} updated`);
    return;
   }

   if (/\b(for|while|if|else|switch|case)\b/.test(line)) {
    snapshot(lineNo, line, "Condition or loop line");
   } else if (
       /print|println|printf|console\.log|System\.out|cout|echo|puts/.test(line)
   ) {
    snapshot(lineNo, line, "Output statement");
   } else {
    snapshot(lineNo, line, "Statement observed");
   }
  });

  snapshot(
      Math.max(1, lines.length),
      "Program finished",
      "Educational trace finished"
  );

  return steps;
 }

 // ---------------------------------------------------------
 // TRACE API
 // ---------------------------------------------------------

 function normalizeTrace(data) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.steps)) return data.steps;
  if (Array.isArray(data?.trace)) return data.trace;
  if (Array.isArray(data?.data?.steps)) return data.data.steps;
  if (Array.isArray(data?.data?.trace)) return data.data.trace;
  return [];
 }

 async function loadTrace() {
  try {
   const data = await requestJson(API.trace, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
     language: language(),
     code: editor.value
    })
   });

   const steps = normalizeTrace(data);

   if (!steps.length) {
    throw new Error("Trace API did not return any steps");
   }

   traceSteps = steps;
   estimatedTrace = Boolean(
       data.estimatedMemory ||
       data.estimatedTrace ||
       String(data.mode || "").toLowerCase().includes("estimated")
   );

   return true;
  } catch (error) {
   console.warn("Memory trace fallback:", error.message);

   traceSteps = makeEstimatedTrace(editor.value);
   estimatedTrace = true;

   return false;
  }
 }

 // ---------------------------------------------------------
 // STACK / LOCAL VARIABLES
 // ---------------------------------------------------------

 function readVariables(step) {
  const raw = firstDefined(
      step,
      ["variables", "vars", "locals", "stackVariables"],
      {}
  );

  if (Array.isArray(raw)) {
   return raw.map((item, index) => ({
    name: firstDefined(item, ["name", "key"], `var${index + 1}`),
    value: firstDefined(item, ["value", "val"], "—")
   }));
  }

  if (raw && typeof raw === "object") {
   return Object.entries(raw).map(([name, value]) => ({
    name,
    value
   }));
  }

  return [];
 }

 function renderStack(variables) {
  const slots = ["varS1", "varMarks", "varI", "varTotal"];

  slots.forEach((id, index) => {
   const element = $(id);
   if (!element) return;

   const variable = variables[index];

   element.textContent = variable
       ? `${variable.name} = ${displayValue(variable.value)}`
       : "—";
  });

  // If your HTML contains a dynamic stack container, use it too.
  const dynamic = $("stackVariables");

  if (dynamic) {
   dynamic.replaceChildren();

   if (!variables.length) {
    dynamic.textContent = "No local variables in this step.";
   } else {
    variables.forEach((variable) => {
     const row = document.createElement("div");
     row.className = "stack-variable";

     const name = document.createElement("strong");
     name.textContent = variable.name;

     const value = document.createElement("code");
     value.textContent = displayValue(variable.value);

     row.append(name, value);
     dynamic.appendChild(row);
    });
   }
  }
 }

 function displayValue(value) {
  if (value === null) return "null";
  if (typeof value === "object") {
   try {
    return JSON.stringify(value);
   } catch {
    return String(value);
   }
  }
  return String(value ?? "—");
 }

 // ---------------------------------------------------------
 // HEAP VISUALIZATION + OVERVIEW
 // ---------------------------------------------------------


 function renderHeap(step, variables) {
  const objectsRaw = firstDefined(step, ["objects", "heapObjects"], []);
  const objects = Array.isArray(objectsRaw) ? objectsRaw : [];

  // Source-based estimate unless a future runtime tracer supplies real metrics.
  const rawBytes = Number(firstDefined(
      step,
      ["heapBytes", "heapUsedBytes", "allocatedBytes"],
      NaN
  ));
  const bytes = Number.isFinite(rawBytes) && rawBytes >= 0 ? rawBytes : null;

  const committedRaw = firstDefined(
      step,
      ["heapCommittedBytes", "committedBytes", "heapCommitted"],
      null
  );
  const maxRaw = firstDefined(
      step,
      ["heapMaxBytes", "maxHeapBytes", "heapMax"],
      null
  );

  const committedBytes = committedRaw == null ? null : Number(committedRaw);
  const maxBytes = maxRaw == null ? null : Number(maxRaw);

  // Update values and progress meters from one function.
  updateMemoryOverview(bytes, committedBytes, maxBytes);

  setText(
      "objectCount",
      firstDefined(step, ["objectCount", "objectsCount", "heapObjectCount"], objects.length)
  );

  const modeLabel = $("memoryMode");
  if (modeLabel) {
   const actualRuntimeData =
       step?.estimatedMemory === false ||
       String(step?.memoryMode || "").toLowerCase().includes("runtime");
   modeLabel.textContent = actualRuntimeData
       ? "Runtime memory data"
       : "Estimated memory trace";
  }

  setText(
      "heapUsedPercent",
      bytes == null
          ? "Memory value unavailable"
          : (estimatedTrace
              ? "Estimated memory — not actual runtime heap"
              : "Runtime-provided memory")
  );

  const studentCard = $("studentObject");
  const stringCard = $("stringObject");
  const arrayCard = $("arrayObject");

  const findObject = (regex) =>
      objects.find((obj) =>
          regex.test(
              String(obj.type || obj.className || obj.name || "")
          )
      );

  const student = findObject(/student/i);
  const stringObject = findObject(/string/i);
  const arrayObject = findObject(/array|list|vector|slice/i);

  function renderCard(card, obj) {
   if (!card) return;

   card.classList.toggle("active", Boolean(obj));

   const isStudent = card.id === "studentObject";
   const isString = card.id === "stringObject";
   const isArray = card.id === "arrayObject";

   const fields = obj
       ? (obj.fields || obj.properties || {})
       : {};

   // Student: update the existing HTML fields.
   if (isStudent) {
    const nameElement = $("studentFieldOne");
    const ageElement = $("studentFieldTwo");
    const titleElement = $("studentObjectTitle");
    const addressElement = $("studentAddress");

    if (titleElement) {
     titleElement.textContent = obj
         ? (obj.name || obj.type || "Student")
         : "Student";
    }

    if (addressElement) {
     addressElement.textContent = obj
         ? `Address: ${obj.address || obj.id || "estimated"}`
         : "Address: estimated";
    }

    if (nameElement) {
     nameElement.textContent = obj
         ? `name → ${displayValue(fields.name ?? "—")}`
         : "name → —";
    }

    if (ageElement) {
     ageElement.textContent = obj
         ? `age → ${displayValue(fields.age ?? "—")}`
         : "age → —";
    }
   }

   // String: update the existing string display.
   if (isString) {
    const titleElement = $("stringObjectTitle");
    const addressElement = $("stringAddress");
    const valueElement = $("stringValue");

    if (titleElement) {
     titleElement.textContent = obj
         ? (obj.name || obj.type || "String")
         : "String";
    }

    if (addressElement) {
     addressElement.textContent = obj
         ? `Address: ${obj.address || obj.id || "estimated"}`
         : "Address: estimated";
    }

    if (valueElement) {
     if (!obj) {
      valueElement.textContent = "No string selected";
     } else {
      const stringValue =
          fields.value ?? obj.value ?? fields.name ?? "—";
      const length = fields.length;

      valueElement.textContent =
          length == null
              ? `value → ${displayValue(stringValue)}`
              : `value → ${displayValue(stringValue)}\nlength → ${displayValue(length)}`;
     }
    }
   }

   // Array: update the existing array cells.
   if (isArray) {
    const values = Array.isArray(fields.values)
        ? fields.values
        : Array.isArray(obj?.value)
            ? obj.value
            : Object.entries(fields)
                .filter(([key]) => /^\[\d+\]$/.test(key))
                .sort(
                    (a, b) =>
                        Number(a[0].match(/\d+/)[0]) -
                        Number(b[0].match(/\d+/)[0])
                )
                .map(([, value]) => value);

    ["arr0", "arr1", "arr2"].forEach((id, index) => {
     const element = $(id);

     if (element) {
      element.textContent =
          index < values.length
              ? displayValue(values[index])
              : "—";
     }
    });
   }
  }

  renderCard(studentCard, student);
  renderCard(stringCard, stringObject);
  renderCard(arrayCard, arrayObject);

  // Clicking a card selects the corresponding object safely.
  if (studentCard) {
   studentCard.onclick = () => {
    if (!student) return;

    selectedObject = student.name || student.id || "Student";
    renderStep();
   };
  }

  if (stringCard) {
   stringCard.onclick = () => {
    if (!stringObject) return;

    selectedObject =
        stringObject.name || stringObject.id || "String";

    renderStep();
   };
  }

  if (arrayCard) {
   arrayCard.onclick = () => {
    if (!arrayObject) return;

    selectedObject = arrayObject.name || arrayObject.id || "Array";
    renderStep();
   };
  }

  // Keep the array visualization connected to the current trace.

  const arrayContainer = $("arrayObject");

  if (arrayContainer) {
   let arrayList = $("arrayList");

   if (!arrayList) {
    arrayList = document.createElement("div");
    arrayList.id = "arrayList";
    arrayList.className = "array-list";
    arrayContainer.appendChild(arrayList);
   }

   let values = [];

   if (arrayObject) {
    const fields = arrayObject.fields ||
        arrayObject.properties || {};

    if (Array.isArray(fields.values)) {
     values = fields.values;
    } else if (Array.isArray(arrayObject.value)) {
     values = arrayObject.value;
    } else {
     values = Object.entries(fields)
         .filter(([key]) => /^\[\d+\]$/.test(key))
         .sort(
             (a, b) =>
                 Number(a[0].match(/\d+/)[0]) -
                 Number(b[0].match(/\d+/)[0])
         )
         .map(([, value]) => value);
    }
   }

   if (values.length === 0) {
    const safeVariables = Array.isArray(variables)
        ? variables
        : [];

    const arrayVariable = safeVariables.find(v =>
        /^\s*\[.*\]\s*$/.test(displayValue(v.value))
    );

    if (arrayVariable) {
     const match = displayValue(arrayVariable.value)
         .match(/\[([^\]]*)\]/);

     if (match && match[1].trim()) {
      values = match[1]
          .split(",")
          .map(value => value.trim());
     }
    }
   }

   arrayList.replaceChildren();

   values.forEach((value, index) => {
    const cell = document.createElement("div");
    cell.className = "array-item";

    const label = document.createElement("span");
    label.textContent = `[${index}]`;

    const content = document.createElement("strong");
    content.textContent = displayValue(value);

    cell.append(label, content);
    arrayList.appendChild(cell);
   });

   if (values.length === 0) {
    const emptyMessage = document.createElement("div");
    emptyMessage.className = "array-item";
    emptyMessage.textContent = "No array values";
    arrayList.appendChild(emptyMessage);
   }
  }

  // Show the first numeric variable in the memory scene.
  const safeVariables = Array.isArray(variables) ? variables : [];

  const firstNumeric = safeVariables.find((variable) =>
      /^-?\d+(\.\d+)?$/.test(String(variable.value).trim())
  );

  setText(
      "sceneI",
      firstNumeric
          ? `${firstNumeric.name}: ${firstNumeric.value}`
          : "—"
  );

  setText("sceneTotal", `Objects: ${objects.length}`);
 }

 // ---------------------------------------------------------
 // OBJECT INSPECTOR + TABS
 // ---------------------------------------------------------


 function renderInspector(step, variables) {
  const host =
      $("inspectorContent") ||
      $("inspectorBody") ||
      $("objectInspector");

  if (!host) return;

  const rawObjects = firstDefined(step, ["objects", "heapObjects"], []);
  const objects = Array.isArray(rawObjects) ? rawObjects : [];

  const selectedName = String(selectedObject || "").toLowerCase();

  const selected = objects.find(obj => {
   const label = String(
       obj.name || obj.id || obj.type || obj.className || ""
   ).toLowerCase();

   return label === selectedName || label.includes(selectedName);
  });

  const object = selected || objects[0] || null;

  setText(
      "detailType",
      object
          ? firstDefined(object, ["type", "className", "name"], "Object")
          : "Local Variables"
  );

  setText(
      "detailAddress",
      object
          ? firstDefined(object, ["address", "id"], "Estimated address")
          : "Stack frame"
  );

  const activeTab = document.querySelector(
      '.tab.active[data-tab], [data-inspector-tab].active, .inspector-tab.active'
  );

  const mode = (
      activeTab?.dataset.tab ||
      activeTab?.dataset.inspectorTab ||
      "fields"
  ).toLowerCase();

  let entries = [];

  if (mode === "references") {
   if (object) {
    entries = [
     { name: "Object", value: object.name || object.id || object.type },
     { name: "Address", value: object.address || "Estimated address" },
     { name: "Type", value: object.type || object.className || "Object" },
     { name: "Reference ID", value: object.id || "N/A" }
    ];
   } else {
    entries = [];
   }
  } else if (mode === "memory") {
   if (object) {
    entries = [
     { name: "Object", value: object.name || object.id || object.type },
     { name: "Type", value: object.type || object.className || "Object" },
     { name: "Address", value: object.address || "Estimated address" },
     {
      name: "Estimated bytes",
      value: object.sizeBytesEstimated ?? object.bytes ?? "N/A"
     },
     { name: "Memory mode", value: estimatedTrace ? "Estimated" : "Backend trace" }
    ];
   } else {
    entries = [
     { name: "Memory mode", value: estimatedTrace ? "Estimated" : "Backend trace" },
     { name: "Local variables", value: variables.length }
    ];
   }
  } else if (object) {
   const fields = firstDefined(object, ["fields", "properties"], null);

   if (fields && typeof fields === "object" && !Array.isArray(fields)) {
    entries = Object.entries(fields).map(([name, value]) => ({
     name,
     value
    }));
   }

   if (!entries.length && object.value != null) {
    entries.push({ name: "Value", value: object.value });
   }

   if (!entries.length) {
    entries = Object.entries(object)
        .filter(([key]) =>
            !["fields", "properties"].includes(key)
        )
        .map(([name, value]) => ({ name, value }));
   }
  } else {
   entries = (Array.isArray(variables) ? variables : []).map(variable => ({
    name: variable.name,
    value: variable.value
   }));
  }

  host.replaceChildren();

  if (!entries.length) {
   const empty = document.createElement("p");
   empty.textContent = object
       ? "No fields available for this object in this step."
       : "No objects found. Run the program to generate a trace.";
   host.appendChild(empty);
   return;
  }

  entries.forEach(({ name, value }) => {
   const row = document.createElement("div");
   row.className = "inspector-row";

   const label = document.createElement("strong");
   label.textContent = String(name);

   const content = document.createElement("code");
   content.textContent = displayValue(value);

   row.append(label, content);
   host.appendChild(row);
  });
 }
 function bindInspectorTabs() {
  document.querySelectorAll(
      ".tab[data-tab], [data-inspector-tab], .inspector-tab"
  ).forEach((tab) => {
   tab.addEventListener("click", () => {
    const selector = ".tab[data-tab], [data-inspector-tab], .inspector-tab";

    document.querySelectorAll(selector).forEach((item) => {
     item.classList.remove("active");
    });

    tab.classList.add("active");
    renderStep();
   });
  });
 }

 // ---------------------------------------------------------
 // TIMELINE CHART
 // ---------------------------------------------------------

 function drawTimeline() {
  const canvas = $("timelineChart");
  if (!canvas || typeof canvas.getContext !== "function") return;

  const ctx = canvas.getContext("2d");
  const width = Math.max(280, canvas.clientWidth || 500);
  const height = Math.max(100, canvas.clientHeight || 150);
  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(130,160,190,.20)";
  ctx.lineWidth = 1;

  for (let i = 1; i <= 3; i++) {
   const y = height * i / 4;

   ctx.beginPath();
   ctx.moveTo(10, y);
   ctx.lineTo(width - 10, y);
   ctx.stroke();
  }

  if (!traceSteps.length) return;

  const values = traceSteps.map((step) => {
   const value = Number(firstDefined(
       step,
       ["heapBytes", "heapUsedBytes", "allocatedBytes"],
       0
   ));

   return Number.isFinite(value) ? Math.max(0, value) : 0;
  });

  const max = Math.max(1, ...values);

  const points = values.map((value, index) => ({
   x: 12 + (width - 24) *
       (values.length <= 1 ? 0 : index / (values.length - 1)),
   y: height - 12 - (height - 28) * value / max
  }));

  ctx.strokeStyle = "#36d7ff";
  ctx.lineWidth = 2;
  ctx.beginPath();

  points.forEach((point, index) => {
   if (index === 0) ctx.moveTo(point.x, point.y);
   else ctx.lineTo(point.x, point.y);
  });

  ctx.stroke();

  points.forEach((point, index) => {
   ctx.beginPath();
   ctx.fillStyle = index === stepIndex ? "#ffffff" : "#36d7ff";
   ctx.arc(
       point.x,
       point.y,
       index === stepIndex ? 4 : 2.5,
       0,
       Math.PI * 2
   );
   ctx.fill();
  });
 }

 // ---------------------------------------------------------
 // RENDER CURRENT STEP
 // ---------------------------------------------------------

 function renderStep() {
  if (!traceSteps.length) {
   setText("stepCounter", "0 / 0");
   setText("currentStatement", "Run or step through your code.");
   setText("memoryChange", "No trace loaded");
   return;
  }

  stepIndex = Math.max(0, Math.min(stepIndex, traceSteps.length - 1));

  const step = traceSteps[stepIndex];
  const variables = readVariables(step);

  setText("stepCounter", `${stepIndex + 1} / ${traceSteps.length}`);

  setText(
      "currentStatement",
      firstDefined(step, ["statement", "source", "description", "code"], "Step")
  );

  setText(
      "memoryChange",
      firstDefined(step, ["memoryChange", "change", "event", "message"], "Memory updated")
  );

  renderStack(variables);
  renderHeap(step, variables);
  renderInspector(step, variables);
  drawTimeline();

  ["prevBtn", "stepBackMini"].forEach((id) => {
   if ($(id)) $(id).disabled = stepIndex <= 0;
  });

  ["nextBtn", "stepForwardMini"].forEach((id) => {
   if ($(id)) $(id).disabled = stepIndex >= traceSteps.length - 1;
  });

  if ($("stepBtn")) {
   $("stepBtn").disabled = busy || stepIndex >= traceSteps.length - 1;
  }
 }

 // ---------------------------------------------------------
 // RUN PROGRAM
 // ---------------------------------------------------------

 async function runCode() {
  if (busy) return;

  if (!editor.value.trim()) {
   setStatus("Please enter code first.", "error");
   return;
  }

  setBusy(true);
  writeOutput("");
  setStatus("Compiling and running…", "loading");
  setText("editorStatus", `Running ${language()}…`);

  try {
   const data = await requestJson(API.execute, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
     language: language(),
     code: editor.value,
     stdin: $("stdinInput")?.value || ""
    })
   });
   renderRuntimeMetrics(data);
   const result = parseExecutionResponse(data);
   const parts = [];

   if (result.compileOutput.trim()) {
    parts.push(`COMPILE OUTPUT\n${result.compileOutput.trimEnd()}`);
   }

   if (result.stdout.trim()) {
    parts.push(result.stdout.trimEnd());
   }

   if (result.stderr.trim()) {
    parts.push(`STDERR / ERROR\n${result.stderr.trimEnd()}`);
   }

   if (result.signal) {
    parts.push(`Process signal: ${result.signal}`);
   }

   writeOutput(
       parts.length
           ? parts.join("\n\n")
           : result.exitCode === 0
               ? "(Program completed successfully with no output)"
               : `(Program exited with code ${result.exitCode})`
   );

   const failed = result.exitCode !== 0;

   setStatus(
       failed ? `Program exited with code ${result.exitCode}` : "Execution completed",
       failed ? "error" : "success"
   );

   setText("editorStatus", `${language()} • execution completed`);

   // Load backend trace; use estimated trace if endpoint fails.
   await loadTrace();

   stepIndex = 0;
   renderStep();

   setText(
       "apiStatus",
       estimatedTrace
           ? "Runner executed • estimated memory view"
           : "Runner executed • backend trace loaded"
   );
  } catch (error) {
   writeOutput(
       `Execution failed:\n${error.message}\n\n` +
       "Check Spring Boot, /api/execute and the configured language runtime."
   );

   setStatus("Execution failed", "error");
   setText("editorStatus", "Run failed");
  } finally {
   setBusy(false);
   renderStep();
  }
 }

 // ---------------------------------------------------------
 // TRACE CONTROLS
 // ---------------------------------------------------------

 async function stepForward() {
  if (!traceSteps.length) {
   await loadTrace();
   stepIndex = 0;
   renderStep();
   return;
  }

  if (stepIndex < traceSteps.length - 1) {
   stepIndex++;
   renderStep();
  }
 }

 function stepBackward() {
  if (stepIndex > 0) {
   stepIndex--;
   renderStep();
  }
 }

 async function resetTrace() {
  if (!traceSteps.length) {
   await loadTrace();
  }

  stepIndex = 0;
  renderStep();
  setStatus("Trace reset");
 }

 async function buildTrace() {
  if (busy) return;

  setBusy(true);

  try {
   await loadTrace();
   stepIndex = 0;
   renderStep();

   setStatus(
       estimatedTrace ? "Estimated trace ready" : "Backend trace ready",
       "success"
   );
  } catch (error) {
   setStatus(error.message, "error");
  } finally {
   setBusy(false);
   renderStep();
  }
 }

 // ---------------------------------------------------------
 // LANGUAGE SELECTOR
 // ---------------------------------------------------------

 function updateLanguageLabels() {
  const heading = document.querySelector(
      ".code-panel h2, .editor-header h2, [data-code-title]"
  );

  if (!heading) return;

  const label = heading.querySelector("span");

  if (label) {
   label.textContent = `(${language().toUpperCase()})`;
  }
 }

 languageSelect.addEventListener("change", () => {
  const selected = starterCode[language()];

  if (selected) {
   editor.value = selected;
   updateLineNumbers();
   setText("editorStatus", `${language()} template loaded`);
  }

  updateLanguageLabels();

  traceSteps = makeEstimatedTrace(editor.value);
  estimatedTrace = true;
  stepIndex = 0;
  renderStep();
 });

 // ---------------------------------------------------------
 // EDITOR EVENTS
 // ---------------------------------------------------------

 editor.addEventListener("input", () => {
  updateLineNumbers();
 });

 editor.addEventListener("scroll", () => {
  const numbers = $("lineNumbers");
  if (numbers) numbers.scrollTop = editor.scrollTop;
 });

 // ---------------------------------------------------------
 // BUTTON EVENTS
 // ---------------------------------------------------------

 function onClick(id, callback) {
  const element = $(id);
  if (element) element.addEventListener("click", callback);
 }

 onClick("runBtn", runCode);
 onClick("stepBtn", stepForward);
 onClick("nextBtn", stepForward);
 onClick("prevBtn", stepBackward);
 onClick("stepForwardMini", stepForward);
 onClick("stepBackMini", stepBackward);
 onClick("resetBtn", resetTrace);


 document.querySelectorAll(".unit-toggle [data-unit]").forEach((button) => {
  button.addEventListener("click", () => {
   const unit = String(button.dataset.unit || "").toLowerCase();

   if (unit === "bytes" || unit === "b") {
    memoryDisplayUnit = "Bytes";
   } else if (unit === "kb") {
    memoryDisplayUnit = "KB";
   } else if (unit === "mb") {
    memoryDisplayUnit = "MB";
   } else {
    return;
   }

   document.querySelectorAll(".unit-toggle [data-unit]")
       .forEach((item) => {
        item.classList.toggle("chosen", item === button);
       });

   renderStep();
  });
 });


 onClick("clearOutput", () => {
  writeOutput("");
  setStatus("Ready");
 });

 onClick("studentObject", () => {
  selectedObject = "Student";
  renderStep();
 });

 onClick("stringObject", () => {
  selectedObject = "String";
  renderStep();
 });

 onClick("arrayObject", () => {
  selectedObject = "Array";
  renderStep();
 });

 // ---------------------------------------------------------
 // OPTIONAL 3D SCENE ROTATION
 // ---------------------------------------------------------

 const scene =
     $("memoryScene") ||
     $("memory3dScene") ||
     $("heapScene");

 if (scene) {
  let dragging = false;
  let startX = 0;
  let rotation = 0;

  scene.addEventListener("pointerdown", (event) => {
   dragging = true;
   startX = event.clientX;

   if (scene.setPointerCapture) {
    scene.setPointerCapture(event.pointerId);
   }
  });

  scene.addEventListener("pointermove", (event) => {
   if (!dragging) return;

   rotation += (event.clientX - startX) * 0.4;
   startX = event.clientX;

   scene.style.transform =
       `perspective(900px) rotateY(${rotation}deg)`;
  });

  ["pointerup", "pointercancel", "lostpointercapture"].forEach((name) => {
   scene.addEventListener(name, () => {
    dragging = false;
   });
  });
 }

 // ---------------------------------------------------------
 // BACKEND HEALTH
 // ---------------------------------------------------------

 async function checkBackend() {
  try {
   const data = await requestJson(API.languages);

   const runtimes = Array.isArray(data)
       ? data
       : firstDefined(data, ["runtimes", "languages", "data"], []);

   setText(
       "apiStatus",
       Array.isArray(runtimes) && runtimes.length
           ? `Runner online • ${runtimes.length} runtime entries`
           : "Runner online"
   );
  } catch (error) {
   setText("apiStatus", "Runner status unavailable");
   console.warn("Runtime endpoint:", error.message);
  }

  try {
   const health = await requestJson(API.health);

   setText(
       "memoryApiStatus",
       firstDefined(health, ["status", "message"], "Memory API online")
   );
  } catch (error) {
   setText("memoryApiStatus", "Memory trace unavailable");
  }
 }

 // ---------------------------------------------------------
 // INITIALIZE
 // ---------------------------------------------------------

 if (!editor.value.trim()) {
  editor.value = starterCode[language()] || starterCode.java;
 }

 updateLineNumbers();
 updateLanguageLabels();
 bindInspectorTabs();

 traceSteps = makeEstimatedTrace(editor.value);
 estimatedTrace = true;
 stepIndex = 0;

 renderStep();
 setStatus("Ready");
 checkBackend();

 window.addEventListener("resize", drawTimeline);

 console.log("MemoryVerse Memory Lab initialized.");
})();
