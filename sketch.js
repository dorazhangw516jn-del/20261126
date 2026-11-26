let bgImage; // 儲存背景圖片 bg/3.png
let bgOffsetX = 0; // 記錄背景水平捲動偏移量（負值代表背景往左移動）
let characterSprite; // 儲存角色一的精靈圖
let walkSprite; // 儲存角色一的走路精靈圖
let magicSprite; // 儲存角色一的施法精靈圖
let magicEffectSprite; // 儲存角色一的魔法特效精靈圖

let char2StopSprite; // 儲存角色二的待機精靈圖 (2/stop/stop c.png)
let char2ActionSprite; // 儲存角色二的互動精靈圖 (2/action/action c.png)

let characterX; // 儲存角色一目前的水平中心位置
let isWalking = false; // 記錄角色是否已切換為走路動畫
let facingDirection = 1; // 記錄角色朝向（1 為右，-1 為左）
let isCasting = false; // 記錄角色是否正在播放施法動畫
let magicStartFrame = 0; // 記錄施法動畫開始時的畫面計數
let magicDirection = 1; // 記錄施法時鎖定的方向
let spaceIsDown = false; // 記錄空白鍵是否已按住以避免重複觸發
let activeEffects = []; // 儲存目前畫面上飛行中的魔法特效

// === 數學問答與回饋特效變數 ===
let wasNearChar2 = false; // 記錄上一幀是否已接近角色二，用於進入時出題
let currentQuiz = null; // 儲存目前題目 { question, options, answerIndex }
let quizButtons = []; // 儲存四個選項按鈕的座標與尺寸
let selectedOptionIndex = -1; // 記錄學習者點選的選項索引
let quizFeedbackState = null; // "correct" | "wrong" | null
let feedbackEndTime = 0; // 特效結束時間戳記（millis）
let fireworks = []; // 儲存煙火粒子陣列
let lastFireworkLaunchTime = 0; // 記錄上次發射煙火的時間

const frameCountInSprite = 10; // 設定精靈圖包含的影格數
const frameWidth = 139.5; // 設定每個影格的寬度（1395 除以 10）
const frameHeight = 196; // 設定每個影格的高度
const walkFrameCount = 9; // 設定走路精靈圖包含的影格數
const walkFrameWidth = 1246 / walkFrameCount; // 計算走路動畫每格的寬度
const walkFrameHeight = 198; // 設定走路動畫每格的高度
const magicFrameCount = 4; // 設定施法精靈圖包含的影格數
const magicFrameWidth = 1039 / magicFrameCount; // 計算施法動畫每格的寬度
const magicFrameHeight = 146; // 設定施法動畫每格的高度
const effectFrameCount = 5; // 設定魔法特效精靈圖包含的影格數
const effectFrameWidth = 740 / effectFrameCount; // 計算魔法特效每格的寬度
const effectFrameHeight = 19; // 設定魔法特效每格的高度
const framesPerStep = 8; // 設定動畫每隔幾個畫面更新一格

// 角色二精靈圖參數設定
const char2StopFrameCount = 8; // 待機精靈圖影格數
const char2StopTotalWidth = 699; // 待機精靈圖全寬
const char2StopFrameWidth = char2StopTotalWidth / char2StopFrameCount; // 待機單格寬度
const char2StopFrameHeight = 190; // 待機單格高度

const char2ActionFrameCount = 14; // 動作精靈圖影格數
const char2ActionTotalWidth = 1871; // 動作精靈圖全寬
const char2ActionFrameWidth = char2ActionTotalWidth / char2ActionFrameCount; // 動作單格寬度
const char2ActionFrameHeight = 177; // 動作單格高度

const char2TriggerDistance = 180; // 角色一接近角色二的觸發距離

