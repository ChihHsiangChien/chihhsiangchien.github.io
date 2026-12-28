// JSON 資料

const lSystems = [
    {
        axiom: "F-F-F-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F+FF-FF-F-F+F+FF-F-F+F+FF+FF-F", probability: 1 }
                ]
            }
        ],
        angle: 90
    },
    {
        axiom: "-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F+F-F-F+F", probability: 1 }
                ]
            }
        ],
        angle: 90
    },
    {
        axiom: "F+F+F+F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F+f-FF+F+FF+Ff+FF-f+FF-F-FF-Ff-FFF", probability: 1 }
                ]
            },
            {
                input: "f",
                outputs: [
                    { output: "ffffff", probability: 1 }
                ]
            }
        ],
        angle: 90
    },
    {
        axiom: "F-F-F-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "FF-F-F-F-F-F+F", probability: 1 }
                ]
            }
        ],
        angle: 90        
    },
    {
        axiom: "F-F-F-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "FF-F-F-F-FF", probability: 1 }
                ]
            }
        ],
        angle: 90        
    },
    
    {
        axiom: "F-F-F-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "FF-F-F-F-FF", probability: 1 }
                ]
            }
        ],
        angle: 90        
    },  
    {
        axiom: "F[+F][-F]",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F[+FX][-FX]", probability: 1 }
                ]
            }
        ],
        angle: 22        
    },    
    {
        axiom: "F-F-F-F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "FF-F--F-F", probability: 1 }
                ]
            }
        ],
        angle: 90        
    },         
    {
        axiom: "F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F[+F]F[-F]F", probability: 1 }
                ]
            }
        ],
        angle: 25.7        
    },
    {
        axiom: "F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "FF-[-F+F+F]+[+F-F-F]", probability: 1 }
                ]
            }
        ],
        angle: 22.5    
    },      
    {
        axiom: "X",
        rules: [
            {
                input: "X",
                outputs: [
                    { output: "F[+X]F[-X]+X", probability: 1 }
                ]
            },
            {
                input: "F",
                outputs: [
                    { output: "FF", probability: 1 }
                ]
            }
        ],
        angle: 20    
    },
    {
        axiom: "Fl",
        rules: [
            {
                input: "Fl",
                outputs: [
                    { output: "Fl+Fr++Fr-Fl--FlFl-Fr+", probability: 1 }
                ]
            },
            {
                input: "Fr",
                outputs: [
                    { output: "-Fl+FrFr++Fr+Fl--Fl-Fr", probability: 1 }
                ]
            }
        ],
        angle: 60    
    },
    {
        axiom: "Fl",
        rules: [
            {
                input: "Fl",
                outputs: [
                    { output: "FlFl-Fr-Fr+Fl+Fl-Fr-FrFl+Fr+FlFlFr-Fl+Fr+FlFl+Fr-FlFr-Fr-Fl+Fl+FrFr-", probability: 1 }
                ]
            },
            {
                input: "Fr",
                outputs: [
                    { output: "+FlFl-Fr-Fr+Fl+FlFr+Fl-FrFr-Fl-Fr+FlFrFr-Fl-FrFl+Fl+Fr-Fr-Fl+Fl+FrFr", probability: 1 }
                ]
            }
        ],
        angle: 90    
    },
    {
        axiom: "-L",
        rules: [
            {
                input: "L",
                outputs: [
                    { output: "LF+RFR+FL-F-LFLFL-FRFR+", probability: 1 }
                ]
            },
            {
                input: "R",
                outputs: [
                    { output: "-LFLF+RFRFR+F+RF-LFL-FR", probability: 1 }
                ]
            }
        ],
        angle: 90    
    },
    {
        axiom: "-L",
        rules: [
            {
                input: "L",
                outputs: [
                    { output: "LFLF+RFR+FLFL-FRF-LFL-FR+F+RF-LFL-FRFRFR+", probability: 1 }
                ]
            },
            {
                input: "R",
                outputs: [
                    { output: "-LFLFLF+RFR+FL-F-LF+RFR+FLF+RFRF-LFL-FRFR", probability: 1 }
                ]
            }
        ],
        angle: 90    
    },
    {
        axiom: "L",
        rules: [
            {
                input: "L",
                outputs: [
                    { output: "LFRFL-F-RFLFR+F+LFRFL", probability: 1 }
                ]
            },
            {
                input: "R",
                outputs: [
                    { output: "RFLFR+F+LFRFL-F-RFLFR", probability: 1 }
                ]
            }
        ],
        angle: 90    
    },        
    {
        axiom: "L",
        rules: [
            {
                input: "L",
                outputs: [
                    { output: "L+F+R-F-L+F+R-F-L-F-R+F+L-F-R-F-L+F+R-F-L-F-R-F-L+F+R+F+L+F+R-F-L+F+R+F+L-R-F+F+L+F+R-F-L+F+R-F-L", probability: 1 }
                ]
            },
            {
                input: "R",
                outputs: [
                    { output: "R-F-L+F+R-F-L+F+R+F+L-F-R+F+L+F+R-F-L+F+R+F+L+F+R-F-L-F-R-F-L+F+R-F-L-F-R+F+L-F-R-F-L+F+R-F-L+F+R", probability: 1 }
                ]
            }
        ],
        angle: 45    
    },
    {
        axiom: "F",
        rules: [
            {
                input: "F",
                outputs: [
                    { output: "F[+F]F[-F]F", probability: 0.34 },
                    { output: "F[+F]F", probability: 0.33 },
                    { output: "F[-F]F", probability: 0.33 }
                ]
            }
        ],
        angle: 25
    },
    {
        axiom: "Fr[+Fl]Fl[-Fl]Fl[+Fl]Fl",
        rules: [
            {
                input: "Fl",
                leftContext: "Fr",
                rightContext: "",
                outputs:[
                    {output:"Fr", probability: 1 }
                ]
            }
        ],
        ignoreSymbols: "+-",
        angle: 25
    },
    {
        axiom: " F[-F[-F][+F]][+F[-F][+F]]",
        rules: [
            {
                input: "F",
                outputs:[
                    {output:"FF", probability: 1 }
                ]
            }
        ],
        angle: 25
    }    

];

