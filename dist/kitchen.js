const recipes = {
  cocoa: {
    name: "Marshmallow Cocoa", serving: "cocoa",
    dishes: ["mug", "mug", "mug", "mug"],
    steps: [
      ["Milk", "Pour the milk into Ivy’s mug.", "milk", "pour", "#fff7db"],
      ["Cocoa & spoon", "Stir in the cocoa until it’s smooth.", "spoon", "stir", "#a96642"],
      ["Marshmallows", "Drop marshmallows into the cocoa.", "marshmallows", "sprinkle", "#fff5e6"],
    ],
  },
  candy: {
    name: "Handmade Candy Canes", serving: "candy canes",
    dishes: ["candy-dough", "candy-ropes", "candy-ropes", "cane"],
    steps: [
      ["Candy dough", "Roll the red and white candy into ropes.", "candy-dough", "roll", "#f05b60"],
      ["Candy ropes", "Twist the ropes together to make stripes.", "candy-ropes", "twist", "#fa8a91"],
      ["Hook mold", "Bend the striped rope into a candy cane hook.", "hook", "bend", "#fff2dd"],
    ],
  },
  ice: {
    name: "Snowdrift Ice Cream", serving: "ice cream",
    dishes: ["bowl", "vanilla", "sundae", "sundae"],
    steps: [
      ["Vanilla scoop", "Scoop vanilla into the chilled bowl.", "vanilla", "scoop", "#fff0ba"],
      ["Mint scoop", "Add a scoop of mint beside the vanilla.", "mint", "scoop", "#a7d8a9"],
      ["Snow sprinkles", "Shake snowy sprinkles over the scoops.", "shaker", "sprinkle", "#fff5e6"],
    ],
  },
  cookies: {
    name: "Gingerbread Stars", serving: "cookies",
    dishes: ["dough", "dough", "cut-dough", "cookie"],
    steps: [
      ["Rolling pin", "Roll the gingerbread dough flat.", "pin", "roll", "#be7c43"],
      ["Star cutter", "Press the cutter into the dough.", "cutter", "press", "#ffd275"],
      ["Baking tray", "Bake the stars until they’re golden.", "tray", "bake", "#ff9c47"],
    ],
  },
};

const parcel = ["Workshop box", "Pack this treat for the workshop.", "parcel", "pack", "#f5cb75"];

const guests = [
  ["Santa", "cocoa", "cookies"],
  ["Mrs. Claus", "cookies", "candy"],
  ["Tinsel", "cocoa", "candy"],
  ["Gretel", "cookies", "ice"],
  ["Peppermint Patty", "candy", "ice"],
  ["Rudolph", "cocoa", "cookies"],
  ["Dasher", "candy", "cookies"],
  ["Dancer", "ice", "cocoa"],
  ["Prancer", "cookies", "ice"],
  ["Vixen", "candy", "cocoa"],
  ["Comet", "ice", "candy"],
  ["Cupid", "cookies", "ice"],
  ["Donner", "cocoa", "candy"],
  ["Blitzen", "ice", "cocoa"],
];
const required = Object.fromEntries(Object.keys(recipes).map(id => [
  id, guests.filter(([, ...wishList]) => wishList.includes(id)).length,
]));

const storageKey = "ivys-christmas-kitchen-v1";
const goal = document.querySelector("#goal");
const scene = document.querySelector("#scene");
const tools = document.querySelector("#tools");
const station = document.querySelector("#station");
const dish = document.querySelector("#dish");
const effects = document.querySelector("#effects");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
let cooking = false;
let draggedIndex = null;
const tabs = [...document.querySelectorAll(".recipe")];
const resetButton = document.querySelector("#reset");
const resetDialog = document.querySelector("#confirm-reset");
let state = newGame();

function newGame() {
  return { selected: "cocoa", steps: { cocoa: 0, candy: 0, ice: 0, cookies: 0 }, treats: { cocoa: 0, candy: 0, ice: 0, cookies: 0 } };
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && Object.hasOwn(recipes, saved.selected)) {
    state.selected = saved.selected;
    for (const [id, recipe] of Object.entries(recipes)) {
      const step = saved.steps?.[id];
      const servings = saved.treats?.[id];
      if (Number.isInteger(step) && step >= 0 && step <= recipe.steps.length) state.steps[id] = step;
      if (Number.isSafeInteger(servings) && servings >= 0) state.treats[id] = Math.min(servings, required[id]);
    }
  }
} catch {
  // The kitchen also works when browser storage is unavailable.
}

function totalServings() {
  return Object.values(state.treats).reduce((sum, count) => sum + count, 0);
}