function preload() {
  bgImage = loadImage("bg/3.png");
  characterSprite = loadImage("1/stop/stop.png");
  walkSprite = loadImage("1/walk/walk.png");
  magicSprite = loadImage("1/magic/magic.png");
  magicEffectSprite = loadImage("1/magic_effect/magic_effect.png");

  char2StopSprite = loadImage("2/stop/stop c.png");
  char2ActionSprite = loadImage("2/action/action c.png");
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  imageMode(CENTER);
  characterX = (width * 2) / 3;
  frameRate(60);
}

function draw() {
  background("#87CEEB");

  const bgAspect = bgImage && bgImage.height > 0 ? bgImage.width / bgImage.height : 1;
  const singleBgWidth = max(width, height * bgAspect);
  const singleBgHeight = height;

  const minBgOffset = width - singleBgWidth * 2;
  const maxBgOffset = singleBgWidth;
  const anchorX = (width * 2) / 3;

  const movingRight = keyIsDown(RIGHT_ARROW);
  const movingLeft = keyIsDown(LEFT_ARROW);
  isWalking = movingRight || movingLeft;
  const movementStep = constrain(width * 0.004, 2, 8);

  const characterScale = (height / 3) / frameHeight;
  const characterWidth = frameWidth * characterScale;
  const characterHeight = height / 3;

  if (movingRight) {
    isWalking = true;
    facingDirection = 1;
    if (characterX < anchorX) {
      characterX = min(anchorX, characterX + movementStep);
    } else if (bgOffsetX > minBgOffset) {
      bgOffsetX = max(minBgOffset, bgOffsetX - movementStep);
    } else {
      characterX += movementStep;
    }
  } else if (movingLeft) {
    isWalking = true;
    facingDirection = -1;
    if (characterX > anchorX) {
      characterX = max(anchorX, characterX - movementStep);
    } else if (bgOffsetX < maxBgOffset) {
      bgOffsetX = min(maxBgOffset, bgOffsetX + movementStep);
    } else {
      characterX -= movementStep;
    }
  }

  characterX = constrain(characterX, characterWidth / 2, width - characterWidth / 2);

  // 繪製三張左右串接的背景圖片
  if (bgImage) {
    push();
    imageMode(CORNER);
    for (let i = -1; i <= 1; i++) {
      const drawX = bgOffsetX + i * singleBgWidth;
      image(bgImage, drawX, 0, singleBgWidth, singleBgHeight);
    }
    pop();
  }

  // 計算角色二位置：最左邊背景圖 (i = -1) 的水平中心點
  const leftmostBgLeftX = bgOffsetX - singleBgWidth;
  const char2X = leftmostBgLeftX + singleBgWidth / 2;

  // 判斷角色一是否接近角色二，以及角色一是否在角色二左邊
  const distanceToChar2 = abs(characterX - char2X);
  const isChar1NearChar2 = distanceToChar2 < char2TriggerDistance;
  const char2FacingDirection = characterX < char2X ? -1 : 1;

  // 角色一剛接近角色二時產生一題新的數學加法選擇題
  if (isChar1NearChar2 && !wasNearChar2) {
    generateAdditionQuiz();
  } else if (!isChar1NearChar2) {
    currentQuiz = null;
    quizButtons = [];
  }
  wasNearChar2 = isChar1NearChar2;

  // 繪製角色二
  const char2ActiveSprite = isChar1NearChar2 ? char2ActionSprite : char2StopSprite;
  const char2ActiveFrameCount = isChar1NearChar2 ? char2ActionFrameCount : char2StopFrameCount;
  const char2ActiveFrameWidth = isChar1NearChar2 ? char2ActionFrameWidth : char2StopFrameWidth;
  const char2ActiveFrameHeight = isChar1NearChar2 ? char2ActionFrameHeight : char2StopFrameHeight;

  if (char2ActiveSprite) {
    const char2FrameIndex = floor(frameCount / framesPerStep) % char2ActiveFrameCount;
    const char2SourceX = char2FrameIndex * char2ActiveFrameWidth;
    const char2DrawWidth = char2ActiveFrameWidth * characterScale;
    const char2DrawHeight = char2ActiveFrameHeight * characterScale;
    const char2Y = height - char2DrawHeight / 2;

    push();
    translate(char2X, char2Y);
    scale(char2FacingDirection, 1);
    image(
      char2ActiveSprite,
      0,
      0,
      char2DrawWidth,
      char2DrawHeight,
      char2SourceX,
      0,
      char2ActiveFrameWidth,
      char2ActiveFrameHeight
    );
    pop();
  }

  // 施法與角色一繪製
  if (isCasting && frameCount - magicStartFrame >= magicFrameCount * framesPerStep) {
    isCasting = false;
    activeEffects.push({
      x: characterX + magicDirection * characterWidth / 2,
      y: height - characterHeight * 0.58,
      direction: magicDirection
    });
  }

  const activeSprite = isCasting ? magicSprite : isWalking ? walkSprite : characterSprite;
  const activeFrameCount = isCasting ? magicFrameCount : isWalking ? walkFrameCount : frameCountInSprite;
  const activeFrameWidth = isCasting ? magicFrameWidth : isWalking ? walkFrameWidth : frameWidth;
  const activeFrameHeight = isCasting ? magicFrameHeight : isWalking ? walkFrameHeight : frameHeight;
  const elapsedMagicFrames = frameCount - magicStartFrame;
  const frameIndex = isCasting ? floor(elapsedMagicFrames / framesPerStep) : floor(frameCount / framesPerStep) % activeFrameCount;
  const sourceX = frameIndex * activeFrameWidth;
  const activeWidth = activeFrameWidth * characterScale;
  const activeHeight = activeFrameHeight * characterScale;
  const characterY = height - activeHeight / 2;

  push();
  translate(characterX, characterY);
  scale(isCasting ? magicDirection : facingDirection, 1);
  image(activeSprite, 0, 0, activeWidth, activeHeight, sourceX, 0, activeFrameWidth, activeFrameHeight);
  pop();

  // 繪製飛行中的魔法特效
  const effectScale = characterScale;
  const effectWidth = effectFrameWidth * effectScale;
  const effectHeight = effectFrameHeight * effectScale;
  const effectSpeed = max(6, width * 0.008);
  for (let effectIndex = activeEffects.length - 1; effectIndex >= 0; effectIndex--) {
    const effect = activeEffects[effectIndex];
    effect.x += effect.direction * effectSpeed;
    if (effect.x > width || effect.x < 0) {
      activeEffects.splice(effectIndex, 1);
      continue;
    }
    const effectFrameIndex = floor(frameCount / framesPerStep) % effectFrameCount;
    push();
    translate(effect.x, effect.y);
    scale(effect.direction, 1);
    image(magicEffectSprite, 0, 0, effectWidth, effectHeight, effectFrameIndex * effectFrameWidth, 0, effectFrameWidth, effectFrameHeight);
    pop();
  }

  // 當角色一接近角色二時，顯示上方透明度 90 的黃色數學選擇題方框
  if (isChar1NearChar2 && currentQuiz) {
    drawQuizBox();
  }

  // 繪製答對（三秒煙火）或答錯（三秒閃電）特效
  drawFeedbackEffects();
}