//卷軸問題
window.scrollTo(0,0);
window.addEventListener("scroll", (e) => {
    e.preventDefault();
    window.scrollTo(0, 0);
});

// Sliders and input elements
const xOriginSlider = document.getElementById("xOrigin");
const yOriginSlider = document.getElementById("yOrigin");
const axiomInput = document.getElementById("axiomInput");
const ruleInput = document.getElementById("ruleInput");
const angleInput = document.getElementById("angleInput"); // Angle input
const scaleSlider = document.getElementById("scale"); // Scale slider
const resetBtn = document.getElementById("resetBtn");
const generateBtn = document.getElementById("generateBtn");
//const redrawBtn = document.getElementById("redrawBtn"); // New redraw button

// ===== 範本名稱（選單顯示「編號. 名稱」；與影片模式程式碼分開，獨立區塊）=====
const LSYS_NAMES = [
    "方格碎形叢", "科赫曲線", "鏤空方框碎形", "碎形花環", "謝爾賓斯基地毯",
    "謝爾賓斯基地毯（與第 5 組相同）", "扇形樹", "十字碎形框", "植物分枝", "叢生植物",
    "細枝植物", "高斯帕曲線", "迷宮填充曲線", "方格填充曲線", "細密填充曲線",
    "條紋填充曲線", "菱格迴圈曲線", "隨機植物", "訊號傳遞範例", "二元樹"
];

// 動態生成選項
function populateSelect() {
    lSystems.forEach((system, index) => {
        const option = document.createElement("option");
        option.value = index;
        option.textContent = `${index + 1}. ${LSYS_NAMES[index] || ""}`;
        lSystemSelect.appendChild(option);
    });
}

