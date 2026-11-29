import * as T from "./vendor/three.module.mjs";

const game = window.kitchenGame;
const room = document.querySelector("#room");
const viewport = document.querySelector("#room-viewport");
const markers = document.querySelector("#room-markers");
const title = document.querySelector("#room-title");
const hint = document.querySelector("#room-hint");
const action = document.querySelector("#room-action");
const back = document.querySelector("#room-back");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

try {
  if (game) startRoom();
} catch (error) {
  console.warn("The 3D kitchen could not start. Showing the counter view.", error);
  room.hidden = true;
  room.parentElement.classList.remove("room-ready");
}

function startRoom() {
  const renderer = new T.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;
  viewport.append(renderer.domElement);
  const canvas = renderer.domElement;
  const scene = new T.Scene();
  scene.background = new T.Color("#4c342b");
  const camera = new T.PerspectiveCamera(41, 1, .05, 40);
  const v = (x, y, z) => new T.Vector3(x, y, z);

  const kraftTexture = texture((ctx) => {
    ctx.fillStyle = "#f0ca99";
    ctx.fillRect(0, 0, 128, 128);
    let seed = 73;
    for (let i = 0; i < 1800; i += 1) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      const x = seed % 128;
      const y = (seed >>> 12) % 128;
      ctx.fillStyle = i % 3 ? "#70432319" : "#fff1c640";
      ctx.fillRect(x, y, 2, 1);
    }
  });
  function crochetTexture(relief) {
    return texture(ctx => {
      ctx.fillStyle = relief ? "#7f7f7f" : "#c8c1b6";
      ctx.fillRect(0, 0, 128, 128);
      ctx.lineCap = "round";
      for (let row = -1; row <= 16; row += 1) {
        for (let col = -1; col <= 16; col += 1) {
          const x = col * 8 + (row % 2) * 4;
          const y = row * 8;
          ctx.beginPath();
          ctx.moveTo(x - 2.6,y - 2.3);
          ctx.bezierCurveTo(x - 2.8,y + .4,x - .9,y + 1.8,x,y + 3.2);
          ctx.bezierCurveTo(x + .8,y + 1.4,x + 2.7,y + .1,x + 2.5,y - 2.6);
          ctx.strokeStyle = relief ? "#434343" : "#bcb4a8";
          ctx.lineWidth = 4.0;
          ctx.stroke();
          ctx.strokeStyle = relief ? "#d3d3d3" : "#e7e1d8";
          ctx.lineWidth = 2.75;
          ctx.stroke();
          ctx.strokeStyle = relief ? "#eeeeee" : "#f5efe8";
          ctx.lineWidth = .6;
          ctx.stroke();
        }
      }
    });
  }
  const yarnTexture = crochetTexture(false);
  const yarnRelief = crochetTexture(true);
  yarnRelief.colorSpace = T.NoColorSpace;
  const material = (color, map = null) => new T.MeshStandardMaterial({ color, map, roughness: .87 });
  const kraft = material("#cd9763", kraftTexture);
  const honey = material("#f6c28a", kraftTexture);
  const dark = material("#84503a", kraftTexture);
  const red = material("#a22c29", kraftTexture);
  const pine = material("#346246", kraftTexture);
  const yarn = (color, scale = .019) => new T.MeshStandardMaterial({
    color, map:yarnTexture, bumpMap:yarnRelief, bumpScale:scale, roughness:1,
  });
  const cream = yarn("#fff8ed");
  const yarnRed = yarn("#cf232a");
  const scarfCream = yarn("#fff7ed", .013);
  const black = material("#2a211c");
  const orange = yarn("#ed8035",.012);
  const bead = new T.MeshStandardMaterial({color:"#211c1b",roughness:.28});
  const glint = material("#fff5de");
  const gold = material("#ffca70");
  const shine = new T.MeshStandardMaterial({ color:"#ffce82", emissive:"#ffae47", emissiveIntensity:.68 });

  function mesh(geometry, mat, x, y, z, parent = scene) {
    const model = new T.Mesh(geometry, mat);
    model.position.set(x, y, z);
    model.castShadow = true;
    model.receiveShadow = true;
    parent.add(model);
    return model;
  }
  const box = (w,h,d,mat,x,y,z,parent) => mesh(new T.BoxGeometry(w,h,d),mat,x,y,z,parent);
  const ball = (r,mat,x,y,z,parent) => mesh(new T.SphereGeometry(r,24,16),mat,x,y,z,parent);
  const tube = (rt,rb,h,mat,x,y,z,parent) => mesh(new T.CylinderGeometry(rt,rb,h,32),mat,x,y,z,parent);

  scene.add(new T.HemisphereLight("#fff2da", "#a57362", 2.1));
  const key = new T.DirectionalLight("#ffe4bd", 2.35);
  key.position.set(2, 7, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-7,right:7,top:6,bottom:-6,near:.3,far:20});
  key.shadow.normalBias = .028;
  scene.add(key);

  const floor = box(11,.15,7,dark,0,-.1,.4);
  for (let row = 0; row < 14; row += 1) {
    for (let col = 0; col < 7; col += 1) {
      const offset = row % 2 === 0 ? .12 : -.12;
      box(1.535,.02,.485,(row + col) % 5 === 0 ? honey : kraft,
        (col - 3) * 1.55 + offset,-.017,row * .49 - 2.85);
    }
  }
  box(11,3.9,.16,kraft,0,1.9,-3.1);
  box(.16,3.7,6.7,kraft,-5.48,1.8,.18);
  box(.16,3.7,6.7,kraft,5.48,1.8,.18);
  box(10.9,.12,.2,dark,0,.13,-2.97);
  for (const x of [-5.24,5.24]) box(.13,3.8,.16,dark,x,1.85,-2.93);
  box(10.9,.18,.25,honey,0,3.72,-2.92);
  for (const x of [-4.88,-2.5,0,2.5,4.88]) box(.12,.44,.28,dark,x,3.58,-2.92);
  const rug = tube(1.12,1.12,.025,pine,0,.003,1.77);
  rug.scale.z=.64;
  const trim = mesh(new T.TorusGeometry(.96,.025,8,60),red,0,.024,1.77);
  trim.rotation.x=-Math.PI/2;
  trim.scale.y=.65;
  makeWindow();
  makeLantern(-4.38);
  makeLantern(4.38);

  const stations = [
    { id:"cocoa", label:"Hot cocoa", x:-3.6 },
    { id:"candy", label:"Candy canes", x:-1.2 },
    { id:"ice", label:"Ice cream", x:1.2 },
    { id:"cookies", label:"Cookies", x:3.6 },
  ];
  const propTextures = new Map();
  const loader = new T.TextureLoader();
  const propGeometry = new T.PlaneGeometry(.43,.43);
  for (const {steps, dishes} of Object.values(game.recipes)) {
    for (const name of [...steps.map(step => step[2]), ...dishes]) {
      if (!["parcel","dough","cut-dough","bowl"].includes(name) && !propTextures.has(name)) {
        const image = loader.load(`assets/props/${name}.webp`);
        image.colorSpace = T.SRGBColorSpace;
        propTextures.set(name, new T.MeshBasicMaterial({
          map:image, transparent:true, alphaTest:.25, side:T.DoubleSide,
        }));
      }
    }
  }
  const ingredientObjects = [];
  for (const [stationIndex, spot] of stations.entries()) {
    const {x,id} = spot;
    box(2.18,.96,1.1,red,x,.49,-2.13);
    box(2.29,.15,1.23,honey,x,1.04,-2.13);
    box(2.20,.07,.065,dark,x,.97,-1.533);
    for (const offset of [-.54,.54]) {
      box(1.02,.70,.046,stationIndex === 2 ? pine : red,x + offset,.54,-1.55);
      ball(.045,gold,x+offset*.38,.68,-1.51).scale.y=.8;
    }
    // Each ingredient set sits on a raised shelf at the back of its counter.
    box(2.05,.12,.44,honey,x,1.32,-2.63);
    box(1.96,.045,.08,dark,x,1.25,-2.40);
    spot.ingredients = [...game.recipes[id].steps,game.parcel].map((step,index) => {
      const item = prop(step[2],x + (index-1.5)*.46,1.36,-2.60);
      item.userData.pick = {spot,index};
      ingredientObjects.push(item);
      return item;
    });
    spot.dish = new T.Group();
    spot.dish.position.set(x,1.12,-1.80);
    scene.add(spot.dish);
    const board = box(1.12,.045,.64,stationIndex % 2 ? pine : dark,x,1.136,-1.81);
    board.userData.prep = spot;
    const label = document.createElement("button");
    label.className = "room-marker";
    label.type = "button";
    label.textContent = spot.label;
    label.addEventListener("click", () => approach(spot));
    markers.append(label);
    spot.marker = label;
  }

  const ivy = new T.Group();
  scene.add(ivy);
  ivy.position.set(0,0,2);
  ivy.rotation.y=Math.PI;
  const body = new T.Group();
  ivy.add(body);
  ball(.405,cream,0,.56,0,body).scale.set(.85,1.02,.76);
  ball(.389,cream,0,1.127,.025,body).scale.set(1,.91,.94);
  const hat = new T.Group();
  hat.position.set(0,1.365,.022);
  hat.rotation.z=.13;
  body.add(hat);
  const capProfile = new T.SplineCurve([
    [0,-.014],[.373,-.014],[.377,.035],[.352,.13],[.292,.235],
    [.215,.326],[.122,.402],[.045,.45],[0,.458],
  ].map(([x,y])=>new T.Vector2(x,y)));
  mesh(new T.LatheGeometry(capProfile.getPoints(38),48),yarnRed,0,.003,0,hat).scale.z=.95;
  const hatBrim = mesh(new T.TorusGeometry(.365,.065,18,48),cream,0,.021,0,hat);
  hatBrim.rotation.x=Math.PI/2;
  hatBrim.scale.set(1,.94,1.04);
  ball(.108,cream,0,.465,0,hat).scale.set(1.03,.91,1);

  const neckWrap = mesh(new T.TorusGeometry(.27,.069,14,40),yarnRed,0,.873,.012,body);
  neckWrap.rotation.x=Math.PI/2;
  neckWrap.scale.set(1,.9,.76);
  const trimPath = new T.CatmullRomCurve3([
    v(-.26,.887,.07),v(-.21,.898,.174),v(-.105,.900,.241),
    v(.008,.875,.265),v(.132,.851,.255),v(.253,.848,.151),
  ]);
  mesh(new T.TubeGeometry(trimPath,24,.022,8,false),scarfCream,0,0,0,body);
  addScarfTail([
    v(.15,.87,.247),v(.21,.76,.286),v(.225,.64,.282),v(.213,.49,.248),v(.172,.32,.243),
  ],.096,8);
  addScarfTail([
    v(.10,.859,.259),v(.074,.778,.306),v(.016,.70,.323),v(-.040,.61,.322),v(-.104,.54,.309),
  ],.092,5);

  function addScarfTail(points,width,stripes) {
    const path = new T.CatmullRomCurve3(points);
    const positions = [];
    const uv = [];
    const groups = [];
    const segments = stripes * 4;
    for (let i=0;i<segments;i+=1) {
      const t=i/segments;
      const next=(i+1)/segments;
      const from=path.getPoint(t);
      const to=path.getPoint(next);
      const edges = [
        [from.x-width/2,from.y,from.z,0,t], [from.x+width/2,from.y-.026,from.z+.012,1,t],
        [to.x+width/2,to.y-.026,to.z+.012,1,next], [to.x-width/2,to.y,to.z,0,next],
      ];
      for (const index of [0,3,1,3,2,1]) {
        const [x,y,z,u,w]=edges[index];
        positions.push(x,y,z);
        uv.push(u*.31,w);
      }
      groups.push(i*6);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geometry.computeVertexNormals();
    for (const [index,start] of groups.entries()) geometry.addGroup(start,6,Math.floor(index/4)%2);
    mesh(geometry,[yarnRed,scarfCream],0,0,0,body);
    const end=path.getPoint(1);
    for(let j=0;j<4;j+=1) {
      const tassel=ball(.014,yarnRed,end.x + (j-1.5)*.023,end.y-.018-j*.006,end.z+.005,body);
      tassel.scale.y=1.85;
    }
  }

  for (const side of [-1,1]) {
    const x = side * .143;
    ball(.057,bead,x,1.155,.355,body).scale.set(1,1.05,.74);
    ball(.011,glint,x-.014,1.175,.394,body);
    const brow = new T.QuadraticBezierCurve3(
      v(x-.051,1.252,.343),v(x,1.290,.349),v(x+.052,1.253,.343),
    );
    mesh(new T.TubeGeometry(brow,10,.011,8),black,0,0,0,body);
  }
  for (const [y,z] of [[.43,.289],[.555,.314],[.68,.30]]) {
    ball(.039,bead,0,y,z,body).scale.z=.63;
  }
  const carrotProfile = [
    [0,0],[.044,0],[.047,.018],[.039,.038],[.028,.061],[.015,.080],[0,.087],
  ].map(([x,y])=>new T.Vector2(x,y));
  const carrot = mesh(new T.LatheGeometry(carrotProfile,24),orange,0,1.076,.361,body);
  carrot.rotation.x=Math.PI/2+.10;
  const feet = [-1,1].map(side => {
    const foot = ball(.155,cream,.16*side,.16,.059,body);
    foot.scale.set(.89,1.16,1.15);
    return foot;
  });
  const arms = [-1,1].map(side => {
    const pivot = new T.Group();
    pivot.position.set(.30*side,.74,.01);
    body.add(pivot);
    const mitten = ball(.119,cream,.097*side,-.184,.013,pivot);
    mitten.scale.set(.83,1.69,.84);
    mitten.rotation.z=side*.26;
    ball(.048,cream,.035*side,-.23,.067,pivot).scale.y=1.15;
    return pivot;
  });

  function makeWindow() {
    const position = [0,2.57,-2.99];
    const viewTexture = texture(ctx => {
      ctx.fillStyle="#28466f";
      ctx.fillRect(0,0,128,128);
      ctx.fillStyle="#f5e5ad";
      ctx.beginPath();ctx.arc(92,28,12,0,Math.PI*2);ctx.fill();
      for(let i=0;i<28;i+=1) ctx.fillRect((i*37)%128,(i*11)%87,2,2);
      ctx.fillStyle="#abcaee";
      ctx.beginPath();ctx.ellipse(66,124,81,28,0,0,Math.PI*2);ctx.fill();
      for(const [x,y] of [[29,61],[57,74],[96,58]]) {
        ctx.fillStyle="#436787";ctx.beginPath();
        ctx.moveTo(x,y);ctx.lineTo(x-19,y+47);ctx.lineTo(x+19,y+47);ctx.fill();
        ctx.fillStyle="#d9e5ee";ctx.beginPath();
        ctx.moveTo(x,y);ctx.lineTo(x-10,y+25);ctx.lineTo(x+10,y+25);ctx.fill();
      }
    });
    mesh(new T.CircleGeometry(.78,56),new T.MeshBasicMaterial({map:viewTexture}),...position);
    mesh(new T.TorusGeometry(.79,.095,12,60),pine,0,2.57,-2.94);
    box(1.55,.075,.08,pine,0,2.57,-2.92);
    box(.075,1.55,.08,pine,0,2.57,-2.92);
    box(1.82,.095,.34,honey,0,1.77,-2.86);
  }

  function makeLantern(x) {
    box(.31,.42,.32,shine,x,2.79,-2.79);
    box(.46,.08,.42,dark,x,2.54,-2.79);
    box(.43,.09,.39,dark,x,3.04,-2.79);
    for(const side of [-1,1]) box(.035,.47,.045,dark,x+.155*side,2.79,-2.59);
    box(.045,.27,.05,dark,x,3.20,-2.76);
    const light = new T.PointLight("#ffb85d",5.5,5);
    light.position.set(x,2.78,-2.5);
    scene.add(light);
  }

  function prop(name,x,y,z,parent=scene) {
    const group = new T.Group();
    group.position.set(x,y,z);
    parent.add(group);
    const art = propTextures.get(name);
    if (art) {
      const image = mesh(propGeometry,art,0,.205,0,group);
      image.castShadow = false;
      image.scale.x=1.14;
    } else if (name === "parcel") {
      box(.31,.21,.28,honey,0,.105,0,group);
      box(.32,.225,.044,red,0,.11,0,group);
      box(.046,.226,.29,red,0,.11,0,group);
    } else if (name === "bowl") {
      tube(.245,.16,.16,honey,0,.08,0,group);
      tube(.207,.197,.016,dark,0,.153,0,group);
    } else {
      ball(.22,dark,0,.04,0,group).scale.y=.23;
    }
    return group;
  }

  const keys = new Set();
  const destination = ivy.position.clone();
  const lookAt = v(0,1,-1.5);
  const cameraTarget = v(0,1,-1.5);
  const desired = v(0,5.65,8.7);
  const scratch = new T.Vector3();
  const ray = new T.Raycaster();
  const cursor = new T.Vector2();
  const reach = new T.Plane(new T.Vector3(0,1,0),-1.32);
  let approaching = null;
  let active = null;
  let holding = null;
  let cooking3D = null;
  let lastStep = "";
  let time = 0;
  let clock = performance.now();
  let lastWidth = 0;
  let lastHeight = 0;
  camera.position.copy(desired);

  const directions = new Map([
    ["w",[0,-1]], ["arrowup",[0,-1]], ["s",[0,1]], ["arrowdown",[0,1]],
    ["a",[-1,0]], ["arrowleft",[-1,0]], ["d",[1,0]], ["arrowright",[1,0]],
  ]);
  room.tabIndex = 0;
  room.setAttribute("aria-label","Walkable kitchen");
  document.addEventListener("keydown", event => {
    if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
    if (event.target instanceof HTMLElement && (event.target.matches("input,textarea,select") || event.target.isContentEditable)) return;
    const key = event.key.toLowerCase();
    if (key === "escape" && active && !cooking3D && !holding) leaveStation();
    if (key === "e" && !event.repeat) {
      if (active) useIngredient(game.current().step);
      else {
        const nearest = stations.reduce((best, spot) =>
          Math.abs(spot.x-ivy.position.x) < Math.abs(best.x-ivy.position.x) ? spot : best);
        if (ivy.position.z < .85) approach(nearest);
      }
    }
    if (!directions.has(key) || active) return;
    event.preventDefault();
    keys.add(key);
  });
  document.addEventListener("keyup", event => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => keys.clear());

  function approach(spot) {
    if (active || cooking3D || approaching === spot) return;
    keys.clear();
    approaching = spot;
    destination.set(spot.x,0,-1.13);
    title.textContent = spot.label;
    hint.textContent = "Ivy is walking to the shelf.";
  }

  function enterStation(spot) {
    active = spot;
    approaching = null;
    game.select(spot.id);
    ivy.rotation.y = Math.PI;
    lastStep = "";
    back.hidden = false;
    action.hidden = false;
    renderStage();
    action.focus({preventScroll:true});
  }

  function leaveStation() {
    active = null;
    lastStep = "";
    action.hidden = true;
    back.hidden = true;
    title.textContent = "Choose a recipe station";
    hint.textContent = "Click the floor to walk or use WASD or the arrow keys.";
    room.focus({preventScroll:true});
  }
  back.addEventListener("click",leaveStation);
  action.addEventListener("click",() => useIngredient(game.current().step));

  function renderStage() {
    if (!active) return;
    const {step, filled} = game.current();
    const recipe = game.recipes[active.id];
    const next = recipe.steps[step] ?? game.parcel;
    const key = `${active.id}/${step}/${filled}`;
    if (key === lastStep) return;
    lastStep = key;
    const dish = recipe.dishes[step];
    if (active.dish.userData.name !== dish) {
      active.dish.clear();
      prop(dish,0,.06,0,active.dish);
      active.dish.userData.name = dish;
    }
    title.textContent = recipe.name;
    hint.textContent = filled ? "All workshop requests for this treat are packed." : next[1];
    action.textContent = filled ? "Orders filled" : `Use ${next[0].toLowerCase()}`;
    action.disabled = filled;
  }

  function shoot(event) {
    const rect = canvas.getBoundingClientRect();
    cursor.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(cursor,camera);
  }

  function pickedIngredient() {
    const hits = ray.intersectObjects(ingredientObjects,true);
    for (const {object} of hits) {
      let picked = object;
      while (picked && !picked.userData.pick) picked = picked.parent;
      if (picked?.userData.pick) return picked;
    }
    return null;
  }

  canvas.addEventListener("pointerdown",event => {
    if (event.button !== 0 || !event.isPrimary || cooking3D || holding) return;
    shoot(event);
    const object = pickedIngredient();
    if (object && !active) {
      approach(object.userData.pick.spot);
      return;
    }
    if (!active) {
      const hit = ray.intersectObject(floor)[0];
      if (!hit) return;
      approaching = null;
      title.textContent = "Choose a recipe station";
      hint.textContent = "Click a station to walk over and cook.";
      destination.set(T.MathUtils.clamp(hit.point.x,-4.78,4.78),0,T.MathUtils.clamp(hit.point.z,-1.13,3.35));
      return;
    }
    if (!object || object.userData.pick.spot !== active || game.current().filled) return;
    if (object.userData.pick.index !== game.current().step) {
      hint.textContent = `Next up: ${(game.recipes[active.id].steps[game.current().step] ?? game.parcel)[0]}.`;
      return;
    }
    holding = { id:event.pointerId, object, origin:object.position.clone(), x:event.clientX, y:event.clientY, moved:false };
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });

  canvas.addEventListener("pointermove", event => {
    if (!holding) {
      shoot(event);
      canvas.style.cursor = pickedIngredient() ? "grab" : active ? "default" : "crosshair";
      return;
    }
    if (event.pointerId !== holding.id) return;
    holding.moved ||= Math.hypot(event.clientX-holding.x,event.clientY-holding.y) > 6;
    if (!holding.moved) return;
    shoot(event);
    const point = ray.ray.intersectPlane(reach,scratch);
    if (point) holding.object.position.set(
      T.MathUtils.clamp(point.x,active.x-1.1,active.x+1.1),1.31,
      T.MathUtils.clamp(point.z,-2.75,-1.55),
    );
  });

  function finishGrab(event, cancelled) {
    if (holding?.id !== event.pointerId) return;
    const {object,origin,moved} = holding;
    holding = null;
    canvas.style.cursor = "";
    const overBoard = Math.abs(object.position.x-active.x) < .76 && object.position.z > -2.25;
    if (cancelled || (moved && !overBoard)) {
      object.position.copy(origin);
      return;
    }
    useIngredient(object.userData.pick.index,origin);
  }
  canvas.addEventListener("pointerup",event=>finishGrab(event,false));
  canvas.addEventListener("pointercancel",event=>finishGrab(event,true));
  canvas.addEventListener("lostpointercapture",event=>finishGrab(event,true));

  async function useIngredient(index,origin) {
    if (!active || cooking3D || holding || game.current().filled || index !== game.current().step) return;
    const object = active.ingredients[index];
    const effect = (game.recipes[active.id].steps[index] ?? game.parcel)[3];
    cooking3D = {object,origin:origin ?? object.position.clone(),start:object.position.clone(),effect,time:0};
    action.disabled = true;
    back.disabled = true;
    try {
      const wait = reducedMotion.matches ? Promise.resolve() : new Promise(resolve => setTimeout(resolve,760));
      await Promise.all([game.use(index),wait]);
    } finally {
      object.position.copy(cooking3D.origin);
      object.rotation.z = 0;
      cooking3D = null;
      back.disabled = false;
      lastStep = "";
      renderStage();
    }
  }

  function move(dt) {
    if (active) return 0;
    if (keys.size) {
      let x=0;
      let z=0;
      for (const key of keys) {
        const [dx,dz] = directions.get(key);
        x+=dx;z+=dz;
      }
      approaching = null;
      destination.copy(ivy.position);
      const length = Math.hypot(x,z);
      if (length > 0) destination.add(v(x/length*2.7*dt,0,z/length*2.7*dt));
      destination.x=T.MathUtils.clamp(destination.x,-4.78,4.78);
      destination.z=T.MathUtils.clamp(destination.z,-1.13,3.35);
    }
    scratch.subVectors(destination,ivy.position);
    const distance=scratch.length();
    if (distance>.008) {
      const direction=Math.atan2(scratch.x,scratch.z);
      const turn=Math.atan2(Math.sin(direction-ivy.rotation.y),Math.cos(direction-ivy.rotation.y));
      ivy.rotation.y+=turn*Math.min(1,dt*10);
      ivy.position.addScaledVector(scratch,Math.min(1,2.8*dt/distance));
    } else if (approaching) enterStation(approaching);
    return distance>.008?1:0;
  }

  const rightLocal = new T.Vector3();
  const down = v(0,-1,0);
  function pose(walking) {
    const stride = reducedMotion.matches ? 0 : Math.sin(time*12)*walking;
    body.position.y=Math.abs(stride)*.035;
    for (const [i,foot] of feet.entries()) {
      const sign = i ? 1 : -1;
      foot.position.z=.065+stride*.10*sign;
      foot.position.y=.16+Math.max(0,stride*sign)*.063;
      arms[i].rotation.set(stride*.27*sign,0,0);
      arms[i].scale.y=1;
    }
    if (holding?.moved || cooking3D) {
      const item = holding?.object ?? cooking3D.object;
      ivy.updateMatrixWorld(true);
      rightLocal.copy(item.position).add(v(0,.14,0));
      body.worldToLocal(rightLocal);
      rightLocal.sub(arms[0].position);
      arms[0].scale.y=T.MathUtils.clamp(rightLocal.length()/.42,1,2.25);
      rightLocal.normalize();
      arms[0].quaternion.setFromUnitVectors(down,rightLocal);
    }
  }

  function animateIngredient(dt) {
    if (!cooking3D || reducedMotion.matches) return;
    const {object,start,effect} = cooking3D;
    cooking3D.time+=dt;
    const p=Math.min(cooking3D.time/.72,1);
    const blend=Math.min(1,p/.42);
    object.position.lerpVectors(start,v(active.x,1.39,-1.8),blend);
    object.position.y+=Math.sin(blend*Math.PI)*.28;
    const work=Math.max(0,(p-.42)/.58);
    if (effect === "roll" || effect === "stir") object.position.x+=Math.sin(work*Math.PI*4)*.19;
    if (effect === "sprinkle" || effect === "pour") object.position.y+=Math.sin(work*Math.PI)*.22;
    if (effect === "scoop" || effect === "press") object.position.y-=Math.sin(work*Math.PI)*.14;
    if (effect === "pack") object.position.y+=Math.pow(work,2)*.46;
    object.rotation.z=effect==="pour"?-Math.sin(work*Math.PI)*1.25:Math.sin(work*Math.PI*2)*.37;
  }

  function frame(now) {
    const dt=Math.min((now-clock)/1000,.05);
    clock=now;
    time+=dt;
    const walking=move(dt);
    animateIngredient(dt);
    pose(walking);
    renderStage();

    const width=viewport.clientWidth;
    const height=viewport.clientHeight;
    if (width && height && (width!==lastWidth || height!==lastHeight)) {
      lastWidth=width;
      lastHeight=height;
      camera.aspect=width/height;
      camera.fov=camera.aspect<1 ? 54 : 41;
      camera.updateProjectionMatrix();
      renderer.setSize(width,height,false);
    }
    if (active) {
      desired.set(active.x+1.84,2.76,.54);
      cameraTarget.set(active.x-.11,1.12,-1.74);
    } else {
      desired.set(ivy.position.x*.36+.76,5.65,8.25+ivy.position.z*.20);
      cameraTarget.set(ivy.position.x*.28,.80,-.70+ivy.position.z*.30);
    }
    const follow=reducedMotion.matches?1:1-Math.exp(-dt*5);
    camera.position.lerp(desired,follow);
    lookAt.lerp(cameraTarget,follow);
    camera.lookAt(lookAt);
    camera.updateMatrixWorld();
    for (const spot of stations) {
      spot.marker.hidden=Boolean(active);
      if (active) continue;
      scratch.set(spot.x,1.97,-2.55).project(camera);
      spot.marker.style.left=`${(scratch.x+1)*width/2}px`;
      spot.marker.style.top=`${(1-scratch.y)*height/2}px`;
    }
    renderer.render(scene,camera);
    requestAnimationFrame(frame);
  }

  room.hidden=false;
  room.parentElement.classList.add("room-ready");
  requestAnimationFrame(frame);
}

function texture(draw) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  draw(canvas.getContext("2d"));
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return texture;
}