// === 產生一題加法選擇題 ===
function generateAdditionQuiz() {
  const numA = floor(random(1, 50));
  const numB = floor(random(1, 50));
  const correctSum = numA + numB;

  const optionsSet = new Set([correctSum]);
  while (optionsSet.size < 4) {
    const offset = floor(random(-10, 11));
    const candidate = correctSum + offset;
    if (candidate > 0 && candidate !== correctSum) {
      optionsSet.add(candidate);
    }
  }

  const options = shuffle(Array.from(optionsSet));
  const answerIndex = options.indexOf(correctSum);

  currentQuiz = {
    question: `${numA} + ${numB} = ?`,
    options: options,
    answerIndex: answerIndex
  };
  selectedOptionIndex = -1;
}

// === 繪製上方黃色問答方框與四個選項按鈕 ===
function drawQuizBox() {
  const boxW = width / 3;
  const boxH = height / 2;
  const boxX = width / 2 - boxW / 2; // 水平置中對準畫布中間
  const boxY = 16; // 靠近畫布上方

  push();
  rectMode(CORNER);

  // 透明度 90（0~255 範圍）的黃色方框
  fill(255, 235, 59, 90);
  stroke(255, 200, 0, 200);
  strokeWeight(3);
  rect(boxX, boxY, boxW, boxH, 16);

  // 題目文字
  fill(30);
  noStroke();
  textAlign(CENTER, CENTER);
  const titleSize = constrain(min(boxW * 0.11, boxH * 0.13), 18, 40);
  textSize(titleSize);
  textStyle(BOLD);
  text(currentQuiz.question, boxX + boxW / 2, boxY + boxH * 0.22);

  // 計算四個選項按鈕位置（2x2 網格排列）
  quizButtons = [];
  const labels = ["A", "B", "C", "D"];
  const btnCols = 2;
  const btnRows = 2;
  const paddingX = boxW * 0.08;
  const gapX = boxW * 0.06;
  const gapY = boxH * 0.06;
  const areaTop = boxY + boxH * 0.38;
  const areaHeight = boxH * 0.54;
  const btnW = (boxW - paddingX * 2 - gapX) / btnCols;
  const btnH = (areaHeight - gapY) / btnRows;
  const btnTextSize = constrain(min(btnW * 0.18, btnH * 0.35), 14, 28);

  for (let i = 0; i < 4; i++) {
    const col = i % btnCols;
    const row = floor(i / btnCols);
    const bx = boxX + paddingX + col * (btnW + gapX);
    const by = areaTop + row * (btnH + gapY);

    quizButtons.push({ x: bx, y: by, w: btnW, h: btnH, index: i });

    const isHovered =
      mouseX >= bx && mouseX <= bx + btnW && mouseY >= by && mouseY <= by + btnH;

    // 按鈕底色依作答狀態與滑鼠懸停變化
    if (selectedOptionIndex === i) {
      if (i === currentQuiz.answerIndex) {
        fill(76, 175, 80, 235); // 答對綠色
      } else {
        fill(244, 67, 54, 235); // 答錯紅色
      }
    } else if (isHovered) {
      fill(255, 255, 255, 245);
    } else {
      fill(255, 255, 255, 205);
    }

    stroke(80);
    strokeWeight(2);
    rect(bx, by, btnW, btnH, 10);

    fill(selectedOptionIndex === i ? 255 : 20);
    noStroke();
    textSize(btnTextSize);
    text(`${labels[i]}. ${currentQuiz.options[i]}`, bx + btnW / 2, by + btnH / 2);
  }
  pop();
}