// 初始化顯示
function updateDisplay(index) {
    const selectedSystem = lSystems[index];

    // 更新 axiom 和 angle
    axiomInput.value = selectedSystem.axiom;
    angleInput.value = selectedSystem.angle;

    // 格式化並顯示規則
    let rulesText = "";
    selectedSystem.rules.forEach(rule => {
        rule.outputs.forEach(outputRule => {
            let ruleText = "";

            // 如果有左上下文，則加入
            if (rule.leftContext) {
                ruleText += `${rule.leftContext} < `;
            }

            // 加入 input 符號
            ruleText += `${rule.input}`;

            // 如果有右上下文，則加入
            if (rule.rightContext) {
                ruleText += ` > ${rule.rightContext}`;
            }

            // 如果概率是 1，就不顯示概率
            if (outputRule.probability === 1) {
                ruleText += ` -> ${outputRule.output}`;
            } else {
                ruleText += ` ${outputRule.probability} -> ${outputRule.output}`;
            }

            rulesText += `${ruleText}\n`;
        });
    });

    ruleInput.value = rulesText.trim(); // 移除最後多餘的換行
}


function updateDisplay2(index) {
    const selectedSystem = lSystems[index];

    // 更新 axiom 和 angle
    axiomInput.value = selectedSystem.axiom;
    angleInput.value = selectedSystem.angle;

    // 格式化並顯示規則
    let rulesText = "";
    selectedSystem.rules.forEach(rule => {
        rule.outputs.forEach(outputRule => {
            // 如果概率是 1，就不顯示概率
            if (outputRule.probability === 1) {
                rulesText += `${rule.input} -> ${outputRule.output} \n`;
            } else {
                rulesText += `${rule.input} ${outputRule.probability}-> ${outputRule.output} \n`;
            }
        });
    });

    ruleInput.value = rulesText.trim(); // 移除最後多餘的換行
}



// 當下拉選單變更時更新顯示
lSystemSelect.addEventListener("change", function() {
    updateDisplay(this.value);
    //setup();
    reset();        
});

// 預設顯示第一個 L-System
populateSelect();
updateDisplay(0);



class TreeNode {
    constructor(symbol, index = null) {
        this.symbol = symbol;  // The symbol at this node
        this.symbolIndex = index; // Index of the symbol in the original sentence
        this.children = []; // Children of the current node
    }
}

// Build the Tree from a DFS route in a sentence, ignoring specific symbols
function buildTree(symbols, ignoreSymbols = "+-") {
    const stack = [];
    const root = new TreeNode(''); // Create a root node
    stack.push(root);

    for (let i = 0; i < symbols.length; i++) {
        const char = symbols[i];

        // Ignore symbols in the ignoreSymbols list
        if (ignoreSymbols.includes(char)) {
            continue; // Skip ignored symbols like + and -
        }

        const currentNode = stack[stack.length - 1]; // Get the top node from the stack

        if (char === '[') {
            // Start a new branch (child)
            const newNode = new TreeNode('', i); // Create a new child node with index
            currentNode.children.push(newNode); // Add to the current node's children
            stack.push(newNode); // Push the new child node onto the stack
        } else if (char === ']') {
            // End of current branch
            stack.pop(); // Pop back to the parent node
        } else {
            // Add symbol to the current node
            if (currentNode.symbol === '') {
                // If current node doesn't have a symbol, assign it
                currentNode.symbol = char;
                currentNode.symbolIndex = i; // Assign the index
            } else {
                // Create a new child node for the next symbol
                const newNode = new TreeNode(char, i); // Create a new child node with symbol and index
                currentNode.children.push(newNode); // Add the new node as a child of the current node
                stack.push(newNode); // Push the new node onto the stack
            }
        }
    }

    return root; // Return the root of the tree
}

// Function to print the tree for verification
function printTree(node, depth = 0) {
    console.log(' '.repeat(depth * 2) + node.symbol); // Indent according to depth
    node.children.forEach(child => printTree(child, depth + 1)); // Recursive print
}


