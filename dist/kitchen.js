const recipes = {
  cocoa: {
    name: "Marshmallow Cocoa", serving: "cocoa",
    steps: [["Pour milk", "Pour milk into Ivy’s mug."], ["Stir cocoa", "Stir in the cocoa until it’s smooth."], ["Add marshmallows", "Drop in a handful of marshmallows."]],
  },
  candy: {
    name: "Handmade Candy Canes", serving: "candy canes",
    steps: [["Roll candy", "Roll red and white candy into two ropes."], ["Twist ropes", "Twist the ropes together to make stripes."], ["Bend the hook", "Curl the top into a candy cane hook."]],
  },
  ice: {
    name: "Snowdrift Ice Cream", serving: "ice cream",
    steps: [["Scoop vanilla", "Add a scoop of vanilla to the bowl."], ["Scoop mint", "Add a scoop of mint ice cream."], ["Add sprinkles", "Shake on some snowy sprinkles."]],
  },
  cookies: {
    name: "Gingerbread Stars", serving: "cookies",
    steps: [["Roll dough", "Roll the gingerbread dough flat."], ["Cut out stars", "Press a star cutter into the dough."], ["Bake cookies", "Bake the stars until they’re golden."]],
  },
};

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
const action = document.querySelector("#action");
const tabs = [...document.querySelectorAll(".recipe")];
const resetDialog = document.querySelector("#confirm-reset");
const sparkle = document.querySelector("#sparkle");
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
  document.querySelector("#instruction").textContent = filled ? "Every request for this recipe is packed." : nextStep?.[1] ?? "Your treat is ready for the workshop basket.";
  action.textContent = filled ? "Orders filled" : nextStep?.[0] ?? "Pack 1 serving";
  action.disabled = filled;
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
    state.selected = tab.dataset.recipe;
    update(recipes[state.selected].name);
  });
}

action.addEventListener("click", () => {
  const id = state.selected;
  const recipe = recipes[id];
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
  sparkle.classList.remove("play");
  requestAnimationFrame(() => requestAnimationFrame(() => sparkle.classList.add("play")));
  update(message);
  if (action.disabled) tabs.find(tab => tab.dataset.recipe === id).focus();
});

document.querySelector("#reset").addEventListener("click", () => {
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