// === 處理滑鼠點擊選項按鈕 ===
function mousePressed() {
  if (!currentQuiz || quizButtons.length === 0) return;

  for (const btn of quizButtons) {
    if (
      mouseX >= btn.x &&
      mouseX <= btn.x + btn.w &&
      mouseY >= btn.y &&
      mouseY <= btn.y + btn.h
    ) {
      selectedOptionIndex = btn.index;
      if (btn.index === currentQuiz.answerIndex) {
        // 答對：啟動三秒煙火特效
        quizFeedbackState = "correct";
        feedbackEndTime = millis() + 3000;
        fireworks = [];
        lastFireworkLaunchTime = 0;
      } else {
        // 答錯：啟動三秒閃電特效
        quizFeedbackState = "wrong";
        feedbackEndTime = millis() + 3000;
      }
      break;
    }
  }
}

// === 繪製三秒煙火或三秒閃電特效 ===
function drawFeedbackEffects() {
  const now = millis();
  const isActive = quizFeedbackState !== null && now < feedbackEndTime;

  if (!isActive && quizFeedbackState !== null) {
    // 三秒結束後清除狀態，若答對則自動換下一題方便繼續練習
    if (quizFeedbackState === "correct" && wasNearChar2) {
      generateAdditionQuiz();
    }
    quizFeedbackState = null;
  }

  // 1. 煙火特效（答對時持續發射 3 秒，並讓已發射的粒子完整消散）
  if (quizFeedbackState === "correct" && isActive) {
    if (now - lastFireworkLaunchTime > 320) {
      launchFirework(random(width * 0.15, width * 0.85), random(height * 0.15, height * 0.55));
      lastFireworkLaunchTime = now;
    }
  }

  if (fireworks.length > 0) {
    push();
    for (let i = fireworks.length - 1; i >= 0; i--) {
      const p = fireworks[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // 重力下墜
      p.alpha -= 4;

      if (p.alpha <= 0) {
        fireworks.splice(i, 1);
        continue;
      }

      noStroke();
      fill(p.r, p.g, p.b, p.alpha);
      circle(p.x, p.y, p.size);
    }
    pop();
  }

  // 2. 閃電特效（答錯時持續 3 秒）
  if (quizFeedbackState === "wrong" && isActive) {
    push();
    // 偶發全畫面微閃白光營造雷擊感
    if (random() < 0.25) {
      noStroke();
      fill(255, 255, 255, random(40, 110));
      rectMode(CORNER);
      rect(0, 0, width, height);
    }

    // 每隔幾幀產生多道鋸齒閃電
    const boltCount = floor(random(1, 4));
    for (let b = 0; b < boltCount; b++) {
      let lx = random(width * 0.1, width * 0.9);
      let ly = 0;
      const targetY = random(height * 0.55, height * 0.95);
      const segments = 14;
      const stepY = targetY / segments;

      // 外層藍紫色電弧光暈
      stroke(140, 200, 255, 160);
      strokeWeight(8);
      noFill();
      beginShape();
      vertex(lx, ly);
      const points = [{ x: lx, y: ly }];
      for (let s = 1; s <= segments; s++) {
        lx += random(-35, 35);
        ly += stepY;
        vertex(lx, ly);
        points.push({ x: lx, y: ly });
      }
      endShape();

      // 內層高亮度白黃閃電核心
      stroke(255, 255, 230, 240);
      strokeWeight(3);
      beginShape();
      for (const pt of points) {
        vertex(pt.x, pt.y);
      }
      endShape();
    }
    pop();
  }
}

function launchFirework(cx, cy) {
  const baseR = random(120, 255);
  const baseG = random(120, 255);
  const baseB = random(120, 255);
  const particleCount = 48;

  for (let i = 0; i < particleCount; i++) {
    const angle = (TWO_PI * i) / particleCount + random(-0.08, 0.08);
    const speed = random(2, 7.5);
    fireworks.push({
      x: cx,
      y: cy,
      vx: cos(angle) * speed,
      vy: sin(angle) * speed,
      r: constrain(baseR + random(-40, 40), 0, 255),
      g: constrain(baseG + random(-40, 40), 0, 255),
      b: constrain(baseB + random(-40, 40), 0, 255),
      alpha: 255,
      size: random(4, 8)
    });
  }
}

function keyPressed() {
  if (keyCode === RIGHT_ARROW) {
    isWalking = true;
    facingDirection = 1;
    return false;
  }
  if (keyCode === LEFT_ARROW) {
    isWalking = true;
    facingDirection = -1;
    return false;
  }
  if (keyCode === 32) {
    if (!spaceIsDown && !isCasting) {
      isCasting = true;
      magicStartFrame = frameCount;
      magicDirection = facingDirection;
    }
    spaceIsDown = true;
    return false;
  }
}

function keyReleased() {
  if (keyCode === 32) {
    spaceIsDown = false;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  characterX = constrain(characterX, 1, width - 1);
}