// Function to find the parent and all children of a symbol, using indices
function findParentAndChildren(tree, targetSymbolIdx) {
    let result = null; // To store the result for the symbol at the given index

    // Recursive function to traverse the tree
    function traverse(node, currentParent, path) {
        // Check if the current node's index matches the target index
        if (node.symbolIndex === targetSymbolIdx) {
            result = {
                parent: currentParent ? currentParent.symbol : null, // The symbol of the parent node
                parentIndex: currentParent ? currentParent.symbolIndex : null, // Index of the parent node
                children: node.children.map(child => child.symbol),  // Array of child symbols
                childrenIndices: node.children.map(child => child.symbolIndex), // Indices of child nodes
                path: path.join(" -> "), // Path from the root to this occurrence
                symbol: node.symbol,     // Symbol at the target index
                symbolIndex: node.symbolIndex // Index of the symbol in the sentence
            };
            return; // Stop traversal once the symbol is found
        }

        // Traverse the children, updating the current path
        for (const child of node.children) {
            traverse(child, node, [...path, node.symbol]); // Recursive call for each child
        }
    }

    traverse(tree, null, []); // Start traversal from the root with no parent
    return result; // Return the result for the target symbol's index
}


// L-System Variables
let axiom = axiomInput.value;; // Initial axiom
let sentence = axiom;
let symbols = getSymbols(sentence);
let tree = buildTree(symbols, "+-"); // Build the tree

let rules = [];
let len = 50;




// Canvas and context (Retina DPR + responsive resize)
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
let viewW = 800;
let viewH = 600;
let generationCount = 0;
const MAX_SYMBOLS = 60000;

function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    viewW = Math.max(260, rect.width);
    viewH = Math.max(260, rect.height);
    canvas.width = Math.floor(viewW * dpr);
    canvas.height = Math.floor(viewH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw();
}

// drag
let isDragging = false;
let dragPointerId = null;
let startX = 0, startY = 0;

// Zoom scaling parameters
const zoomFactor = 0.1; // Amount of zoom per scroll step
const minScale = 0.1; // Minimum zoom scale
const maxScale = 10;   // Maximum zoom scale
let scale = 1;

// Default origin
let xOrigin = canvas.width / 2;
let yOrigin = canvas.height / 2;

// Event listener for mouse down - start drag
canvas.addEventListener("mousedown", (e) => {
    isDragging = true;
    startX = e.offsetX - xOrigin; // Calculate the initial offset
    startY = e.offsetY - yOrigin;
});


// Event listener for mouse move - dragging
canvas.addEventListener("mousemove", (e) => {
    if (isDragging) {
        xOrigin = e.offsetX - startX; // Adjust the x and y origin
        yOrigin = e.offsetY - startY;
        xOriginSlider.value = xOrigin;
        yOriginSlider.value = yOrigin;
        draw(); // Redraw the L-system as you drag
    }
});

// Event listener for mouse up - stop drag
canvas.addEventListener("mouseup", () => {
    isDragging = false; // Stop dragging
});

// Event listener for mouse leave - stop drag
canvas.addEventListener("mouseleave", () => {
    isDragging = false; // Stop dragging if the mouse leaves the canvas
});


// Event listener for mouse wheel - zoom in/out
canvas.addEventListener("wheel", (e) => {
    e.preventDefault(); // Prevent default scrolling behavior

    const mouseX = e.offsetX; // Get mouse X position
    const mouseY = e.offsetY; // Get mouse Y position

    // Determine the direction of the scroll (positive means zoom out, negative means zoom in)
    if (e.deltaY < 0) {
        // Zoom in
        scale = Math.min(scale + zoomFactor, maxScale);
    } else {
        // Zoom out
        scale = Math.max(scale - zoomFactor, minScale);
    }

    // Adjust the origin to zoom relative to the mouse position
    xOrigin = mouseX - (mouseX - xOrigin) * (scale / (scale - zoomFactor));
    yOrigin = mouseY - (mouseY - yOrigin) * (scale / (scale - zoomFactor));
    scaleSlider.value =scale;

    draw(); // Redraw the canvas with the new scale and origin
}, { passive: true });