function renderOrders() {
  const remaining = { ...state.treats };
  let ready = 0;
  const cards = guests.map(([name, ...wishList]) => {
    const card = document.createElement("li");
    const heading = document.createElement("strong");
    heading.textContent = name;
    card.append(heading);
    let complete = true;
    for (const id of wishList) {
      const packed = remaining[id] > 0;
      if (packed) remaining[id] -= 1;
      complete &&= packed;
      const item = document.createElement("span");
      item.textContent = `${packed ? "✓" : "○"} ${recipes[id].name}`;
      item.setAttribute("aria-label", `${recipes[id].name}, ${packed ? "packed" : "still needed"}`);
      card.append(item);
    }
    card.dataset.complete = String(complete);
    if (complete) ready += 1;
    return card;
  });
  document.querySelector("#orders").replaceChildren(...cards);
  document.querySelector("#guest-count").textContent = `${ready} of ${guests.length} ready`;
}

function render(message = "") {
  const recipe = recipes[state.selected];
  const step = state.steps[state.selected];
  const nextStep = recipe.steps[step];
  const total = totalServings();
  const filled = state.treats[state.selected] === required[state.selected];
  document.querySelector("#recipe-name").textContent = recipe.name;
  document.querySelector("#instruction").textContent = filled
    ? "Every request for this recipe is packed."
    : (nextStep ?? parcel)[1];
  renderCounter(recipe, step, filled, message);
  document.querySelector("#count").textContent = `${total} / ${goal.max}`;
  goal.value = total;
  document.querySelector("#basket").textContent = total >= goal.max
    ? `Ready for Santa’s workshop! ${total} servings packed.`
    : Object.entries(recipes).map(([id, item]) => `${state.treats[id]}/${required[id]} ${item.serving}`).join(" · ");
  document.querySelector("#announcement").textContent = message;
  document.querySelector("#steps").replaceChildren(...recipe.steps.map(([label], index) => {
    const marker = document.createElement("li");
    marker.dataset.state = index < step ? "done" : index === step ? "current" : "pending";
    marker.textContent = index < step ? "✓" : index + 1;
    marker.setAttribute("aria-label", `${label}: ${marker.dataset.state}`);
    return marker;
  }));
  renderOrders();
  for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.recipe === state.selected));
}

function update(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Progress remains available in memory for this session.
  }
  render(message);
}

for (const tab of tabs) {
  tab.addEventListener("click", () => {
    if (cooking) return;
    state.selected = tab.dataset.recipe;
    update(recipes[state.selected].name);
  });
}

function propArt(name) {
  if (name === "parcel" || name === "dough" || name === "cut-dough" || name === "bowl") {
    const shape = document.createElement("span");
    shape.className = `paper-prop ${name}`;
    return shape;
  }
  const art = document.createElement("img");
  art.src = `assets/props/${name}.webp`;
  art.alt = "";
  art.draggable = false;
  return art;
}

function renderCounter(recipe, step, filled, message) {
  scene.dataset.recipe = state.selected;
  scene.dataset.step = step;
  dish.replaceChildren(propArt(recipe.dishes[step]));
  const note = document.querySelector("#counter-note");
  const [nextGuest] = guests.filter(([, ...wishList]) => wishList.includes(state.selected))[state.treats[state.selected]] ?? [];
  note.textContent = message.startsWith("One serving") || message === "Workshop basket ready!"
    ? message
    : filled ? "All orders packed for this recipe." : `Making a treat for ${nextGuest}`;
  tools.replaceChildren(...[...recipe.steps, parcel].map(([name, , icon], index) => {
    const tool = document.createElement("button");
    tool.type = "button";
    tool.className = "ingredient";
    const isNext = index === step && !filled;
    tool.dataset.next = String(isNext);
    tool.setAttribute("aria-disabled", String(!isNext));
    tool.tabIndex = isNext ? 0 : -1;
    tool.draggable = isNext;
    const art = document.createElement("span");
    art.className = "tool-art";
    art.setAttribute("aria-hidden", "true");
    art.append(propArt(icon));
    const label = document.createElement("span");
    label.textContent = name;
    tool.append(art, label);
    tool.addEventListener("click", () => useTool(index, tool));
    tool.addEventListener("dragstart", event => {
      if (cooking || !isNext) {
        event.preventDefault();
        return;
      }
      draggedIndex = index;
      event.dataTransfer.setData("text/plain", name);
      event.dataTransfer.effectAllowed = "move";
      station.classList.add("drop-target");
    });
    tool.addEventListener("dragend", clearDrag);
    return tool;
  }));
}

function clearDrag() {
  draggedIndex = null;
  station.classList.remove("drop-target");
}