// Function to parse rules from the textarea input
function parseRules() {
    // Get the input from the ruleInput textarea
    const ruleInput = document.getElementById("ruleInput").value.trim();
    const ruleLines = ruleInput.split("\n");

    // Clear the existing rules
    rules = [];

    // Process each line
    ruleLines.forEach(line => {
        const parts = line.split("->");
        if (parts.length === 2) {
            const contextAndInput = parts[0].trim(); // Left context, input, right context
            const output = parts[1].trim();          // The string after '->'

            let leftContext = "", rightContext = "", input = "";
            let probability = 1; // Default probability

            // Handle the left and right context, if any
            const contextParts = contextAndInput.split(/<|>/); // Split around '<' and '>'

            if (contextParts.length === 3) {
                leftContext = contextParts[0].trim();
                input = contextParts[1].trim();
                rightContext = contextParts[2].trim();
            } else if (contextParts.length === 2) {
                if (contextAndInput.includes("<")) {
                    leftContext = contextParts[0].trim();
                    input = contextParts[1].trim();
                } else {
                    input = contextParts[0].trim();
                    rightContext = contextParts[1].trim();
                }
            } else {
                input = contextParts[0].trim(); // No context
            }

            // Handle probability (optional)
            const inputSplit = input.split(" ");
            if (inputSplit.length === 2) {
                input = inputSplit[0].trim();                    // Extract the input symbol
                probability = parseFloat(inputSplit[1].trim());  // Extract probability
            }

            // Check if the rule for the input already exists, append to outputs array if it does
            let existingRule = rules.find(rule => rule.input === input && rule.leftContext === leftContext && rule.rightContext === rightContext);
            if (existingRule) {
                existingRule.outputs.push({ output: output, probability: probability });
            } else {
                rules.push({
                    input: input,
                    leftContext: leftContext,
                    rightContext: rightContext,
                    outputs: [{ output: output, probability: probability }]
                });
            }
        }
    });

    //console.log("Parsed Rules:", rules);
}


function parseRules2() {
    // Get the input from the ruleInput textarea
    const ruleInput = document.getElementById("ruleInput").value.trim();
    const ruleLines = ruleInput.split("\n");

    // Clear the existing rules
    rules = [];

    // Process each line
    ruleLines.forEach(line => {
        const parts = line.split("->");
        if (parts.length === 2) {
            const inputWithProbability = parts[0].trim(); // The symbol with probability before '->'
            const output = parts[1].trim();               // The string after '->'

            // Split input and probability (probability is optional)
            let probability = 1;
            let input;

            const inputSplit = inputWithProbability.split(" ");
            if (inputSplit.length === 2) {
                input = inputSplit[0].trim();            // Extract the input symbol
                probability = parseFloat(inputSplit[1].trim()); // Extract probability
            } else {
                input = inputWithProbability.trim(); // No probability, just input symbol
            }

            // Check if the rule for the input already exists, append to outputs array if it does
            let existingRule = rules.find(rule => rule.input === input);
            if (existingRule) {
                existingRule.outputs.push({ output: output, probability: probability });
            } else {
                rules.push({
                    input: input,
                    outputs: [{ output: output, probability: probability }]
                });
            }
        }
    });
    
    //console.log("Parsed Rules:", rules);
}


function parseRules1() {
    // Get the input from the ruleInput textarea
    const ruleInput = document.getElementById("ruleInput").value.trim();
    const ruleLines = ruleInput.split("\n");

    // Clear the existing rules
    rules = [];

    // Process each line
    ruleLines.forEach(line => {
        const parts = line.split("->");
        if (parts.length === 2) {
            const input = parts[0].trim();  // The symbol before '->'
            const output = parts[1].trim(); // The string after '->'
            rules.push({
                input: input,
                output: output
            });
        }
    });
    
    //console.log("Parsed Rules:", rules);
}

function getSymbols(sentence) {
    return sentence.match(/Fl|Fr|F|G|L|R|f|\+|\-|X|\[|\]/g) || []; // 確保返回空數組以防匹配失敗
}

function generate() {
    parseRules(); // Parse rules before generating the L-system

    // Get all symbols in the current sentence
    const symbols = getSymbols(sentence);
    tree = buildTree(symbols, "+-"); // Build the tree

    if (symbols.length > MAX_SYMBOLS) {
        return;
    }

    let nextSentence = "";

    // Iterate through each symbol in the sentence
    for (let i = 0; i < symbols.length; i++) {
        let current = symbols[i];

        // Get the parent and children of the current symbol using its index
        const nodeInfo = findParentAndChildren(tree, i);

        // Initialize left and right context based on parent and children
        let leftContext = nodeInfo && nodeInfo.parent ? nodeInfo.parent : ""; // Use parent as left context
        let rightContext = nodeInfo && nodeInfo.children.length > 0 ? nodeInfo.children[0] : ""; // Use first child as right context

        // Find a matching rule for the current symbol
        let found = false;
        for (let j = 0; j < rules.length; j++) {
            // Match the input symbol along with its context (if applicable)
            if (current === rules[j].input &&
                (rules[j].leftContext === "" || rules[j].leftContext === leftContext) &&
                (rules[j].rightContext === "" || rules[j].rightContext === rightContext)) {

                const outputs = rules[j].outputs;

                if (outputs.length > 1) {
                    // If there are multiple outputs, randomly select one based on probabilities
                    let chosenOutput = chooseByProbability(outputs);
                    nextSentence += chosenOutput;
                } else {
                    // If only one output, use it directly
                    nextSentence += outputs[0].output;
                }
                found = true;
                break;
            }
        }

        if (!found) {
            nextSentence += current; // If no rule is found, retain the current symbol
        }
    }

    sentence = nextSentence.slice(0, MAX_SYMBOLS * 2);
    generationCount++;
    len *= 1;
    autoFitView();
    draw();
}


function generate3() {
    parseRules(); // Parse rules before generating the L-system

    // Get all symbols in the current sentence
    const symbols = getSymbols(sentence);
    tree = buildTree(symbols, "+-"); // Build the tree

    //printTree(tree); // Print the constructed tree structure
    if (symbols.length > MAX_SYMBOLS) {
        return;
    }

    let nextSentence = "";

    // Iterate through each symbol in the sentence
    for (let i = 0; i < symbols.length; i++) {
        let current = symbols[i];

        // Initialize left and right context
        let leftContext = i > 0 ? symbols[i - 1] : "";       // Previous symbol as left context
        let rightContext = i < symbols.length - 1 ? symbols[i + 1] : ""; // Next symbol as right context

        // Find a matching rule for the current symbol
        let found = false;
        for (let j = 0; j < rules.length; j++) {
            // Match the input symbol along with its context (if applicable)
            if (current === rules[j].input &&
                (rules[j].leftContext === "" || rules[j].leftContext === leftContext) &&
                (rules[j].rightContext === "" || rules[j].rightContext === rightContext)) {

                const outputs = rules[j].outputs;

                if (outputs.length > 1) {
                    // If there are multiple outputs, randomly select one based on probabilities
                    let chosenOutput = chooseByProbability(outputs);
                    nextSentence += chosenOutput;
                } else {
                    // If only one output, use it directly
                    nextSentence += outputs[0].output;
                }
                found = true;
                break;
            }
        }

        if (!found) {
            nextSentence += current; // If no rule is found, retain the current symbol
        }
    }

    sentence = nextSentence;

    // Shorten the length but keep it dynamic
    len *= 0.6;

    draw();
}