station.addEventListener("dragover", event => {
  if (draggedIndex !== null) event.preventDefault();
});

station.addEventListener("drop", event => {
  if (draggedIndex === null) return;
  event.preventDefault();
  const index = draggedIndex;
  clearDrag();
  useTool(index, tools.children[index]);
});

const motions = {
  pour: [{rotate:"0deg"},{rotate:"-65deg",offset:.4},{rotate:"-65deg",offset:.7},{rotate:"0deg"}],
  stir: [{translate:"-20% 15%",rotate:"-25deg"},{translate:"20% 26%",rotate:"25deg"},{translate:"-20% 15%",rotate:"-25deg"},{translate:"20% 26%",rotate:"25deg"},{translate:"0 -15%"}],
  sprinkle: [{rotate:"-35deg"},{rotate:"20deg"},{rotate:"-35deg"},{rotate:"20deg"},{rotate:"-35deg"}],
  roll: [{translate:"-65% 40%"},{translate:"65% 40%"},{translate:"-65% 40%"},{translate:"65% 40%"}],
  twist: [{rotate:"0deg"},{rotate:"-105deg",scale:".8"},{rotate:"180deg",scale:"1.15"}],
  bend: [{rotate:"-32deg",scale:"1.05"},{rotate:"20deg",scale:".8",offset:.6},{rotate:"0deg",scale:"1"}],
  scoop: [{translate:"-75% 40%",rotate:"30deg"},{translate:"0 0",rotate:"-25deg"},{translate:"35% 40%",rotate:"0deg"}],
  press: [{translate:"0 -50%"},{translate:"0 65%",scale:".8",offset:.6},{translate:"0 -15%"}],
  bake: [{scale:".65",opacity:.4},{scale:"1.15",opacity:1},{scale:"1"}],
  pack: [{translate:"0 60%",scale:".6"},{translate:"0 0",scale:"1.1"},{translate:"30% -90%",scale:".65",opacity:0}],
};

async function animateTool(icon, motion, color) {
  if (reducedMotion.matches || !effects.animate) return;
  const prop = document.createElement("span");
  prop.className = "moving-prop";
  prop.append(propArt(icon));
  effects.append(prop);
  const animation = prop.animate(motions[motion], {duration:640,easing:"ease-in-out"});
  for (let i = 0; i < 8; i += 1) {
    const crumb = document.createElement("i");
    crumb.style.background = color;
    effects.append(crumb);
    const x = (i - 3.5) * 13;
    const y = motion === "pour" || motion === "sprinkle" ? 32 : -24;
    crumb.animate([
      {opacity:0,translate:"0 -14px"},
      {opacity:1,offset:.35},
      {opacity:0,translate:`${x}px ${y}px`},
    ], {duration:450,delay:100 + i * 13,fill:"both"});
  }
  try {
    await animation.finished;
  } finally {
    effects.replaceChildren();
  }
}

async function useTool(index, tool) {
  const id = state.selected;
  const recipe = recipes[id];
  if (cooking || index !== state.steps[id] || state.treats[id] >= required[id]) return;
  const keepFocus = document.activeElement === tool;
  const [, , icon, motion, color] = [...recipe.steps, parcel][index];
  cooking = true;
  resetButton.disabled = true;
  scene.dataset.cooking = motion;
  scene.setAttribute("aria-busy", "true");
  try {
    await animateTool(icon, motion, color);
  } catch {
    effects.replaceChildren();
  } finally {
    cooking = false;
    resetButton.disabled = false;
    delete scene.dataset.cooking;
    scene.removeAttribute("aria-busy");
  }
  let message;
  if (state.steps[id] === recipe.steps.length) {
    const requests = guests.filter(([, ...wishList]) => wishList.includes(id));
    const [recipient] = requests[state.treats[id]];
    state.steps[id] = 0;
    state.treats[id] += 1;
    message = totalServings() === goal.max ? "Workshop basket ready!" : `One serving packed for ${recipient}.`;
  } else {
    state.steps[id] += 1;
    message = recipe.steps[state.steps[id]]?.[1] ?? "Treat ready to pack.";
  }
  update(message);
  if (keepFocus) {
    const nextTool = tools.querySelector('[data-next="true"]');
    (nextTool ?? tabs.find(tab => tab.dataset.recipe === id)).focus();
  }
}

resetButton.addEventListener("click", () => {
  resetDialog.returnValue = "cancel";
  resetDialog.showModal();
});
resetDialog.addEventListener("close", () => {
  if (resetDialog.returnValue !== "reset") return;
  state = newGame();
  update("Basket emptied.");
});
resetDialog.addEventListener("cancel", () => { resetDialog.returnValue = "cancel"; });

render();