function generate2() {
    parseRules(); // Parse rules before generating the L-system

    // Get all symbols in the current sentence
    const symbols = getSymbols(sentence);

    if (symbols.length > MAX_SYMBOLS) {
        return;
    }

    let nextSentence = "";

    // Iterate through each symbol in the sentence
    for (let i = 0; i < symbols.length; i++) {
        let current = symbols[i];

        // Find a matching rule for the current symbol
        let found = false;
        for (let j = 0; j < rules.length; j++) {
            if (current === rules[j].input) {
                const outputs = rules[j].outputs;

                if (outputs.length > 1) {
                    // If there are multiple outputs, randomly select one based on probabilities
                    let chosenOutput = chooseByProbability(outputs);
                    nextSentence += chosenOutput;
                } else {
                    // If only one output, use it directly
                    nextSentence += outputs[0].output;
                }
                found = true;
                break;
            }
        }

        if (!found) {
            nextSentence += current; // If no rule is found, retain the current symbol
        }
    }

    sentence = nextSentence;

    // Shorten the length but keep it dynamic
    len *= 0.6;

    draw();
}

// Helper function to randomly choose an output based on probabilities
function chooseByProbability(outputs) {
    let sum = 0;
    let rand = Math.random();

    // Sum all probabilities
    outputs.forEach(output => {
        sum += output.probability;
    });

    // Normalize if the sum is not exactly 1
    let cumulative = 0;
    for (let i = 0; i < outputs.length; i++) {
        cumulative += outputs[i].probability / sum;
        if (rand < cumulative) {
            return outputs[i].output;
        }
    }

    // Fallback in case of rounding errors
    return outputs[outputs.length - 1].output;
}


function generate1() {
    parseRules(); // Parse rules before generating the L-system

    // 使用正則表達式匹配所有符號
    const symbols = getSymbols(sentence);

    if (symbols.length > MAX_SYMBOLS) {
        return;
    }

    let nextSentence = "";

    for (let i = 0; i < symbols.length; i++) {
        let current = symbols[i];
        
        // 查找匹配的規則
        let found = false;
        for (let j = 0; j < rules.length; j++) {
            if (current === rules[j].input) {
                nextSentence += rules[j].output;
                found = true;
                break;
            }
        }
        if (!found) {
            nextSentence += current; // 如果沒有匹配的規則，保留當前字符
        }
    }

    sentence = nextSentence;
    
    // 縮短長度但保持動態
    len *= 0.6; 
    draw();
}


function computeBounds() {
    let x = 0, y = 0, dir = -Math.PI / 2;
    const rad = (parseFloat(angleInput.value) * Math.PI) / 180;
    const stack = [];
    let minX = 0, maxX = 0, minY = 0, maxY = 0;
    const syms = getSymbols(sentence);
    for (let i = 0; i < syms.length; i++) {
        const ch = syms[i];
        if (ch === "F" || ch === "Fl" || ch === "Fr" || ch === "L" || ch === "R" || ch === "G" || ch === "f") {
            x += Math.cos(dir) * len;
            y += Math.sin(dir) * len;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
        } else if (ch === "+") {
            dir += rad;
        } else if (ch === "-") {
            dir -= rad;
        } else if (ch === "|") {
            dir += Math.PI;
        } else if (ch === "[") {
            stack.push([x, y, dir]);
        } else if (ch === "]") {
            const st = stack.pop();
            if (st) [x, y, dir] = st;
        }
    }
    return { minX, maxX, minY, maxY };
}

function autoFitView() {
    const b = computeBounds();
    const bw = Math.max(10, b.maxX - b.minX);
    const bh = Math.max(10, b.maxY - b.minY);
    const pad = 36;
    const fitScale = Math.min((viewW - pad * 2) / bw, (viewH - pad * 2) / bh);
    scale = Math.max(0.05, Math.min(5, fitScale));
    scaleSlider.value = String(scale.toFixed(2));

    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    xOriginSlider.value = String(Math.round(viewW / 2 - cx * scale));
    yOriginSlider.value = String(Math.round(viewH / 2 - cy * scale));
}

function draw() {
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.save();

    xOrigin = parseFloat(xOriginSlider.value) || viewW / 2;
    yOrigin = parseFloat(yOriginSlider.value) || viewH / 2;
    angle = (parseFloat(angleInput.value) * Math.PI) / 180;

    ctx.translate(xOrigin, yOrigin);
    ctx.scale(scale, scale);
    ctx.lineWidth = Math.max(0.6, 1.4 / Math.max(0.2, scale));

    const syms = getSymbols(sentence);
    const genEl = document.getElementById("lbl-gen");
    const lenEl = document.getElementById("lbl-len");
    if (genEl) genEl.textContent = String(generationCount);
    if (lenEl) lenEl.textContent = String(syms.length);

    let depth = 0;
    const palette = ["#34d399", "#38bdf8", "#a78bfa", "#fbbf24", "#f472b6"];

    for (let i = 0; i < syms.length; i++) {
        let current = syms[i];
        ctx.strokeStyle = palette[depth % palette.length];

        switch (current) {
            case "F":
            case "Fl":
            case "Fr":
            case "L":
            case "R":
            case "G":
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(0, -len);
                ctx.stroke();
                ctx.translate(0, -len);
                break;

            case "X":
                ctx.beginPath();
                ctx.arc(0, 0, len / 4, 0, 2 * Math.PI);
                ctx.stroke();
                break;

            case "f":
                ctx.translate(0, -len);
                break;

            case "+":
                ctx.rotate(angle);
                break;

            case "-":
                ctx.rotate(-angle);
                break;

            case "|":
                ctx.rotate(Math.PI);
                break;

            case "[":
                ctx.save();
                depth++;
                break;

            case "]":
                ctx.restore();
                depth = Math.max(0, depth - 1);
                break;

            default:
                break;
        }
    }

    ctx.restore();
}

// Reset the L-System with new axiom and rule
function reset() {
    axiom = axiomInput.value;
    sentence = axiom;
    generationCount = 0;
    symbols = getSymbols(sentence);
    tree = buildTree(symbols, "+-");
    rules = ruleInput.value;
    len = 50;
    autoFitView();
    draw();
}

// Redraw function
function redraw() {
    scale = parseFloat(scaleSlider.value);
    draw();
}

// Initial setup
function setup() {
    document.addEventListener("dblclick", (e) => e.preventDefault(), { passive: false });
    window.addEventListener("resize", resizeCanvas);

    canvas.addEventListener("pointerdown", (e) => {
        isDragging = true;
        dragPointerId = e.pointerId;
        canvas.setPointerCapture(e.pointerId);
        startX = e.clientX - parseFloat(xOriginSlider.value);
        startY = e.clientY - parseFloat(yOriginSlider.value);
    });

    canvas.addEventListener("pointermove", (e) => {
        if (!isDragging || e.pointerId !== dragPointerId) return;
        xOriginSlider.value = String(Math.round(e.clientX - startX));
        yOriginSlider.value = String(Math.round(e.clientY - startY));
        draw();
    });

    const endDrag = (e) => {
        if (isDragging && e.pointerId === dragPointerId) {
            isDragging = false;
            dragPointerId = null;
        }
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", endDrag);

    canvas.addEventListener("wheel", (e) => {
        e.preventDefault();
        const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
        scale = Math.max(0.05, Math.min(5, scale * factor));
        scaleSlider.value = String(scale.toFixed(2));
        draw();
    }, { passive: false });

    const fitBtn = document.getElementById("fitBtn");
    if (fitBtn) {
        fitBtn.addEventListener("click", () => {
            autoFitView();
            draw();
        });
    }

    resizeCanvas();
    autoFitView();
    draw();
}


//redrawBtn.addEventListener("click", redraw); // Call redraw when button is clicked
resetBtn.addEventListener("click", reset);
generateBtn.addEventListener("click", generate);

// Update the drawing when sliders or angle change
xOriginSlider.addEventListener("input", draw);
yOriginSlider.addEventListener("input", draw);
angleInput.addEventListener("input", draw);
scaleSlider.addEventListener("input", redraw); // Redraw on scale change

setup();
