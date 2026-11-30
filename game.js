(() => {
  "use strict";

  const svg = document.getElementById("game");
  const SVG_NS = "http://www.w3.org/2000/svg";

  // SVG — самостоятельная сцена 900 × 600. Игровая логика и координаты
  // персонажа остаются прежними.
  let sceneLayer = svg.querySelector("#scene");
  let playerLayer = svg.querySelector("#player-layer");

  if (!sceneLayer) {
    sceneLayer = document.createElementNS(SVG_NS, "g");
    sceneLayer.setAttribute("id", "scene");
    svg.appendChild(sceneLayer);
  }

  if (!playerLayer) {
    playerLayer = document.createElementNS(SVG_NS, "g");
    playerLayer.setAttribute("id", "player");
    svg.appendChild(playerLayer);
  }

  const svgEl = (tag, attrs = {}, parent = sceneLayer) => {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) {
        node.setAttribute(key, String(value));
      }
    }
    parent.appendChild(node);
    return node;
  };

  const addText = (parent, value, x, y, attrs = {}) => {
    const node = svgEl("text", {
      x, y,
      "text-anchor": "middle",
      "dominant-baseline": "alphabetic",
      ...attrs
    }, parent);
    node.textContent = value;
    return node;
  };

  const addLine = (parent, x1, y1, x2, y2, attrs = {}) =>
    svgEl("line", { x1, y1, x2, y2, ...attrs }, parent);

  function installSvgDefinitions() {
    let defs = svg.querySelector("defs");
    if (!defs) {
      defs = document.createElementNS(SVG_NS, "defs");
      svg.insertBefore(defs, svg.firstChild);
    }
    defs.innerHTML = `
      <linearGradient id="wallGradient" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#f4d9a9"/>
  <stop offset="1" stop-color="#dfa85f"/>
</linearGradient>

<linearGradient id="floorGradient" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#b4a797"/>
  <stop offset="1" stop-color="#8b8175"/>
</linearGradient>

<linearGradient id="windowGradient" x1="0" y1="0" x2="1" y2="1">
  <stop offset="0" stop-color="#fff8df"/>
  <stop offset="1" stop-color="#f5dfae"/>
</linearGradient>

<linearGradient id="columnGradient" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#d4a36b"/>
  <stop offset=".5" stop-color="#f5dfbd"/>
  <stop offset="1" stop-color="#d4a36b"/>
</linearGradient>

<linearGradient id="mirrorGradient" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#a4c2c0"/>
  <stop offset=".5" stop-color="#e4f2e9"/>
  <stop offset="1" stop-color="#a4c2c0"/>
</linearGradient>

<linearGradient id="woodGradient" x1="0" y1="0" x2="1" y2="0">
  <stop offset="0" stop-color="#805438"/>
  <stop offset=".5" stop-color="#b17b4e"/>
  <stop offset="1" stop-color="#805438"/>
</linearGradient>

<radialGradient id="torchGlow">
  <stop offset="0" stop-color="#ffe7a3" stop-opacity="0.65"/>
  <stop offset="1" stop-color="#ffe7a3" stop-opacity="0"/>
</radialGradient>
    `;
  }

  installSvgDefinitions();

  const $ = id => document.getElementById(id);

const ui = {
  location: $("location"),
  route: $("route"),
  progress: $("progress"),
  hint: $("hint"),
  welcome: $("welcome"),
  questionWindow: $("questionWindow"),
  questionFaculty: $("questionFaculty"),
  questionTitle: $("questionTitle"),
  questionText: $("questionText"),
  answers: $("answers"),
  feedback: $("feedback"),
  finishWindow: $("finishWindow"),
  returnButton: $("returnButton")   // ← было back-to-hall
};

// ========================================
// КНОПКА ВОЗВРАТА В ГЛАВНЫЙ ХОЛЛ
// ========================================

ui.backButton = document.createElement("button");
ui.backButton.id = "backButton";
ui.backButton.textContent = "← В главный холл";

ui.backButton.style.cssText = `
  position: fixed;
  top: 16px;
  right: 16px;
  z-index: 2000;

  padding: 12px 20px;
  border: 2px solid #d6b16e;
  border-radius: 12px;

  background: #8c3b32;
  color: #fff5df;

  font-family: Georgia, serif;
  font-size: 16px;
  font-weight: bold;

  cursor: pointer;
  box-shadow: 0 4px 12px rgba(0,0,0,.25);

  transition:
    background .2s,
    transform .2s,
    opacity .2s;
`;

document.body.appendChild(ui.backButton);

ui.backButton.addEventListener("mouseenter", () => {
  ui.backButton.style.background = "#a34b3f";
  ui.backButton.style.transform = "translateY(-2px)";
});

ui.backButton.addEventListener("mouseleave", () => {
  ui.backButton.style.background = "#8c3b32";
  ui.backButton.style.transform = "translateY(0)";
});

ui.backButton.addEventListener("click", returnToHall);


  // ========================================
  // 1. ДАННЫЕ ФАКУЛЬТЕТОВ И ИСПЫТАНИЙ
  // ========================================

  const faculties = {
    philology: {
      title: "Факультет теоретической и прикладной филологии",
      short: "Филология",
      door: "ФИЛОЛОГИЯ",
      color: "#789c91",

      rooms: [
        "Кабинет лексики",
        "Морфологическая мастерская",
        "Лаборатория текста"
      ],

      tasks: [
        {
          type: "wordSearch",
          title: "Тайна буквенного квадрата",
          question: "Найди пять спрятанных слов. Сначала нажми на первую букву слова, затем на последнюю.",
          words: ["ЯЗЫК", "ТЕКСТ", "ФОРМА", "СУФФИКС", "КОРЕНЬ"],
          grid: [
            ["Я", "З", "Т", "Е", "К", "С", "Т", "Е"],
            ["З", "Е", "К", "О", "Т", "А", "Р", "С"],
            ["Ы", "О", "Ф", "М", "А", "Л", "Ь", "У"],
            ["К", "У", "И", "О", "Т", "К", "Й", "Ф"],
            ["К", "О", "Р", "Е", "Р", "Ь", "И", "Ф"],
            ["А", "Б", "В", "Г", "Д", "М", "Ж", "И"],
            ["К", "О", "Р", "Е", "Н", "Ь", "А", "К"],
            ["Ф", "Х", "Ц", "Ч", "Ш", "Щ", "Э", "С"]
          ]
        },
        {
          type: "textInput",
          title: "Восстанови понятие",
          question: "Как называются слова, близкие по значению, но различающиеся звучанием и написанием?",
          answer: ["синонимы"],
          explanation: "Синонимы — слова, близкие или тождественные по значению."
        },
        {
          type: "editText",
          title: "Редакторская проверка",
          question: "В предложении допущена грамматическая ошибка. Исправь выделенное слово и введи правильную форму:\n\n«Студенты изучали интересные языковые явление».\n\nКакую словоформу нужно заменить и на какую?",
          answer: ["явления"],
          explanation: "Существительное должно стоять во множественном числе в форме именительного падежа: «явления»."
        }
      ]
    },

    journalism: {
      title: "Высшая школа журналистики и медиапроизводства",
      short: "Журналистика",
      door: "ЖУРНАЛИСТИКА",
      color: "#b28a62",

      rooms: [
        "Редакция новостей",
        "Мастерская заголовков",
        "Медиалаборатория"
      ],

      tasks: [
  {
    type: "choice",
    title: "Девиз журнала",
    question: "У этого российского журнала 18 века был девиз: «Они работают, а вы их труд ядите».",
    options: [
      "Северная пчела",
      "Всякая всячина",
      "Заволжский муравей",
      "Трутень"
    ],
    correct: 3,
    explanation: "Переходи в другую аудиторию"
  },

  {
  type: "textInput",
  title: "Впиши нужное слово",
  question: "Впиши нужные слова в правильной форме через пробел:\n\n«___ – разновидность разговора, беседы между двумя и более людьми, при которой журналист задает ___ своему собеседнику и получает от него ___.»\n\nВведи три слова по порядку пропусков через пробел.",
  answer: [
    "интервью вопросы ответы",
    "интервью вопрос ответ"
  ],
  explanation: "Переходи в последнюю аудиторию."
},

  {
    type: "wordSearch",
    title: "Тайна журналистского квадрата",
    question: "Найди шесть спрятанных слов. Слова могут располагаться по горизонтали, вертикали и диагонали. Сначала нажми на первую букву слова, затем на последнюю.",
    words: ["РЕПОРТАЖ", "РЕЦЕНЗИЯ", "СТАТЬЯ", "ОЧЕРК", "ЭССЕ"],
    grid: [
      ["Р", "С", "Т", "А", "Т", "Ь", "Я", "Ф"],
      ["Р", "Е", "Ц", "Е", "Н", "З", "И", "Я"],
      ["Ц", "И", "П", "Т", "Е", "Р", "И", "Л"],
      ["У", "С", "Л", "О", "М", "Е", "У", "К"],
      ["Н", "О", "Ч", "Е", "Р", "К", "О", "Е"],
      ["З", "И", "О", "П", "Е", "Т", "К", "Т"],
      ["И", "М", "К", "О", "М", "М", "А", "О"],
      ["Я", "Э", "С", "С", "Е", "Н", "А", "Ж"]
    ],
    explanation: "Задание выполнено!"
  }
]
},

    languages: {
      title: "Факультет иностранных языков",
      short: "Иностранные языки",
      door: "ИНОСТРАННЫЕ ЯЗЫКИ",
      color: "#8198bd",

      rooms: [
        "Кабинет языковых открытий",
        "Лингвистическая гостиная",
        "Зал переводчиков"
      ],

      tasks: [
  {
    type: "sentenceOrder",
    title: "Собери французскую пословицу",
    question: "Составь предложение из перепутанных слов.",
    words: ["guerre", "à", "la", "à", "guerre", "comme", "la"],
    answer: ["à", "la", "guerre", "comme", "à", "la", "guerre"],
    explanation: "Так говорят, когда нужно принимать условия, которые нельзя изменить. Переходи в следующую аудиторию"
  },
 {
  type: "wordSearch",
  title: "가족 — Семья",
  question:
    "Найди шесть слов по теме «Семья»: три — по горизонтали и три — по вертикали. Ориентируйся на то, как выглядят слоговые блоки. Сначала нажми на первый символ, затем на последний.",
  words: ["아들", "언니", "가족", "어머니", "아버지", "누나"],
  grid: [
    ["모", "너", "다", "휴", "보", "씨", "어", "장"],
    ["으", "아", "들", "버", "요", "지", "머", "니"],
    ["토", "가", "페", "묘", "바", "서", "니", "아"],
    ["아", "해", "루", "언", "니", "모", "다", "족"],
    ["버", "어", "너", "지", "씨", "가", "휴", "누"],
    ["지", "나", "보", "가", "족", "토", "페", "나"],
    ["다", "모", "으", "버", "서", "어", "요", "씨"],
    ["휴", "장", "아", "너", "묘", "루", "해", "지"]
  ],
  explanation:
    "Найдены все слова! 이제 가족 단어를 모두 찾았어요! Переходи в следующую аудиторию."
},
  {
    type: "choice",
    title: "Франция и французский язык",
    question: "Выбери правильный ответ из предложенных.",
    options: [
      "Францию называют шестиугольником",
      "Францию называют треугольником",
      "Францию называют кругом"
    ],
    correct: 0,
    explanation: "Францию часто называют шестиугольником (l'Hexagone) из-за формы её территории. Следующий вопрос"
  },
  
]
    }
  };

  // ========================================
  // 2. СОСТОЯНИЕ ИГРЫ
  // ========================================

  const state = {
    started: false,
    scene: "hall",
    faculty: null,
    challenge: 0,
    answered: false,
    questionOpen: false,
    transitioning: false,

    player: {
      x: 450,
      y: 510,
      speed: 210,
      radius: 13
    },

    keys: new Set(),
    nearby: null
  };

const doors = [
  { id: "philology", x: 100, y: 205, width: 165, height: 125 },
  { id: "journalism", x: 367, y: 205, width: 165, height: 125 },
  { id: "languages", x: 634, y: 205, width: 165, height: 125 }
];

// ========================================
// УНИВЕРСАЛЬНОЕ ОКНО ИНТЕРЕСНОГО ФАКТА
// ========================================

function showDiningFact(text, factTitle = "💡 Интересный факт") {

  // Если окно уже открыто — не создаём второе
  if (document.getElementById("diningFactPopup")) return;

  const overlay = document.createElement("div");
  overlay.id = "diningFactPopup";

  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0, 0, 0, 0.65)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "100000",
    padding: "20px"
  });

  const box = document.createElement("div");

  Object.assign(box.style, {
    background: "#fff8e8",
    color: "#684735",
    width: "min(480px, 100%)",
    maxHeight: "80vh",
    overflowY: "auto",
    padding: "25px",
    borderRadius: "18px",
    border: "3px solid #c5a477",
    boxShadow: "0 10px 35px rgba(0,0,0,0.3)",
    fontFamily: "Georgia, serif",
    lineHeight: "1.6",
    boxSizing: "border-box"
  });

  // Заголовок
  const titleElement = document.createElement("h2");
  titleElement.textContent = factTitle;

  // Текст факта
  const content = document.createElement("div");
  content.textContent = text;

  Object.assign(content.style, {
    whiteSpace: "pre-line"
  });

  // Кнопка закрытия
  const closeButton = document.createElement("button");
  closeButton.textContent = "Вернуться к заданию";

  Object.assign(closeButton.style, {
    display: "block",
    margin: "20px auto 0",
    padding: "12px 20px",
    border: "none",
    borderRadius: "10px",
    background: "#8baf88",
    color: "white",
    fontSize: "16px",
    fontWeight: "bold",
    cursor: "pointer"
  });

  closeButton.addEventListener("click", () => {
    overlay.remove();
  });

  // Нажатие вне карточки тоже закрывает факт
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) {
      overlay.remove();
    }
  });

  // Собираем окно
  box.appendChild(titleElement);
  box.appendChild(content);
  box.appendChild(closeButton);

  overlay.appendChild(box);

  document.body.appendChild(overlay);
}
/// ----------------------------------------
// ЗАВЕРШЕНИЕ ЗАДАНИЯ
// ----------------------------------------

function completeTask(message) {
  if (state.answered) return;

  state.answered = true;

  ui.feedback.textContent =
    "Верно! " + (message || "Испытание пройдено.");

  const nextButton = document.createElement("button");
  nextButton.className = "answer-button correct";
  nextButton.textContent = "Вернуться в аудиторию →";

  nextButton.addEventListener("click", () => {
    ui.questionWindow.hidden = true;
    state.questionOpen = false;

    // Остаёмся в этой же аудитории
    // Номер задания не меняем
    // Комнату заново не рисуем

    updateInterface();
  });

  ui.answers.appendChild(nextButton);
}

function finishFaculty() {
  const faculty = faculties[state.faculty];

  // Меняем название факультета в готовом тексте
  const intro = ui.finishWindow.querySelector(".finish-intro");
  if (intro) {
    intro.innerHTML = `
      Поздравляем! Ты успешно прошёл(ла) маршрут
      <strong>«${faculty.short}».</strong>
    `;
  }

  // Меняем ссылку и подпись под направление, если нужно
  const site = ui.finishWindow.querySelector(".finish-site");
  if (site) {
    site.setAttribute("href", faculty.admissionUrl || "http://isu.ru/Abitur/pk2026/main/");
    site.innerHTML = `
      Приёмная кампания · ${faculty.short}
      <span>↗</span>
    `;
  }

  ui.finishWindow.hidden = false;
}

  // ========================================
  // 3. РИСОВАНИЕ ИНТЕРЬЕРА
  // ========================================

  // ========================================
  // 3. SVG-ОТРИСОВКА ИНТЕРЬЕРА
  // ========================================

  // ========================================
// 3. SVG-ОТРИСОВКА ИНТЕРЬЕРА
// ========================================

function drawBackground() {

  // ─── Стены ───
  svgEl("rect", {
    x: 0, y: 0, width: 900, height: 470,
    fill: "url(#wallGradient)"
  });

  // Кладка
  const masonry = svgEl("g", {
    stroke: "rgba(130,85,45,.09)",
    "stroke-width": 2,
    fill: "none"
  });

  for (let y = 30; y < 470; y += 48) {
    addLine(masonry, 0, y, 900, y);

    for (let x = (y % 96 ? 50 : 0); x < 900; x += 110) {
      addLine(masonry, x, y - 48, x, y);
    }
  }

  // ─── Пол ───
  svgEl("rect", {
    x: 0, y: 470, width: 900, height: 130,
    fill: "url(#floorGradient)"
  });

  const floorLines = svgEl("g", {
    stroke: "rgba(75,65,55,.22)",
    "stroke-width": 2,
    fill: "none"
  });

  for (let y = 480; y < 600; y += 30) {
    addLine(floorLines, 0, y, 900, y);
  }

  for (let x = 50; x < 900; x += 110) {
    addLine(floorLines, x, 470, x, 600);
  }

  // ─── Большие окна ───
  drawWindow(230, -5);
  drawWindow(680, -5);

  // ─── Снег и иней на окнах ───
  drawWindowSnow();

  // ─── Новогодняя гирлянда под потолком ───
  drawCeilingGarland();

  // ─── Светильники ───
  drawTorch(35, 135);
  drawTorch(865, 135);
}


// ========================================
// ОКНА
// ========================================

function drawWindow(x, y) {

  const group = svgEl("g", {}, sceneLayer);

  // Рама большого окна
  svgEl("path", {
    d: `M ${x-55} ${y+55}
        A 55 55 0 0 1 ${x+55} ${y+55}
        L ${x+55} ${y+190}
        L ${x-55} ${y+190} Z`,
    fill: "#d6a36b"
  }, group);

  // Светлое стекло
  svgEl("path", {
    d: `M ${x-46} ${y+55}
        A 46 46 0 0 1 ${x+46} ${y+55}
        L ${x+46} ${y+181}
        L ${x-46} ${y+181} Z`,
    fill: "#fff5d9"
  }, group);

  // Рамы
  svgEl("rect", {
    x: x - 50,
    y: y + 55,
    width: 100,
    height: 135,
    fill: "none",
    stroke: "#d6a36b",
    "stroke-width": 7
  }, group);

  // Вертикальная рама
  addLine(group, x, y + 55, x, y + 190, {
    stroke: "#d6a36b",
    "stroke-width": 6
  });

  // Горизонтальная рама
  addLine(group, x - 48, y + 115, x + 48, y + 115, {
    stroke: "#d6a36b",
    "stroke-width": 5
  });

  // Мягкий солнечный блик
  svgEl("path", {
    d: `M ${x-40} ${y+65}
        L ${x-10} ${y+65}
        L ${x-25} ${y+175}
        L ${x-40} ${y+175} Z`,
    fill: "#ffffff",
    opacity: 0.22
  }, group);
}


// ========================================
// СНЕГ НА ОКНАХ
// ========================================

function drawWindowSnow() {

  const snowLayer = svgEl("g", {}, sceneLayer);

  // Рисуем снежинку
  function drawSnowflake(x, y, size, opacity = 0.85) {

    const snow = svgEl("g", {
      transform: `translate(${x}, ${y})`,
      opacity
    }, snowLayer);

    // Шесть лучей снежинки
    for (let i = 0; i < 6; i++) {

      const branch = svgEl("g", {
        transform: `rotate(${i * 60})`
      }, snow);

      svgEl("path", {
        d: `
          M 0 0
          L 0 ${-size}

          M 0 ${-size * 0.55}
          L ${-size * 0.22} ${-size * 0.75}

          M 0 ${-size * 0.55}
          L ${size * 0.22} ${-size * 0.75}
        `,
        fill: "none",
        stroke: "#ffffff",
        "stroke-width": 1.5,
        "stroke-linecap": "round"
      }, branch);
    }

    // Центр снежинки
    svgEl("circle", {
      cx: 0,
      cy: 0,
      r: 1.5,
      fill: "#ffffff"
    }, snow);
  }


  // ─── Левое окно ───

  drawSnowflake(190, 65, 9);
  drawSnowflake(260, 105, 7);
  drawSnowflake(200, 145, 6);
  drawSnowflake(245, 165, 10);
  drawSnowflake(270, 65, 5);
  drawSnowflake(220, 90, 5, 0.6);


  // ─── Правое окно ───

  drawSnowflake(645, 65, 9);
  drawSnowflake(715, 105, 7);
  drawSnowflake(655, 145, 6);
  drawSnowflake(700, 165, 10);
  drawSnowflake(725, 65, 5);
  drawSnowflake(675, 90, 5, 0.6);


  // ─── Лёгкий иней по краям стекла ───

  [
    [184, 50, 5, 125],
    [271, 50, 5, 125],

    [634, 50, 5, 125],
    [721, 50, 5, 125]
  ].forEach(([x, y, width, height]) => {

    svgEl("rect", {
      x, y,
      width, height,
      fill: "#ffffff",
      opacity: 0.14
    }, snowLayer);

  });


  // ─── Снежный узор внизу окон ───

  svgEl("path", {
    d: `
      M 184 168
      Q 195 158 207 166
      Q 220 158 230 166
      Q 245 158 257 166
      Q 267 160 276 168
    `,
    fill: "none",
    stroke: "#ffffff",
    "stroke-width": 5,
    opacity: 0.4
  }, snowLayer);

  svgEl("path", {
    d: `
      M 634 168
      Q 645 158 657 166
      Q 670 158 680 166
      Q 695 158 707 166
      Q 717 160 726 168
    `,
    fill: "none",
    stroke: "#ffffff",
    "stroke-width": 5,
    opacity: 0.4
  }, snowLayer);
}


// ========================================
// НОВОГОДНЯЯ ГИРЛЯНДА ПОД ПОТОЛКОМ
// ========================================

function drawCeilingGarland() {

  const garland = svgEl("g", {}, sceneLayer);


  // ─── Проволока ───

  // Левый участок
  svgEl("path", {
    d: "M 25 25 Q 100 55 175 28",
    fill: "none",
    stroke: "#80633e",
    "stroke-width": 2
  }, garland);

  // Средний левый участок
  svgEl("path", {
    d: "M 300 28 Q 350 50 395 30",
    fill: "none",
    stroke: "#80633e",
    "stroke-width": 2
  }, garland);

  // Средний правый участок
  svgEl("path", {
    d: "M 505 30 Q 550 50 600 28",
    fill: "none",
    stroke: "#80633e",
    "stroke-width": 2
  }, garland);

  // Правый участок
  svgEl("path", {
    d: "M 725 28 Q 800 55 875 25",
    fill: "none",
    stroke: "#80633e",
    "stroke-width": 2
  }, garland);


  // ─── Свисающие декоративные нити ───

  [
    [55, 32, 14],
    [100, 43, 20],
    [145, 38, 16],

    [320, 35, 15],
    [355, 43, 20],
    [385, 34, 15],

    [520, 34, 15],
    [555, 43, 20],
    [585, 35, 15],

    [745, 35, 15],
    [790, 43, 20],
    [840, 34, 15]
  ].forEach(([x, y, length]) => {

    svgEl("path", {
      d: `M ${x} ${y} q 0 ${length / 2} 0 ${length}`,
      fill: "none",
      stroke: "#b08a53",
      "stroke-width": 1.5
    }, garland);

  });


  // ─── Огоньки ───

  const lights = [
    [30, 27, "#e8c56c"],
    [55, 35, "#c84d52"],
    [100, 48, "#e8c56c"],
    [145, 41, "#d8e8f0"],
    [175, 28, "#c84d52"],

    [300, 29, "#e8c56c"],
    [320, 38, "#c84d52"],
    [355, 48, "#e8c56c"],
    [385, 33, "#d8e8f0"],
    [395, 30, "#c84d52"],

    [505, 30, "#e8c56c"],
    [520, 37, "#c84d52"],
    [555, 48, "#d8e8f0"],
    [585, 37, "#e8c56c"],
    [600, 28, "#c84d52"],

    [725, 29, "#e8c56c"],
    [745, 38, "#c84d52"],
    [790, 48, "#e8c56c"],
    [840, 38, "#d8e8f0"],
    [875, 26, "#c84d52"]
  ];


  lights.forEach(([x, y, color], i) => {

    const light = svgEl("circle", {
      cx: x,
      cy: y,
      r: 4,
      fill: color,
      stroke: "#fff4d3",
      "stroke-width": 1
    }, garland);


    // Мерцание яркости
    svgEl("animate", {
      attributeName: "opacity",
      values: "0.3;1;0.5;1;0.3",
      dur: `${2 + (i % 3) * 0.5}s`,
      begin: `${i * 0.12}s`,
      repeatCount: "indefinite"
    }, light);


    // Лёгкое изменение размера
    svgEl("animate", {
      attributeName: "r",
      values: "3;5;3.5;4;3",
      dur: "2.5s",
      begin: `${i * 0.12}s`,
      repeatCount: "indefinite"
    }, light);

  });


  // ─── Маленькие звёздочки ───

  [
    [80, 65],
    [165, 60],
    [340, 60],
    [570, 60],
    [770, 65],
    [830, 60]
  ].forEach(([x, y]) => {

    svgEl("text", {
      x,
      y,
      fill: "#f4cf68",
      "font-size": 12,
      "text-anchor": "middle",
      opacity: 0.9
    }, garland).textContent = "✦";

  });

}


// ========================================
// СВЕТИЛЬНИКИ
// ========================================

function drawTorch(x, y) {

  const group = svgEl("g", {}, sceneLayer);

  svgEl("rect", {
    x: x - 5, y, width: 10, height: 30,
    fill: "#8b6747"
  }, group);

  svgEl("ellipse", {
    cx: x, cy: y - 10, rx: 55, ry: 55,
    fill: "url(#torchGlow)"
  }, group);

  svgEl("ellipse", {
    cx: x, cy: y - 9, rx: 7, ry: 12,
    fill: "#f5ba65"
  }, group);

  svgEl("ellipse", {
    cx: x, cy: y - 11, rx: 3, ry: 7,
    fill: "#fff0b5"
  }, group);
}

  function drawTorch(x, y) {
    const group = svgEl("g", {}, sceneLayer);
    svgEl("rect", {
      x: x - 5, y, width: 10, height: 30,
      fill: "#8b6747"
    }, group);
    svgEl("ellipse", {
      cx: x, cy: y - 10, rx: 55, ry: 55,
      fill: "url(#torchGlow)"
    }, group);
    svgEl("ellipse", {
      cx: x, cy: y - 9, rx: 7, ry: 12,
      fill: "#f5ba65"
    }, group);
    svgEl("ellipse", {
      cx: x, cy: y - 11, rx: 3, ry: 7,
      fill: "#fff0b5"
    }, group);
  }

  function drawDoor(x, y, width, height, label, color, doorId = "") {
  const group = svgEl("g", {
    class: "door",
    "data-door-id": doorId
  }, sceneLayer);

  // Рама
  svgEl("rect", {
    x: x - 10,
    y: y - 12,
    width: width + 20,
    height: height + 24,
    fill: "#665342",
    stroke: "#d0b28b",
    "stroke-width": 5
  }, group);

  // Створка
  const panel = svgEl("g", {
    class: "door-panel",
    "data-door-id": doorId
  }, group);

  // Основная поверхность
  svgEl("rect", {
    x, y, width, height,
    fill: "url(#woodGradient)",
    stroke: "#5f4935",
    "stroke-width": 2
  }, panel);

  // Внутренняя рамка
  svgEl("rect", {
    x: x + 10,
    y: y + 10,
    width: width - 20,
    height: height - 20,
    fill: "none",
    stroke: "#c0a071",
    "stroke-width": 2
  }, panel);

  // Логотип
  svgEl("image", {
    href: "logo2.png",
    x: x + width / 2 - 12,
    y: y + 17,
    width: 24,
    height: 32,
    preserveAspectRatio: "xMidYMid meet"
  }, panel);

  // Надпись
  const maxChars = Math.max(7, Math.floor((width - 15) / 7));
  const words = label.split(" ");
  const lines = [];
  let line = "";

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;

    if (test.length > maxChars && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }

  if (line) lines.push(line);

  lines.forEach((part, index) => {
    addText(panel, part, x + width / 2, y + 70 + index * 15, {
      fill: "#f4e4c5",
      "font-family": "Arial, sans-serif",
      "font-size": 11,
      "font-weight": "bold"
    });
  });

  // Ручка
  svgEl("circle", {
    cx: x + width - 15,
    cy: y + height / 2,
    r: 4,
    fill: "#d6b16e",
    stroke: "#705638",
    "stroke-width": 1.5
  }, panel);

  return panel;
}


  function drawPlant(x, y) {
    const group = svgEl("g", {}, sceneLayer);

    svgEl("path", {
      d: `M ${x-19} ${y-5} L ${x+19} ${y-5}
          L ${x+14} ${y+25} L ${x-14} ${y+25} Z`,
      //fill: "#98694d"
      fill: "#c87543"
    }, group);
    svgEl("rect", {
      x: x - 20, y: y - 8, width: 40, height: 6,
      //fill: "#c18c63"
      fill: "#e5a15e"
    }, group);

    const stems = svgEl("g", {
      stroke: "#315b3c", "stroke-width": 3, fill: "none"
    }, group);
    addLine(stems, x, y - 7, x, y - 65);
    addLine(stems, x, y - 25, x - 18, y - 48);
    addLine(stems, x, y - 38, x + 18, y - 60);

    const leaves = [
      [x - 10, y - 35], [x + 10, y - 45],
      [x - 17, y - 52], [x + 17, y - 63], [x, y - 68]
    ];
    leaves.forEach(([lx, ly], index) => {
      svgEl("ellipse", {
        cx: lx, cy: ly, rx: 10, ry: 5,
        transform: `rotate(-28 ${lx} ${ly})`,
        fill: index % 2 ? "#527e4c" : "#72965b"
      }, group);
    });
  }

  function drawHall() {
  sceneLayer.replaceChildren();
  drawBackground();

  // Центральная эмблема
// Логотип ИГУ
const logoPlate = svgEl("g", {}, sceneLayer);

// Подложка
svgEl("rect", {
  x: 405,
  y: 30,
  width: 90,
  height: 115,
  rx: 12,
  fill: "#8C3B32",
  stroke: "#e7d2ad",
  "stroke-width": 3
}, logoPlate);

// Сам логотип
svgEl("image", {
  href: "logo2.png",
  x: 423,
  y: 38,
  width: 54,
  height: 98,
  preserveAspectRatio: "xMidYMid meet"
}, logoPlate);

  // Колонны и зеркала — прежний дизайн
  // Массивные колонны с зеркалами почти до пола
[125, 350, 550, 775].forEach(x => {

  // Верхняя капитель
  svgEl("rect", {
    x: x - 57,
    y: 95,
    width: 114,
    height: 18,
    rx: 3,
    fill: "#d4a36b"
  });

  // Основание
  svgEl("rect", {
    x: x - 57,
    y: 462,
    width: 114,
    height: 18,
    rx: 3,
    fill: "#d4a36b"
  });

  // Основная колонна — в три раза толще
  svgEl("rect", {
    x: x - 36,
    y: 113,
    width: 72,
    height: 349,
    fill: "url(#columnGradient)"
  });

  // Обрамление зеркала
  svgEl("rect", {
    x: x - 30,
    y: 120,
    width: 60,
    height: 342,
    fill: "#c8a174"
  });

  // Зеркало до самого пола
  svgEl("rect", {
    x: x - 26,
    y: 124,
    width: 52,
    height: 338,
    fill: "url(#mirrorGradient)"
  });

  // Световой блик
  svgEl("rect", {
    x: x - 21,
    y: 130,
    width: 9,
    height: 325,
    fill: "#ffffff",
    opacity: 0.28
  });

  // Тонкая граница зеркала
  svgEl("rect", {
    x: x - 26,
    y: 124,
    width: 52,
    height: 338,
    fill: "none",
    stroke: "#b99a72",
    "stroke-width": 2
  });

});

// ========================================
// НОВОГОДНЕЕ УКРАШЕНИЕ КОЛОНН
// ========================================

[125, 350, 550, 775].forEach(x => {

  const decor = svgEl("g", {}, sceneLayer);

  // ─── Хвойная гирлянда вокруг капители ───
  svgEl("path", {
    d: `
      M ${x - 48} 105
      Q ${x - 25} 125 ${x} 108
      Q ${x + 25} 125 ${x + 48} 105
    `,
    fill: "none",
    stroke: "#285d3d",
    "stroke-width": 9,
    "stroke-linecap": "round"
  }, decor);

  // ─── Хвойные веточки слева ───
  for (let i = 0; i < 5; i++) {

    const bx = x - 38 + i * 9;
    const by = 111 + Math.sin(i * 0.8) * 5;

    svgEl("ellipse", {
      cx: bx,
      cy: by - 5,
      rx: 12,
      ry: 4,
      transform: `rotate(-35 ${bx} ${by - 5})`,
      fill: "#39784d"
    }, decor);

    svgEl("ellipse", {
      cx: bx,
      cy: by + 4,
      rx: 12,
      ry: 4,
      transform: `rotate(35 ${bx} ${by + 4})`,
      fill: "#285d3d"
    }, decor);
  }

  // ─── Хвойные веточки справа ───
  for (let i = 0; i < 5; i++) {

    const bx = x + 5 + i * 9;
    const by = 111 + Math.sin(i * 0.8) * 5;

    svgEl("ellipse", {
      cx: bx,
      cy: by - 5,
      rx: 12,
      ry: 4,
      transform: `rotate(-35 ${bx} ${by - 5})`,
      fill: "#39784d"
    }, decor);

    svgEl("ellipse", {
      cx: bx,
      cy: by + 4,
      rx: 12,
      ry: 4,
      transform: `rotate(35 ${bx} ${by + 4})`,
      fill: "#285d3d"
    }, decor);
  }

  // ─── Новогодние шарики ───
  const ornaments = [
    [x - 35, 111, "#c84d52"],
    [x - 17, 118, "#e7c96c"],
    [x + 5, 110, "#d8e8f0"],
    [x + 25, 118, "#c84d52"],
    [x + 40, 108, "#e7c96c"]
  ];

  ornaments.forEach(([ox, oy, color]) => {

    // Крепление шарика
    svgEl("line", {
      x1: ox,
      y1: oy - 5,
      x2: ox,
      y2: oy - 1,
      stroke: "#d6b16e",
      "stroke-width": 1.5
    }, decor);

    // Шарик
    svgEl("circle", {
      cx: ox,
      cy: oy + 2,
      r: 5,
      fill: color,
      stroke: "#f4e4c5",
      "stroke-width": 1
    }, decor);

    // Блик
    svgEl("circle", {
      cx: ox - 1.5,
      cy: oy + 0.5,
      r: 1.5,
      fill: "#ffffff",
      opacity: 0.7
    }, decor);
  });

  // ─── Маленькие золотые звёзды ───
  [
    [x - 45, 100],
    [x + 45, 100]
  ].forEach(([sx, sy]) => {

    svgEl("text", {
      x: sx,
      y: sy,
      fill: "#f4cf68",
      "font-size": 12,
      "text-anchor": "middle"
    }, decor).textContent = "✦";

  });

});

  // Растения по краям холла
// Растения слева
drawPlant(30, 505);
drawPlant(75, 505);
drawPlant(115, 505);

// Растения справа
drawPlant(785, 455);
drawPlant(825, 455);
drawPlant(870, 455);

  // ─── Новогодняя ёлка ───
const tree = svgEl("g", {
  transform: "translate(0, 100)"
}, sceneLayer);

// Ствол
svgEl("rect", {
  x: 834, y: 410,
  width: 12, height: 25,
  fill: "#79502e"
}, tree);

// Подставка
svgEl("rect", {
  x: 828, y: 430,
  width: 24, height: 18,
  rx: 3,
  fill: "#8b5a35"
}, tree);

// Нижний ярус
svgEl("polygon", {
  points: "840,370 785,425 895,425",
  fill: "#39865a",
  stroke: "#1d5137",
  "stroke-width": 2
}, tree);

// Средний ярус
svgEl("polygon", {
  points: "840,335 795,395 885,395",
  fill: "#327b50",
  stroke: "#1d5137",
  "stroke-width": 2
}, tree);

// Верхний ярус
svgEl("polygon", {
  points: "840,300 805,365 875,365",
  fill: "#276747",
  stroke: "#1d5137",
  "stroke-width": 2
}, tree);

// Звезда
svgEl("polygon", {
  points: "840,282 845,294 858,295 848,304 851,317 840,310 829,317 832,304 822,295 835,294",
  fill: "#f4cf68",
  stroke: "#c59a3c",
  "stroke-width": 1.5
}, tree);

// ─── Гирлянда ───

// Первая линия
svgEl("path", {
  d: "M 818 365 Q 840 375 862 365",
  fill: "none",
  stroke: "#f4cf68",
  "stroke-width": 2,
  "stroke-dasharray": "3 4"
}, tree);

// Вторая линия
svgEl("path", {
  d: "M 805 397 Q 840 407 875 397",
  fill: "none",
  stroke: "#f4cf68",
  "stroke-width": 2,
  "stroke-dasharray": "3 4"
}, tree);

// ─── Мерцающие огоньки ───
const bulbs = [
  [830, 350, "#c84d52", 0],
  [850, 355, "#e7c96c", 0.4],
  [818, 382, "#e7c96c", 0.8],
  [858, 385, "#c84d52", 1.2],
  [840, 395, "#d8e8f0", 0.2],
  [810, 410, "#c84d52", 1.5],
  [870, 410, "#e7c96c", 0.6],
  [835, 418, "#d8e8f0", 1]
];

bulbs.forEach(([x, y, color, delay]) => {
  const bulb = svgEl("circle", {
    cx: x,
    cy: y,
    r: 5,
    fill: color,
    stroke: "#fff2d5",
    "stroke-width": 1
  }, tree);

  // Мерцание яркости
  svgEl("animate", {
    attributeName: "opacity",
    values: "0.3;1;0.45;1;0.3",
    dur: "2.4s",
    begin: `${delay}s`,
    repeatCount: "indefinite"
  }, bulb);

  // Изменение размера огонька
  svgEl("animate", {
    attributeName: "r",
    values: "4;6;4.5;5;4",
    dur: "2.4s",
    begin: `${delay}s`,
    repeatCount: "indefinite"
  }, bulb);
});

/// ═══════════════════════════════════════
// ТАБЛИЧКИ ЛОКАЦИЙ ХОЛЛА
// ═══════════════════════════════════════


// ─── СТОЛОВАЯ ───

const diningSign = svgEl("g", {
  id: "diningSign",
  cursor: "pointer"
});

// Основа
diningSign.appendChild(svgEl("rect", {
  x: 10,
  y: 355,
  width: 90,
  height: 38,
  rx: 6,
  fill: "#8c3b32",
  stroke: "#e7d2ad",
  "stroke-width": 2.5
}));

// Тарелка
diningSign.appendChild(svgEl("circle", {
  cx: 60,
  cy: 370,
  r: 11,
  fill: "none",
  stroke: "#fff5df",
  "stroke-width": 2
}));

diningSign.appendChild(svgEl("circle", {
  cx: 60,
  cy: 370,
  r: 7,
  fill: "none",
  stroke: "#d6b16e",
  "stroke-width": 1.5
}));

// Вилка
diningSign.appendChild(svgEl("path", {
  d: "M 36 360 L 36 367 M 32 360 L 32 365 M 40 360 L 40 365 M 36 367 L 36 379",
  fill: "none",
  stroke: "#fff5df",
  "stroke-width": 2,
  "stroke-linecap": "round"
}));

// Ложка
diningSign.appendChild(svgEl("ellipse", {
  cx: 84,
  cy: 364,
  rx: 3.5,
  ry: 5,
  fill: "none",
  stroke: "#fff5df",
  "stroke-width": 2
}));

diningSign.appendChild(svgEl("line", {
  x1: 84,
  y1: 369,
  x2: 84,
  y2: 379,
  stroke: "#fff5df",
  "stroke-width": 2,
  "stroke-linecap": "round"
}));

// Подпись
addText(diningSign, 60, 396, "СТОЛОВАЯ", {
  fill: "#fff5df",
  "font-family": "Georgia, serif",
  "font-size": 9,
  "font-weight": "bold",
  "text-anchor": "middle"
});

sceneLayer.appendChild(diningSign);


// ─── ГАРДЕРОБ ───

const wardrobeSign = svgEl("g", {
  id: "wardrobeSign",
  cursor: "pointer"
});

// Основа
wardrobeSign.appendChild(svgEl("rect", {
  x: 400,
  y: 355,
  width: 100,
  height: 28,
  rx: 6,
  fill: "#d9c5a3",
  stroke: "#765b3c",
  "stroke-width": 2.5
}));

// Вешалка
wardrobeSign.appendChild(svgEl("path", {
  d: "M 450 363 Q 450 358 454 358 Q 458 358 458 362 Q 458 365 454 367 L 435 376 L 465 376 L 450 368",
  fill: "none",
  stroke: "#765b3c",
  "stroke-width": 2.5,
  "stroke-linecap": "round",
  "stroke-linejoin": "round"
}));

addText(wardrobeSign, 450, 395, "ГАРДЕРОБ", {
  "font-size": 9,
  "font-weight": "bold",
  fill: "#493722",
  "text-anchor": "middle"
});

sceneLayer.appendChild(wardrobeSign);


// ─── БИБЛИОТЕКА ───

const librarySign = svgEl("g", {
  id: "librarySign",
  cursor: "pointer"
});

// Основа
librarySign.appendChild(svgEl("rect", {
  x: 805,
  y: 325,
  width: 80,
  height: 33,
  rx: 6,
  fill: "#c6d2c3",
  stroke: "#526b53",
  "stroke-width": 2.5
}));

// Открытая книга
librarySign.appendChild(svgEl("path", {
  d: "M 850 333 Q 841 329 832 332 L 832 346 Q 841 343 850 349 Q 859 343 868 346 L 868 332 Q 859 329 850 333 L 850 349",
  fill: "#f4ead5",
  stroke: "#526b53",
  "stroke-width": 1.8,
  "stroke-linejoin": "round"
}));

// Линии слева
librarySign.appendChild(svgEl("line", {
  x1: 840,
  y1: 336,
  x2: 839,
  y2: 336,
  stroke: "#9baf98",
  "stroke-width": 1
}));

librarySign.appendChild(svgEl("line", {
  x1: 840,
  y1: 340,
  x2: 839,
  y2: 340,
  stroke: "#9baf98",
  "stroke-width": 1
}));

// Линии справа
librarySign.appendChild(svgEl("line", {
  x1: 861,
  y1: 336,
  x2: 860,
  y2: 336,
  stroke: "#9baf98",
  "stroke-width": 1
}));

librarySign.appendChild(svgEl("line", {
  x1: 861,
  y1: 340,
  x2: 840,
  y2: 340,
  stroke: "#9baf98",
  "stroke-width": 1
}));

// Подпись
addText(librarySign, 745, 395, "БИБЛИОТЕКА", {
  "font-size": 9,
  "font-weight": "bold",
  fill: "#354d38",
  "text-anchor": "middle"
});

sceneLayer.appendChild(librarySign);

  // Двери факультетов — без изменений
doors.forEach(door => {
  const faculty = faculties[door.id];

  drawDoor(
    door.x,
    door.y,
    door.width,
    door.height,
    faculty.door,
    faculty.color,
    `faculty-${door.id}`
  );
});

  // Подпись
  addText(
    sceneLayer,
    "Выбери дверь, за которой начинается твоя история",
    450, 445,
    {
      fill: "#8C3B32",
      "font-family": "Georgia, serif",
      "font-size": 17,
      "font-style": "italic"
    }
  );
}

  // ========================================
  // 4. SVG-ОТРИСОВКА АУДИТОРИИ
  // ========================================

  
function roomRect(x, y, w, h, fill, stroke = "none", sw = 0, rx = 0) {
  return svgEl("rect", {
    x, y, width: w, height: h,
    fill, stroke, "stroke-width": sw, rx
  });
}

function roomText(text, x, y, size = 18, color = "#49372b", extra = {}) {
  return addText(sceneLayer, text, x, y, {
    fill: color,
    "font-family": "Georgia, serif",
    "font-size": size,
    ...extra
  });
}

function drawRoomTitle(title, subtitle, color = "#8c3b32") {
  roomRect(250, 48, 400, 65, "#f3e6cd", color, 4, 8);
  roomText(title, 450, 79, 23, color, { "font-weight": "bold" });
  roomText(subtitle, 450, 101, 12, "#76634c");
}

function drawBookshelf(x, y, w, h, colors = ["#8c3b32", "#426477", "#58744c", "#b48a55"]) {
  roomRect(x, y, w, h, "#65452e", "#3e2c20", 3);
  roomRect(x + 7, y + 7, w - 14, h - 14, "#392b22");

  const shelfCount = 3;
  const shelfH = (h - 14) / shelfCount;

  for (let s = 0; s < shelfCount; s++) {
    const sy = y + 7 + s * shelfH;

    roomRect(x + 5, sy + shelfH - 7, w - 10, 7, "#b28a5e");

    let bx = x + 12;
    const bookW = 10;

    while (bx < x + w - 15) {
      const bh = 15 + Math.random() * (shelfH - 24);

      roomRect(
        bx,
        sy + shelfH - 8 - bh,
        bookW,
        bh,
        colors[Math.floor(Math.random() * colors.length)],
        "#d0b28b",
        0.5,
        1
      );

      bx += bookW + 3;
    }
  }
}

function drawDesk(x, y, w = 190, h = 55, color = "#765037") {
  // Ножки
  roomRect(x + 15, y + h, 12, 42, "#533924");
  roomRect(x + w - 27, y + h, 12, 42, "#533924");

  // Столешница
  roomRect(x, y, w, h, color, "#4d3524", 3, 3);
  roomRect(x + 7, y + 5, w - 14, h - 10, "#b58a5b");
}

function drawTaskDesk() {
  drawDesk(355, 385, 190, 65, "#765037");

  roomText("СТОЛ С ЗАДАНИЕМ", 450, 427, 12, "#f5e5c5", {
    "font-weight": "bold"
  });

  roomRect(375, 368, 45, 17, "#9d5847");
  roomRect(425, 363, 50, 22, "#3f6375");
  roomRect(480, 370, 35, 15, "#c0a16d");

    // Мягкая подсветка интерактивного стола
  svgEl("ellipse", {
    cx: 450,
    cy: 415,
    rx: 120,
    ry: 95,
    fill: "none",
    stroke: "#f1d28e",
    "stroke-width": 5,
    opacity: 0,
    class: "task-hover-glow",
    "pointer-events": "none"
  });
}

function drawExitDoor() {
  drawDoor(
    720, 260, 80, 135,
    state.answered ? "ОТКРЫТО" : "ЗАПЕРТО",
    state.answered ? "#8baf88" : "#77706b",
    "next-room"
  );
}

function drawRoomBackground(wallColor, floorColor, accentColor) {
  drawBackground();

  // Цвет стен, не перекрывающий окна
  svgEl("rect", {
    x: 0, y: 0, width: 900, height: 470,
    fill: wallColor,
    opacity: 0.35
  });

  svgEl("rect", {
    x: 0, y: 0, width: 900, height: 470,
    fill: accentColor,
    opacity: 0.15
  });

  // Пол
  roomRect(0, 470, 900, 130, floorColor);

  for (let y = 490; y < 600; y += 30) {
    addLine(sceneLayer, 0, y, 900, y, {
      stroke: "rgba(40,30,20,.18)",
      "stroke-width": 2
    });
  }

  for (let x = 40; x < 900; x += 110) {
    addLine(sceneLayer, x, 470, x, 600, {
      stroke: "rgba(40,30,20,.15)",
      "stroke-width": 2
    });
  }
}


// ============================================
// ФИЛОЛОГИЯ
// ============================================

function drawLexiconRoom() {
  // Основа интерьера
  drawRoomBackground("#e5d2b0", "#927c62", "#d7bd91");

  // Книжные шкафы по бокам
  drawBookshelf(35, 115, 150, 300);
  //drawBookshelf(715, 115, 150, 300);

  // Название аудитории — универсальное
  drawRoomTitle(
    "Аудитория № 1",
    "Теоретическая и прикладная филология",
    "#49634d"
  );

  // Декоративные картины на стенах
  //roomRect(220, 125, 110, 90, "#8b6d49");
  //roomRect(228, 133, 94, 74, "#ead9b5");

  //roomRect(570, 125, 110, 90, "#8b6d49");
  //roomRect(578, 133, 94, 74, "#ead9b5");

  // Декоративные изображения в рамках
  //roomText("✦", 275, 180, 34, "#49634d");
  //roomText("✦", 625, 180, 34, "#49634d");

  // Центральный преподавательский стол
  drawDesk(300, 255, 300, 75, "#68472f");

  // Книги на столе
  roomRect(345, 225, 90, 22, "#8e4639");
  roomRect(345, 218, 90, 8, "#d7bd91");

  roomRect(450, 220, 100, 27, "#38566b");
  roomRect(450, 213, 100, 8, "#d7bd91");

  // Бумаги
  roomRect(405, 255, 75, 40, "#eadfc8", "#b49a76", 1);

  // Чернильница
  roomRect(515, 252, 20, 25, "#38495b");

  // Студенческие столы
  drawDesk(220, 385, 150, 45, "#856044");
  drawDesk(530, 385, 150, 45, "#856044");

  // Книги на студенческих столах
  roomRect(250, 360, 65, 20, "#38566b");
  roomRect(250, 354, 65, 7, "#d7bd91");

  roomRect(580, 360, 65, 20, "#8e4639");
  roomRect(580, 354, 65, 7, "#d7bd91");

  // Настольные лампы
  roomRect(290, 330, 10, 25, "#49634d");
  roomText("✦", 295, 328, 18, "#d7bd91");

  roomRect(610, 330, 10, 25, "#49634d");
  roomText("✦", 615, 328, 18, "#d7bd91");

  // Дополнительный декор — небольшие растения
  roomRect(195, 335, 20, 30, "#8b6d49");
  roomText("✿", 205, 330, 32, "#6d9872");

  roomRect(685, 335, 20, 30, "#8b6d49");
  roomText("✿", 695, 330, 32, "#6d9872");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

function drawMorphologyRoom() {
  // Светлая университетская аудитория
  drawRoomBackground("#d5d8c6", "#827c6a", "#bfc7ad");

  drawRoomTitle(
    "Аудитория № 2",
    "Теоретическая и прикладная филология",
    "#49634d"
  );

  // Декоративные панели на стенах
  //roomRect(100, 120, 155, 115, "#9c8157", "#72583c", 3);
  //roomRect(108, 128, 139, 99, "#e8dfc8", "#c0a780", 2);

  //roomRect(645, 120, 155, 115, "#9c8157", "#72583c", 3);
  //roomRect(653, 128, 139, 99, "#e8dfc8", "#c0a780", 2);

  // Декор панелей
  //roomText("📖", 178, 185, 42, "#49634d");
  //roomText("📖", 723, 185, 42, "#49634d");

  // Левая панель
  roomRect(15,   120, 155, 115, "#9c8157", "#72583c", 3);
  roomRect(23,   128, 139,  99, "#e8dfc8", "#c0a780", 2);
  roomText("📖", 85, 185, 42, "#49634d");   // x сдвинут на -108

  // Правая панель
  roomRect(735, 120, 155, 115, "#9c8157", "#72583c", 3); // не меняется, если холст 800
  roomRect(743, 128, 139,  99, "#e8dfc8", "#c0a780", 2);
  roomText("📖", 813, 185, 42, "#49634d");

  // Центральный большой стол для семинаров
  drawDesk(300, 255, 300, 75, "#68472f");

  // Столешница — материалы и книги
  roomRect(335, 225, 85, 24, "#38566b");
  roomRect(335, 219, 85, 7, "#d7bd91");

  roomRect(455, 225, 90, 24, "#8e4639");
  roomRect(455, 219, 90, 7, "#d7bd91");

  // Листы бумаги
  roomRect(410, 260, 65, 38, "#eadfc8", "#b49a76", 1);

  // Стулья вокруг стола
  roomRect(335, 345, 55, 35, "#49634d", "#344b39", 2, 5);
  roomRect(510, 345, 55, 35, "#49634d", "#344b39", 2, 5);

  roomRect(260, 275, 35, 55, "#49634d", "#344b39", 2, 5);
  roomRect(605, 275, 35, 55, "#49634d", "#344b39", 2, 5);

  // Шкаф с учебными материалами слева
  roomRect(45, 260, 135, 155, "#68472f", "#4e3526", 3);
  roomRect(55, 270, 115, 42, "#bda17a", "#68472f", 2);
  roomRect(55, 318, 115, 42, "#bda17a", "#68472f", 2);
  roomRect(55, 366, 115, 39, "#bda17a", "#68472f", 2);

  // Книги на полках
  roomRect(65, 278, 15, 29, "#8e4639");
  roomRect(83, 280, 12, 27, "#38566b");
  roomRect(99, 275, 17, 32, "#49634d");
  roomRect(120, 282, 13, 25, "#b68d52");
  roomRect(138, 278, 20, 29, "#73527b");

  roomRect(65, 326, 17, 29, "#38566b");
  roomRect(86, 323, 12, 32, "#8e4639");
  roomRect(102, 329, 18, 26, "#b68d52");
  roomRect(125, 324, 14, 31, "#49634d");
  roomRect(145, 330, 15, 25, "#73527b");

  roomRect(65, 373, 18, 28, "#49634d");
  roomRect(87, 370, 14, 31, "#b68d52");
  roomRect(106, 375, 19, 26, "#38566b");
  roomRect(130, 372, 13, 29, "#8e4639");
  roomRect(147, 377, 12, 24, "#73527b");

  // Шкаф с папками справа
  //roomRect(720, 260, 135, 155, "#68472f", "#4e3526", 3);
  //roomRect(730, 270, 115, 42, "#bda17a", "#68472f", 2);
  //roomRect(730, 318, 115, 42, "#bda17a", "#68472f", 2);
  //roomRect(730, 366, 115, 39, "#bda17a", "#68472f", 2);

  // Папки и материалы
  //roomRect(740, 277, 20, 29, "#8e4639");
  //roomRect(763, 280, 17, 26, "#38566b");
  //roomRect(784, 275, 22, 31, "#49634d");
  //roomRect(810, 282, 17, 24, "#b68d52");

  //roomRect(740, 325, 17, 29, "#49634d");
  //roomRect(761, 322, 23, 32, "#b68d52");
  //roomRect(789, 329, 16, 25, "#38566b");
  //roomRect(810, 324, 18, 30, "#8e4639");

  //roomRect(740, 373, 21, 28, "#38566b");
  //roomRect(766, 370, 17, 31, "#8e4639");
  //roomRect(787, 375, 20, 26, "#b68d52");
  //roomRect(812, 372, 15, 29, "#49634d");


  // Растения у шкафов
  roomRect(185, 390, 35, 35, "#8b6d49");
  roomText("❁", 202, 385, 34, "#d2aa1a");

  roomRect(680, 390, 35, 35, "#8b6d49");
  roomText("❁", 697, 385, 34, "#d2aa1a");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

function drawTextLabRoom() {
  // Светлая современная аудитория
  drawRoomBackground("#c9d8d5", "#837b70", "#a9c6bf");

  drawRoomTitle(
    "Аудитория № 3",
    "Теоретическая и прикладная филология",
    "#426477"
  );

  // Большое окно на задней стене
  roomRect(300, 105, 300, 150, "#607c79", "#8c7651", 5);
  roomRect(310, 115, 280, 130, "#dcebe8", "#edf0e5", 3);

  // Рамы окна
  roomRect(440, 115, 10, 130, "#8c7651");
  roomRect(310, 175, 280, 8, "#8c7651");

  // Подоконник
  roomRect(285, 250, 330, 18, "#8c7651", "#72583c", 2);

  // Растения на подоконнике
  roomRect(325, 225, 25, 30, "#8b6d49");
  roomText("✾", 337, 225, 30, "#6d9872");

  roomRect(550, 225, 25, 30, "#8b6d49");
  roomText("✾", 562, 225, 30, "#6d9872");

  // Декоративные панели на стенах
  //roomRect(70, 125, 150, 105, "#8c7651", "#72583c", 3);
  //roomRect(80, 135, 130, 85, "#e8dfc8", "#c0a780", 2);

  //roomText("✦", 145, 185, 38, "#426477");

  //roomRect(680, 125, 150, 105, "#8c7651", "#72583c", 3);
  //roomRect(690, 135, 130, 85, "#e8dfc8", "#c0a780", 2);

  //roomText("✦", 755, 185, 38, "#426477");

  // Кафедра преподавателя
  drawDesk(350, 285, 200, 60, "#68472f");

  // Книги на кафедре
  roomRect(380, 255, 65, 22, "#38566b");
  roomRect(380, 249, 65, 7, "#d7bd91");

  roomRect(455, 255, 65, 22, "#8e4639");
  roomRect(455, 249, 65, 7, "#d7bd91");

  // Ряды студенческих парт
  drawDesk(150, 390, 155, 48, "#856044");
  //drawDesk(375, 390, 155, 48, "#856044");
  drawDesk(600, 390, 155, 48, "#856044");

  drawDesk(150, 475, 155, 48, "#856044");
  //drawDesk(375, 475, 155, 48, "#856044");
  drawDesk(600, 475, 155, 48, "#856044");

  // Стулья
  roomRect(190, 440, 55, 30, "#426477", "#344b55", 2, 5);
  //roomRect(415, 440, 55, 30, "#426477", "#344b55", 2, 5);
  roomRect(640, 440, 55, 30, "#426477", "#344b55", 2, 5);

  roomRect(190, 525, 55, 30, "#426477", "#344b55", 2, 5);
  //roomRect(415, 525, 55, 30, "#426477", "#344b55", 2, 5);
  roomRect(640, 525, 55, 30, "#426477", "#344b55", 2, 5);

  // Учебные материалы на партах
  roomRect(185, 365, 55, 17, "#e8dfc8", "#c0a780", 1);
  //roomRect(410, 365, 55, 17, "#e8dfc8", "#c0a780", 1);
  roomRect(635, 365, 55, 17, "#e8dfc8", "#c0a780", 1);

  roomRect(185, 450, 55, 17, "#e8dfc8", "#c0a780", 1);
  //roomRect(410, 450, 55, 17, "#e8dfc8", "#c0a780", 1);
  roomRect(635, 450, 55, 17, "#e8dfc8", "#c0a780", 1);

  // Небольшие шкафы по бокам
  roomRect(45, 290, 90, 115, "#68472f", "#4e3526", 3);

  roomRect(55, 300, 70, 30, "#bda17a", "#68472f", 2);
  roomRect(55, 335, 70, 30, "#bda17a", "#68472f", 2);
  roomRect(55, 370, 70, 25, "#bda17a", "#68472f", 2);

  roomRect(65, 305, 12, 23, "#38566b");
  roomRect(80, 302, 15, 26, "#8e4639");
  roomRect(98, 306, 12, 22, "#49634d");

  roomRect(65, 340, 15, 23, "#b68d52");
  roomRect(83, 337, 12, 26, "#38566b");
  roomRect(100, 341, 14, 22, "#8e4639");

  //roomRect(765, 290, 90, 115, "#68472f", "#4e3526", 3);

  //roomRect(775, 300, 70, 30, "#bda17a", "#68472f", 2);
  //roomRect(775, 335, 70, 30, "#bda17a", "#68472f", 2);
  //roomRect(775, 370, 70, 25, "#bda17a", "#68472f", 2);

  //roomRect(785, 305, 12, 23, "#8e4639");
  //roomRect(800, 302, 15, 26, "#49634d");
  //roomRect(818, 306, 12, 22, "#38566b");

  //roomRect(785, 340, 15, 23, "#38566b");
  //roomRect(803, 337, 12, 26, "#b68d52");
  //roomRect(820, 341, 14, 22, "#8e4639");

  // Растения в углах
  roomRect(145, 525, 35, 35, "#8b6d49");
  roomText("❃", 162, 520, 34, "#d81f4d");

  roomRect(725, 525, 35, 35, "#8b6d49");
  roomText("❃", 742, 520, 34, "#d81f4d");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

// ============================================
// ЖУРНАЛИСТИКА
// ============================================

function drawNewsroom() {
  // Современная редакция
  drawRoomBackground("#e5d2c0", "#8d7865", "#d8bba2");

  drawRoomTitle(
    "Аудитория № 1",
    "Журналистика",
    "#8c3b32"
  );

  // Декоративные панели на стене
  //roomRect(65, 120, 145, 100, "#8b6747", "#60452f", 3);
  //roomRect(75, 130, 125, 80, "#f0dfbd", "#c3a77f", 2);

  //roomText("✦", 137, 180, 38, "#8c3b32");

  //roomRect(690, 120, 145, 100, "#8b6747", "#60452f", 3);
  //roomRect(700, 130, 125, 80, "#f0dfbd", "#c3a77f", 2);

  //roomText("✦", 762, 180, 38, "#8c3b32");

  // Центральный редакционный стол
  drawDesk(280, 260, 340, 70, "#68472f");

  // Компьютер
  roomRect(365, 205, 115, 75, "#39434a", "#252c31", 3, 5);
  roomRect(374, 214, 97, 56, "#b7d0d2", "#697d80", 2, 3);

  // Экран — графические элементы интерфейса
  roomRect(384, 224, 75, 5, "#8c3b32", "none", 0, 2);
  roomRect(384, 235, 65, 4, "#607c79", "none", 0, 2);
  roomRect(384, 245, 78, 4, "#607c79", "none", 0, 2);
  roomRect(384, 255, 48, 4, "#607c79", "none", 0, 2);

  // Подставка монитора
  roomRect(410, 280, 25, 12, "#39434a");
  roomRect(395, 290, 55, 6, "#39434a");

  // Клавиатура
  roomRect(380, 305, 90, 12, "#39434a", "#252c31", 1, 3);

  // Блокнот
  roomRect(300, 290, 65, 40, "#f0dfbd", "#8b6747", 2);
  roomRect(310, 300, 45, 4, "#9b8b74");
  roomRect(310, 309, 45, 4, "#9b8b74");
  roomRect(310, 318, 35, 4, "#9b8b74");

  // Кружка
  roomRect(510, 295, 24, 27, "#8c3b32", "#60452f", 2, 4);
  roomRect(532, 301, 10, 14, "none", "#8c3b32", 3, 5);

  // Редакционные рабочие места слева
  drawDesk(100, 365, 190, 55, "#856044");

  // Монитор
  roomRect(145, 320, 85, 60, "#39434a", "#252c31", 3, 4);
  roomRect(153, 328, 69, 43, "#b7d0d2", "#697d80", 2, 3);
  roomRect(165, 337, 45, 4, "#8c3b32", "none", 0, 2);
  roomRect(165, 346, 50, 4, "#607c79", "none", 0, 2);
  roomRect(165, 355, 40, 4, "#607c79", "none", 0, 2);

  roomRect(178, 380, 20, 10, "#39434a");
  roomRect(165, 390, 45, 5, "#39434a");

  // Газеты и бумаги
  //roomRect(110, 345, 65, 35, "#f5e8d0", "#8b6747", 1);
  //roomRect(118, 352, 48, 4, "#9b8b74");
  //roomRect(118, 361, 48, 4, "#9b8b74");
  //roomRect(118, 370, 35, 4, "#9b8b74");

  // Рабочее место справа
  //drawDesk(610, 365, 190, 55, "#856044");

  // Фотоаппарат на столе
  //roomRect(665, 340, 55, 35, "#39434a", "#252c31", 3, 5);
  //roomRect(678, 330, 25, 12, "#39434a", "#252c31", 2, 3);
  //roomRect(682, 348, 20, 20, "#b7d0d2", "#252c31", 3, 10);

  // Бумаги
  roomRect(730, 345, 55, 40, "#f0dfbd", "#8b6747", 1);
  roomRect(737, 353, 40, 4, "#9b8b74");
  roomRect(737, 362, 40, 4, "#9b8b74");
  roomRect(737, 371, 30, 4, "#9b8b74");

  // Стулья
  roomRect(145, 430, 75, 40, "#8c3b32", "#60452f", 3, 6);
  //roomRect(655, 430, 75, 40, "#8c3b32", "#60452f", 3, 6);

  // Стеллаж с газетами и журналами
  roomRect(35, 250, 75, 160, "#68472f", "#4e3526", 3);

  roomRect(43, 260, 59, 40, "#bda17a", "#68472f", 2);
  roomRect(43, 305, 59, 40, "#bda17a", "#68472f", 2);
  roomRect(43, 350, 59, 50, "#bda17a", "#68472f", 2);

  // Газеты
  roomRect(48, 266, 12, 30, "#f0dfbd");
  roomRect(63, 264, 14, 32, "#8c3b32");
  roomRect(80, 269, 15, 27, "#f0dfbd");

  roomRect(48, 311, 15, 30, "#38566b");
  roomRect(67, 308, 12, 33, "#f0dfbd");
  roomRect(83, 313, 12, 28, "#8c3b32");

  roomRect(48, 357, 14, 38, "#8c3b32");
  roomRect(66, 355, 14, 40, "#f0dfbd");
  roomRect(84, 360, 12, 35, "#38566b");

  // Растения
  //roomRect(245, 410, 35, 35, "#8b6d49");
  //roomText("✿", 262, 405, 34, "#6d9872");

  //roomRect(820, 410, 35, 35, "#8b6d49");
  //roomText("✿", 837, 405, 34, "#6d9872");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

function drawHeadlineRoom() {
  // Фотостудия факультета журналистики
  drawRoomBackground("#d6d8d4", "#817b75", "#c0c9ca");

  drawRoomTitle(
    "Аудитория № 2",
    "Журналистика",
    "#426477"
  );

  // Фон для фотосъёмки
  roomRect(230, 115, 440, 245, "#526b78", "#8b6747", 5);

  // Центральный фотополотн
  roomRect(250, 130, 400, 210, "#dce3e5", "#b0bec4", 2);

  // Декоративные складки фона
  roomRect(260, 130, 12, 210, "#c5d0d4", "none", 0);
  roomRect(628, 130, 12, 210, "#c5d0d4", "none", 0);

  // Стойки фотозоны
  roomRect(215, 110, 15, 260, "#39434a", "#252c31", 2);
  roomRect(670, 110, 15, 260, "#39434a", "#252c31", 2);

  roomRect(200, 360, 45, 12, "#39434a", "#252c31", 2);
  roomRect(655, 360, 45, 12, "#39434a", "#252c31", 2);

  // Профессиональная камера на штативе
  roomRect(420, 205, 75, 50, "#39434a", "#252c31", 3, 5);
  roomRect(435, 190, 35, 18, "#39434a", "#252c31", 2, 4);

  // Объектив
  roomRect(490, 215, 35, 30, "#252c31", "#39434a", 3, 12);
  roomRect(497, 221, 20, 18, "#b7d0d2", "#252c31", 2, 10);

  // Видоискатель
  roomRect(450, 180, 20, 12, "#252c31", "#39434a", 2, 3);

  // Штатив
  roomRect(450, 255, 15, 75, "#39434a");
  roomRect(455, 320, 8, 55, "#39434a");

  roomRect(455, 365, 8, 65, "#39434a");
  roomRect(455, 365, 8, 65, "#39434a");

  // Ножки штатива
  addLine(sceneLayer, 459, 375, 420, 435, {
    stroke: "#39434a",
    "stroke-width": 7,
    "stroke-linecap": "round"
  });

  addLine(sceneLayer, 459, 375, 500, 435, {
    stroke: "#39434a",
    "stroke-width": 7,
    "stroke-linecap": "round"
  });

  addLine(sceneLayer, 459, 375, 459, 440, {
    stroke: "#39434a",
    "stroke-width": 7,
    "stroke-linecap": "round"
  });

  // Студийный свет слева
  roomRect(105, 175, 65, 85, "#39434a", "#252c31", 3, 8);
  roomRect(115, 185, 45, 65, "#f2e7c9", "#b6a27e", 2, 6);

  roomRect(130, 260, 15, 80, "#39434a");
  roomRect(135, 330, 8, 50, "#39434a");

  // Ножки световой стойки
  addLine(sceneLayer, 139, 365, 110, 410, {
    stroke: "#39434a",
    "stroke-width": 5,
    "stroke-linecap": "round"
  });

  addLine(sceneLayer, 139, 365, 168, 410, {
    stroke: "#39434a",
    "stroke-width": 5,
    "stroke-linecap": "round"
  });

  // Студийный свет справа
  //roomRect(730, 175, 65, 85, "#39434a", "#252c31", 3, 8);
  //roomRect(740, 185, 45, 65, "#f2e7c9", "#b6a27e", 2, 6);

  //roomRect(755, 260, 15, 80, "#39434a");
  //roomRect(760, 330, 8, 50, "#39434a");

  addLine(sceneLayer, 764, 365, 735, 410, {
    stroke: "#39434a",
    "stroke-width": 5,
    "stroke-linecap": "round"
  });

  addLine(sceneLayer, 764, 365, 793, 410, {
    stroke: "#39434a",
    "stroke-width": 5,
    "stroke-linecap": "round"
  });

  // Стол с техникой
  drawDesk(285, 390, 330, 60, "#68472f");

  // Ноутбук
  roomRect(380, 345, 100, 60, "#39434a", "#252c31", 3, 4);
  roomRect(388, 353, 84, 44, "#b7d0d2", "#697d80", 2, 3);

  // Графика на экране
  roomRect(397, 362, 66, 4, "#8c3b32", "none", 0, 2);
  roomRect(397, 371, 55, 4, "#607c79", "none", 0, 2);
  roomRect(397, 380, 62, 4, "#607c79", "none", 0, 2);

  // Карты памяти и мелкая техника
  roomRect(500, 370, 28, 20, "#39434a", "#252c31", 2, 3);
  roomRect(535, 370, 28, 20, "#8c3b32", "#60452f", 2, 3);

  // Стул фотографа
  roomRect(380, 460, 150, 35, "#426477", "#344b55", 3, 7);
  roomRect(395, 495, 12, 45, "#39434a");
  roomRect(505, 495, 12, 45, "#39434a");

  // Полка с фототехникой
  roomRect(45, 300, 100, 120, "#68472f", "#4e3526", 3);
  roomRect(55, 310, 80, 30, "#bda17a", "#68472f", 2);
  roomRect(55, 345, 80, 30, "#bda17a", "#68472f", 2);
  roomRect(55, 380, 80, 30, "#bda17a", "#68472f", 2);

  // Объективы и оборудование на полке
  roomRect(65, 315, 25, 20, "#39434a", "#252c31", 2, 5);
  roomRect(100, 315, 25, 20, "#8c3b32", "#60452f", 2, 5);

  roomRect(65, 350, 25, 20, "#38566b", "#252c31", 2, 5);
  roomRect(100, 350, 25, 20, "#39434a", "#252c31", 2, 5);

  roomRect(65, 385, 25, 20, "#8c3b32", "#60452f", 2, 5);
  roomRect(100, 385, 25, 20, "#38566b", "#252c31", 2, 5);

  // Растения
  roomRect(175, 440, 35, 35, "#8b6d49");
  roomText("✿", 192, 435, 34, "#6d9872");

  roomRect(690, 440, 35, 35, "#8b6d49");
  roomText("✿", 707, 435, 34, "#6d9872");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

function drawMediaStudio() {
  // Радиостудия / студия подкастов
  drawRoomBackground("#bfcbd4", "#777b80", "#a7bac9");

  drawRoomTitle(
    "Аудитория № 3",
    "Журналистика",
    "#426477"
  );

  // Акустические панели на стенах
  roomRect(65, 120, 150, 115, "#465968", "#303f4b", 3, 5);

  // Рельеф панелей
  for (let i = 0; i < 5; i++) {
    roomRect(78 + i * 25, 132, 12, 90, "#627887", "none", 0, 3);
  }

  roomRect(685, 120, 150, 115, "#465968", "#303f4b", 3, 5);

  for (let i = 0; i < 5; i++) {
    roomRect(698 + i * 25, 132, 12, 90, "#627887", "none", 0, 3);
  }

  // Дополнительные акустические панели
  roomRect(270, 115, 115, 75, "#526b78", "#303f4b", 3, 5);

  for (let i = 0; i < 4; i++) {
    roomRect(282 + i * 24, 125, 10, 55, "#718b9a", "none", 0, 3);
  }

  roomRect(515, 115, 115, 75, "#526b78", "#303f4b", 3, 5);

  for (let i = 0; i < 4; i++) {
    roomRect(527 + i * 24, 125, 10, 55, "#718b9a", "none", 0, 3);
  }

  // Студийный стол
  drawDesk(270, 285, 360, 75, "#68472f");

  // Звуковой микшер
  roomRect(340, 230, 220, 65, "#303b44", "#20262b", 3, 6);

  // Панель микшера
  roomRect(350, 240, 200, 45, "#52616c", "#20262b", 2, 4);

  // Каналы микшера
  for (let i = 0; i < 8; i++) {
    const x = 360 + i * 23;

    // Регуляторы
    roomRect(x, 247, 8, 8, "#c0c9ca", "#303b44", 1, 4);
    roomRect(x, 260, 8, 8, "#b68d52", "#303b44", 1, 4);

    // Фейдеры
    roomRect(x + 1, 273, 6, 8, "#d6d8d4", "#303b44", 1, 2);
  }

  // Индикаторы уровня звука
  roomRect(535, 245, 8, 32, "#8c3b32", "none", 0, 2);
  roomRect(525, 245, 8, 32, "#b68d52", "none", 0, 2);
  roomRect(515, 245, 8, 32, "#6d9872", "none", 0, 2);

  // Мониторинг звука — колонки
  roomRect(210, 230, 50, 75, "#303b44", "#20262b", 3, 5);
  roomRect(220, 240, 30, 25, "#627887", "#20262b", 2, 15);
  roomRect(222, 275, 26, 20, "#252a2e", "#20262b", 2, 12);

  roomRect(640, 230, 50, 75, "#303b44", "#20262b", 3, 5);
  roomRect(650, 240, 30, 25, "#627887", "#20262b", 2, 15);
  roomRect(652, 275, 26, 20, "#252a2e", "#20262b", 2, 12);

  // Микрофон ведущего слева
  roomRect(300, 200, 18, 55, "#303b44", "#20262b", 2, 5);
  roomRect(285, 185, 48, 30, "#52616c", "#20262b", 3, 12);

  // Сетка микрофона
  for (let i = 0; i < 4; i++) {
    addLine(sceneLayer, 291 + i * 9, 190, 291 + i * 9, 210, {
      stroke: "#8295a1",
      "stroke-width": 1
    });
  }

  // Стойка микрофона
  addLine(sceneLayer, 309, 255, 309, 315, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  addLine(sceneLayer, 309, 315, 280, 330, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  addLine(sceneLayer, 309, 315, 338, 330, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  // Микрофон ведущего справа
  roomRect(585, 200, 18, 55, "#303b44", "#20262b", 2, 5);
  roomRect(570, 185, 48, 30, "#52616c", "#20262b", 3, 12);

  for (let i = 0; i < 4; i++) {
    addLine(sceneLayer, 576 + i * 9, 190, 576 + i * 9, 210, {
      stroke: "#8295a1",
      "stroke-width": 1
    });
  }

  // Стойка второго микрофона
  addLine(sceneLayer, 594, 255, 594, 315, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  addLine(sceneLayer, 594, 315, 565, 330, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  addLine(sceneLayer, 594, 315, 623, 330, {
    stroke: "#303b44",
    "stroke-width": 5
  });

  // Наушники слева на столе
  roomRect(370, 300, 55, 12, "#303b44", "#20262b", 2, 5);
  roomRect(370, 300, 10, 22, "#303b44", "#20262b", 2, 4);
  roomRect(415, 300, 10, 22, "#303b44", "#20262b", 2, 4);

  // Блокнот ведущего
  roomRect(450, 300, 70, 40, "#e8dfc8", "#8b6747", 2);
  roomRect(460, 310, 45, 4, "#9b8b74");
  roomRect(460, 320, 45, 4, "#9b8b74");
  roomRect(460, 330, 35, 4, "#9b8b74");

  // Кружка
  roomRect(530, 305, 25, 30, "#8c3b32", "#60452f", 2, 5);
  roomRect(550, 312, 12, 15, "none", "#8c3b32", 3, 5);

  // Студийные кресла
  roomRect(330, 380, 90, 45, "#426477", "#344b55", 3, 8);
  roomRect(480, 380, 90, 45, "#426477", "#344b55", 3, 8);

  // Ножки кресел
  roomRect(345, 425, 8, 35, "#303b44");
  roomRect(397, 425, 8, 35, "#303b44");

  roomRect(495, 425, 8, 35, "#303b44");
  roomRect(547, 425, 8, 35, "#303b44");

  // Стеллаж с оборудованием слева
  roomRect(45, 285, 100, 145, "#68472f", "#4e3526", 3);

  roomRect(55, 295, 80, 38, "#bda17a", "#68472f", 2);
  roomRect(55, 340, 80, 38, "#bda17a", "#68472f", 2);
  roomRect(55, 385, 80, 35, "#bda17a", "#68472f", 2);

  // Аудиооборудование на полках
  roomRect(65, 303, 25, 23, "#303b44", "#20262b", 2, 4);
  roomRect(100, 303, 25, 23, "#52616c", "#20262b", 2, 4);

  roomRect(65, 348, 25, 23, "#8c3b32", "#60452f", 2, 4);
  roomRect(100, 348, 25, 23, "#303b44", "#20262b", 2, 4);

  roomRect(65, 393, 25, 20, "#52616c", "#20262b", 2, 4);
  roomRect(100, 393, 25, 20, "#8c3b32", "#60452f", 2, 4);

  // Стеллаж справа — книги и материалы
  //roomRect(755, 285, 100, 145, "#68472f", "#4e3526", 3);

  //roomRect(765, 295, 80, 38, "#bda17a", "#68472f", 2);
  //roomRect(765, 340, 80, 38, "#bda17a", "#68472f", 2);
  //roomRect(765, 385, 80, 35, "#bda17a", "#68472f", 2);

  // Книги и папки
  roomRect(775, 302, 12, 27, "#8c3b32");
  roomRect(792, 300, 15, 29, "#38566b");
  roomRect(811, 304, 12, 25, "#49634d");
  roomRect(828, 300, 12, 29, "#b68d52");

  //roomRect(775, 347, 15, 27, "#38566b");
  //roomRect(794, 345, 12, 29, "#8c3b32");
  //roomRect(810, 348, 16, 26, "#b68d52");
  //roomRect(830, 345, 10, 29, "#49634d");

  // Растения в студии
  //roomRect(170, 430, 35, 35, "#8b6d49");
  //roomText("✿", 187, 425, 34, "#6d9872");

  //roomRect(695, 430, 35, 35, "#8b6d49");
  //roomText("✿", 712, 425, 34, "#6d9872");

  // Игровой объект и выход
  drawTaskDesk();
  drawExitDoor();
}

// ============================================
// ИНОСТРАННЫЕ ЯЗЫКИ
// ============================================

function drawLanguageClassroom() {
  drawRoomBackground("#d6e0d8", "#8a8275", "#b9d2c4");

  drawRoomTitle("Аудитория № 1", "Иностранные языки", "#507b73");

  // ─── Большие окна слева ───
  roomRect(35, 115, 125, 245, "#dcecf0", "#7e9999", 5, 4);
  roomRect(48, 128, 48, 105, "#b9d9e5", "#91a9aa", 2, 2);
  roomRect(103, 128, 44, 105, "#b9d9e5", "#91a9aa", 2, 2);
  roomRect(48, 244, 48, 102, "#c6e0e5", "#91a9aa", 2, 2);
  roomRect(103, 244, 44, 102, "#c6e0e5", "#91a9aa", 2, 2);

  // Перекладины окон
  roomRect(94, 120, 8, 235, "#8a8275", "#8a8275", 1);
  roomRect(40, 235, 115, 8, "#8a8275", "#8a8275", 1);

  // Подоконник
  roomRect(30, 355, 135, 15, "#b5a38a", "#786b5d", 2, 3);

  // Цветок на подоконнике
  roomRect(65, 327, 35, 27, "#b78365", "#765d4b", 2, 3);
  svgEl("ellipse", { cx: 82, cy: 319, rx: 15, ry: 18, fill: "#77a57c" });
  svgEl("ellipse", { cx: 67, cy: 313, rx: 11, ry: 15, fill: "#91bc91" });
  svgEl("ellipse", { cx: 96, cy: 311, rx: 11, ry: 15, fill: "#91bc91" });

  // ─── Карта мира ───
  roomRect(220, 120, 455, 190, "#e9e5d1", "#9a8965", 5, 8);

  // Рамка карты
  roomRect(230, 130, 435, 170, "#f2ecd9", "#c1ad89", 2, 4);

  // Заголовок карты
  roomText("WORLD MAP", 445, 155, 17, "#648275");

  // Условные континенты
  svgEl("ellipse", {
    cx: 320, cy: 198, rx: 60, ry: 32,
    fill: "#91b59a"
  });

  svgEl("ellipse", {
    cx: 350, cy: 232, rx: 30, ry: 52,
    fill: "#91b59a"
  });

  svgEl("ellipse", {
    cx: 435, cy: 195, rx: 38, ry: 23,
    fill: "#91b59a"
  });

  svgEl("ellipse", {
    cx: 470, cy: 218, rx: 30, ry: 52,
    fill: "#91b59a"
  });

  svgEl("ellipse", {
    cx: 540, cy: 200, rx: 83, ry: 37,
    fill: "#91b59a"
  });

  svgEl("ellipse", {
    cx: 600, cy: 250, rx: 36, ry: 20,
    fill: "#91b59a"
  });

  // ─── Флаги ───
  // Великобритания
  roomRect(245, 330, 65, 42, "#ffffff", "#8c9692", 2);
  roomRect(270, 330, 15, 42, "#315b96", "#315b96", 1);
  roomRect(245, 343, 65, 15, "#315b96", "#315b96", 1);
  roomRect(272, 330, 10, 42, "#ffffff", "#ffffff", 1);
  roomRect(245, 345, 65, 10, "#ffffff", "#ffffff", 1);
  roomRect(274, 330, 6, 42, "#c84d52", "#c84d52", 1);
  roomRect(245, 347, 65, 6, "#c84d52", "#c84d52", 1);

  // Франция
  roomRect(330, 330, 65, 42, "#ffffff", "#8c9692", 2);
  roomRect(330, 330, 22, 42, "#5077a9", "#5077a9", 1);
  roomRect(373, 330, 22, 42, "#d86d69", "#d86d69", 1);

  // Германия
  roomRect(415, 330, 65, 42, "#ffffff", "#8c9692", 2);
  roomRect(417, 332, 61, 12, "#414141", "#414141", 1);
  roomRect(417, 344, 61, 12, "#bd5651", "#bd5651", 1);
  roomRect(417, 356, 61, 14, "#e4c66b", "#e4c66b", 1);

  // Испания
  roomRect(500, 330, 65, 42, "#ffffff", "#8c9692", 2);
  roomRect(502, 332, 61, 9, "#bd5651", "#bd5651", 1);
  roomRect(502, 341, 61, 22, "#e6c76c", "#e6c76c", 1);
  roomRect(502, 363, 61, 7, "#bd5651", "#bd5651", 1);

 // ─── Япония ───
roomRect(585, 330, 65, 42, "#ffffff", "#8c9692", 2);

// Красный круг — солнце
svgEl("circle", {
  cx: 617.5,
  cy: 351,
  r: 12,
  fill: "#bc4545"
});

  // ─── Книжные шкафы ───
  // Левый шкаф
  roomRect(175, 125, 40, 255, "#ad8666", "#755a45", 4, 4);
  roomRect(182, 138, 26, 55, "#d3b99b", "#755a45", 2);
  roomRect(182, 200, 26, 55, "#d3b99b", "#755a45", 2);
  roomRect(182, 262, 26, 55, "#d3b99b", "#755a45", 2);

  // Книги
  roomRect(185, 148, 5, 36, "#597b87", "#597b87", 1);
  roomRect(191, 143, 6, 41, "#bd7a67", "#bd7a67", 1);
  roomRect(198, 151, 7, 33, "#d8bd77", "#d8bd77", 1);

  roomRect(185, 212, 6, 35, "#788c68", "#788c68", 1);
  roomRect(192, 205, 7, 42, "#a36d87", "#a36d87", 1);
  roomRect(200, 216, 5, 31, "#597b87", "#597b87", 1);

  roomRect(185, 274, 7, 36, "#bd7a67", "#bd7a67", 1);
  roomRect(193, 268, 6, 42, "#d8bd77", "#d8bd77", 1);
  roomRect(200, 280, 5, 30, "#788c68", "#788c68", 1);

  // ─── Правый шкаф ───
  roomRect(680, 125, 40, 255, "#ad8666", "#755a45", 4, 4);
  roomRect(687, 138, 26, 55, "#d3b99b", "#755a45", 2);
  roomRect(687, 200, 26, 55, "#d3b99b", "#755a45", 2);
  roomRect(687, 262, 26, 55, "#d3b99b", "#755a45", 2);

  roomRect(690, 147, 5, 37, "#bd7a67", "#bd7a67", 1);
  roomRect(696, 141, 6, 43, "#597b87", "#597b87", 1);
  roomRect(703, 152, 7, 32, "#d8bd77", "#d8bd77", 1);

  roomRect(690, 211, 6, 36, "#d8bd77", "#d8bd77", 1);
  roomRect(697, 204, 7, 43, "#788c68", "#788c68", 1);
  roomRect(705, 216, 5, 31, "#a36d87", "#a36d87", 1);

  roomRect(690, 274, 7, 36, "#597b87", "#597b87", 1);
  roomRect(698, 268, 6, 42, "#bd7a67", "#bd7a67", 1);
  roomRect(705, 280, 5, 30, "#d8bd77", "#d8bd77", 1);

  // ─── Глобус ───
  //svgEl("circle", {
    //cx: 785, cy: 210, r: 42,
    //fill: "#9bc5d4",
    //stroke: "#718c87",
    //strokeWidth: 4
  //});

  //svgEl("ellipse", {
    //cx: 785, cy: 210, rx: 18, ry: 42,
    //fill: "none",
    //stroke: "#718c87",
    //strokeWidth: 2
  //});

  //svgEl("ellipse", {
    //cx: 785, cy: 210, rx: 42, ry: 16,
    //fill: "none",
    //stroke: "#718c87",
    //strokeWidth: 2
  //});

  //svgEl("path", {
    //d: "M 770 180 Q 760 195 772 205 Q 760 220 778 235",
    //fill: "#83a98a",
    //stroke: "#83a98a",
    //strokeWidth: 3
  //});

  //svgEl("path", {
    //d: "M 795 185 Q 810 190 802 205 Q 815 220 798 230",
    //fill: "#83a98a",
    //stroke: "#83a98a",
    //strokeWidth: 3
  //});

  // Подставка глобуса
  //addLine(sceneLayer, 785, 250, 785, 270, "#7b6652", 5);
  //roomRect(765, 267, 40, 8, "#9c8063", "#725c47", 2, 3);

  // ─── Стол преподавателя ───
  roomRect(300, 405, 330, 72, "#b58b69", "#765b45", 4, 5);

  // Столешница
  roomRect(290, 395, 350, 18, "#d0ad87", "#765b45", 3, 4);

  // Ножки
  roomRect(315, 413, 14, 63, "#8d6b50", "#765b45", 2);
  roomRect(600, 413, 14, 63, "#8d6b50", "#765b45", 2);

  // Книги
  roomRect(335, 375, 65, 10, "#607c8b", "#607c8b", 1);
  roomRect(340, 365, 60, 10, "#c58b72", "#c58b72", 1);
  roomRect(345, 355, 55, 10, "#d8bd77", "#d8bd77", 1);

  // Ноутбук
  roomRect(480, 360, 70, 42, "#6f7f86", "#46545b", 3, 4);
  roomRect(487, 366, 56, 30, "#b7d0d8", "#46545b", 2, 2);
  roomRect(470, 402, 90, 7, "#8b999d", "#46545b", 2, 3);

  // Чашка
  roomRect(575, 377, 25, 24, "#eee5d3", "#9b8975", 2, 4);
  svgEl("circle", {
    cx: 603, cy: 388, r: 8,
    fill: "none",
    stroke: "#9b8975",
    strokeWidth: 3
  });

  // ─── Стул преподавателя ───
  roomRect(425, 420, 65, 50, "#6d8587", "#52696c", 3, 7);
  roomRect(435, 460, 12, 28, "#7c6957", "#7c6957", 1);
  roomRect(470, 460, 12, 28, "#7c6957", "#7c6957", 1);

  // ─── Декор ───
  // Постер справа
  //roomRect(755, 300, 100, 100, "#f0e8d5", "#9a8965", 3, 6);
  //roomText("HELLO!", 805, 330, 17, "#507b73");
  //roomText("BONJOUR", 805, 352, 13, "#bb7767");
  //roomText("GUTEN TAG", 805, 373, 11, "#6f8294");
  //roomText("HOLA", 805, 390, 13, "#b69b59");

  // Растение справа
  roomRect(820, 420, 42, 35, "#b78365", "#765d4b", 2, 5);
  svgEl("ellipse", { cx: 840, cy: 397, rx: 20, ry: 32, fill: "#7ca782" });
  svgEl("ellipse", { cx: 819, cy: 400, rx: 15, ry: 27, fill: "#95bd91" });
  svgEl("ellipse", { cx: 858, cy: 400, rx: 15, ry: 27, fill: "#95bd91" });
  svgEl("ellipse", { cx: 830, cy: 378, rx: 14, ry: 24, fill: "#6d9978" });

  // ─── Студенческие парты ───
  // Левая парта
  roomRect(70, 435, 115, 50, "#c7a47c", "#84674e", 3, 5);
  roomRect(80, 485, 10, 25, "#8d6b50", "#765b45", 1);
  roomRect(165, 485, 10, 25, "#8d6b50", "#765b45", 1);

  // Книги на парте
  roomRect(90, 418, 45, 10, "#607c8b", "#607c8b", 1);
  roomRect(95, 408, 40, 10, "#d8bd77", "#d8bd77", 1);

  // Правая парта
  roomRect(690, 440, 110, 45, "#c7a47c", "#84674e", 3, 5);
  roomRect(700, 485, 10, 25, "#8d6b50", "#765b45", 1);
  roomRect(780, 485, 10, 25, "#8d6b50", "#765b45", 1);

  // ─── Ковёр ───
  roomRect(270, 500, 380, 45, "#8ba9a0", "#718c87", 3, 8);
  roomRect(282, 510, 356, 25, "#c9d9ce", "#8ba9a0", 2, 5);

  // ─── Игровой объект ───
  drawTaskDesk();

  // ─── Выход ───
  drawExitDoor();
}

function drawTranslationRoom() {
  drawRoomBackground("#d8d2c3", "#81796e", "#c9bda4");

  drawRoomTitle(
    "Аудитория № 2",
    "Иностранные языки",
    "#806344");

  // ─── Большое окно ───
  roomRect(350, 115, 200, 130, "#c9e0e3", "#8a9388", 4, 5);

  // Рама
  roomRect(443, 120, 8, 120, "#9a8975", "#9a8975", 1);
  roomRect(355, 175, 190, 7, "#9a8975", "#9a8975", 1);

  // Подоконник
  roomRect(335, 245, 230, 12, "#b29a7d", "#796550", 2, 3);

  // ─── Книжные шкафы ───
  drawBookshelf(
    55, 130, 130, 280,
    ["#405c78", "#7b5447", "#657a56", "#b28c5a"]
  );

  //drawBookshelf(
    //715, 130, 130, 280,
    //["#405c78", "#7b5447", "#657a56", "#b28c5a"]
  //);

  // ─── Дополнительные книги на шкафах ───
  // Левый шкаф
  //roomRect(75, 145, 18, 45, "#b28c5a", "#b28c5a", 1);
  //roomRect(96, 150, 14, 40, "#405c78", "#405c78", 1);
  //roomRect(113, 140, 22, 50, "#7b5447", "#7b5447", 1);
  //roomRect(140, 155, 18, 35, "#657a56", "#657a56", 1);

  // Правый шкаф
  //roomRect(735, 145, 18, 45, "#657a56", "#657a56", 1);
  //roomRect(758, 150, 22, 40, "#7b5447", "#7b5447", 1);
  //roomRect(785, 140, 16, 50, "#b28c5a", "#b28c5a", 1);
  //roomRect(807, 155, 18, 35, "#405c78", "#405c78", 1);

  // ─── Картина на стене ───
  //roomRect(245, 125, 75, 85, "#e6dfcc", "#9a8975", 3, 5);

  // Абстрактная картина
  //svgEl("ellipse", {
    //cx: 282, cy: 168, rx: 24, ry: 29,
    //fill: "#b8a17a"
  //});

  //svgEl("ellipse", {
    //cx: 268, cy: 160, rx: 13, ry: 19,
    //fill: "#7b9b88"
  //});

  //svgEl("ellipse", {
    //cx: 293, cy: 178, rx: 13, ry: 17,
    //fill: "#b77f70"
  //});

  // ─── Настольная переводческая мастерская ───
  // Основной стол
  roomRect(235, 270, 430, 65, "#987451", "#6d4a32", 4, 6);

  // Столешница
  roomRect(220, 260, 460, 18, "#c0a17b", "#6d4a32", 3, 5);

  // Ножки стола
  roomRect(255, 325, 18, 65, "#76563d", "#6d4a32", 2);
  roomRect(625, 325, 18, 65, "#76563d", "#6d4a32", 2);

  // ─── Компьютер ───
  roomRect(390, 210, 100, 60, "#66767b", "#45555a", 3, 5);
  roomRect(398, 218, 84, 45, "#c6d9dc", "#45555a", 2, 3);

  // Подставка монитора
  roomRect(432, 270, 16, 10, "#66767b", "#45555a", 2);
  roomRect(415, 278, 50, 5, "#66767b", "#45555a", 2, 3);

  // Клавиатура
  roomRect(395, 290, 90, 12, "#d0c9b8", "#77736a", 2, 3);

  // ─── Настольная лампа слева ───
  roomRect(290, 220, 35, 7, "#8d795e", "#6d4a32", 2, 3);

  addLine(sceneLayer, 307, 220, 307, 188, {
  stroke: "#6d4a32",
  "stroke-width": 5
  });
  addLine(sceneLayer, 307, 188, 290, 177, {
  stroke: "#6d4a32",
  "stroke-width": 5
  });

  roomRect(275, 165, 32, 17, "#d9b779", "#8a704b", 2, 4);

  // ─── Настольная лампа справа ───
  roomRect(570, 220, 35, 7, "#8d795e", "#6d4a32", 2, 3);

  addLine(sceneLayer, 587, 220, 587, 190, {
  stroke: "#6d4a32",
  "stroke-width": 5
  });
  addLine(sceneLayer, 587, 190, 604, 178, {
  stroke: "#6d4a32",
  "stroke-width": 5
  });

  roomRect(592, 166, 32, 17, "#d9b779", "#8a704b", 2, 4);

  // ─── Словари и книги ───
  roomRect(280, 240, 80, 12, "#355c79", "#355c79", 1, 2);
  roomRect(285, 228, 70, 12, "#8c3b32", "#8c3b32", 1, 2);
  roomRect(290, 216, 65, 12, "#718258", "#718258", 1, 2);

  roomRect(530, 240, 80, 12, "#718258", "#718258", 1, 2);
  roomRect(535, 228, 70, 12, "#355c79", "#355c79", 1, 2);
  roomRect(540, 216, 65, 12, "#b28c5a", "#b28c5a", 1, 2);

  // ─── Бумаги и рукописи ───
  roomRect(350, 290, 35, 28, "#eee5d3", "#a38b65", 1, 3);
  roomRect(355, 295, 25, 2, "#b8aa91", "#b8aa91", 1);
  roomRect(355, 301, 25, 2, "#b8aa91", "#b8aa91", 1);
  roomRect(355, 307, 20, 2, "#b8aa91", "#b8aa91", 1);

  roomRect(500, 290, 35, 28, "#eee5d3", "#a38b65", 1, 3);
  roomRect(505, 295, 25, 2, "#b8aa91", "#b8aa91", 1);
  roomRect(505, 301, 25, 2, "#b8aa91", "#b8aa91", 1);
  roomRect(505, 307, 20, 2, "#b8aa91", "#b8aa91", 1);

  // ─── Кресла у стола ───
  roomRect(280, 345, 55, 35, "#74878b", "#53676b", 3, 6);
  roomRect(290, 380, 10, 30, "#77614c", "#77614c", 1);
  roomRect(320, 380, 10, 30, "#77614c", "#77614c", 1);

  roomRect(565, 345, 55, 35, "#74878b", "#53676b", 3, 6);
  roomRect(575, 380, 10, 30, "#77614c", "#77614c", 1);
  roomRect(605, 380, 10, 30, "#77614c", "#77614c", 1);

  // ─── Часы ───
  //svgEl("circle", {
    //cx: 670, cy: 165, r: 25,
    //fill: "#eee5d3",
    //stroke: "#9a8975",
    //strokeWidth: 3
  //});

  //addLine(sceneLayer, 670, 165, 670, 150, {
  //stroke: "#806344",
  //"stroke-width": 3});
  //addLine(sceneLayer, 670, 165, 682, 169, {
  //stroke: "#806344",
  //"stroke-width": 3});

  // ─── Декоративная табличка ───
  //roomRect(370, 130, 160, 35, "#e8dfc9", "#a38b65", 2, 5);
  //roomText("LANGUAGE", 450, 153, 16, "#806344");

  // ─── Растение ───
  roomRect(190, 400, 40, 40, "#b78365", "#765d4b", 2, 5);

  svgEl("ellipse", {
    cx: 210, cy: 385, rx: 20, ry: 28,
    fill: "#7ca782"
  });

  svgEl("ellipse", {
    cx: 192, cy: 378, rx: 15, ry: 24,
    fill: "#95bd91"
  });

  svgEl("ellipse", {
    cx: 228, cy: 378, rx: 15, ry: 24,
    fill: "#95bd91"
  });

  svgEl("ellipse", {
    cx: 208, cy: 365, rx: 13, ry: 23,
    fill: "#6d9978"
  });

  // ─── Дополнительный декор ───
  roomRect(665, 420, 45, 35, "#b78365", "#765d4b", 2, 5);

  svgEl("ellipse", {
    cx: 687, cy: 405, rx: 18, ry: 27,
    fill: "#7ca782"
  });

  svgEl("ellipse", {
    cx: 672, cy: 398, rx: 12, ry: 20,
    fill: "#95bd91"
  });

  svgEl("ellipse", {
    cx: 702, cy: 398, rx: 12, ry: 20,
    fill: "#95bd91"
  });

  // ─── Игровой объект ───
  drawTaskDesk();

  // ─── Выход ───
  drawExitDoor();
}

function drawCultureRoom() {
  drawRoomBackground("#d4d8cf", "#8b8273", "#b9c7b5");

  drawRoomTitle(
    "Аудитория № 3",
    "Иностранные языки",
    "#507b73");

  // ─── Окно ───
  //roomRect(55, 120, 150, 170, "#c9e0e3", "#87958b", 4, 5);

  // Рама окна
  //roomRect(125, 125, 8, 155, "#938474", "#938474", 1);
  //roomRect(60, 200, 140, 7, "#938474", "#938474", 1);

  // Подоконник
  //roomRect(45, 290, 170, 12, "#b49a7b", "#796550", 2, 3);

  // Цветок на подоконнике
  //roomRect(90, 265, 40, 25, "#b78365", "#765d4b", 2, 4);
  //svgEl("ellipse", { cx: 110, cy: 255, rx: 17, ry: 22, fill: "#7ca782" });
  //svgEl("ellipse", { cx: 94, cy: 248, rx: 13, ry: 19, fill: "#95bd91" });
  //svgEl("ellipse", { cx: 125, cy: 248, rx: 13, ry: 19, fill: "#95bd91" });

  // ─── Постеры на стене ───
  //roomRect(235, 120, 105, 110, "#eee5d3", "#9a8975", 3, 5);

  // Постер с архитектурой
  //roomRect(245, 132, 85, 85, "#c7d8d0", "#b4a58d", 1, 3);

  // Условный силуэт города
  //roomRect(250, 175, 18, 42, "#9a8975", "#9a8975", 1);
  //roomRect(270, 160, 22, 57, "#b78365", "#b78365", 1);
  //roomRect(295, 170, 15, 47, "#7b9b88", "#7b9b88", 1);
  //roomRect(315, 150, 12, 67, "#9a8975", "#9a8975", 1);

  // ─── Второй постер ───
  //roomRect(650, 125, 110, 100, "#eee5d3", "#9a8975", 3, 5);
  //roomText("EXPLORE", 705, 153, 16, "#507b73");
  //roomText("THE WORLD", 705, 175, 13, "#806344");

  // Декоративные линии
  //addLine(sceneLayer, 675, 190, 735, 190, "#b49a7b", 2);
  //addLine(sceneLayer, 685, 200, 725, 200, "#b49a7b", 2);

  // ─── Полки с сувенирами ───
  roomRect(270, 255, 370, 12, "#a78a68", "#745c45", 2, 3);
  roomRect(270, 315, 370, 12, "#a78a68", "#745c45", 2, 3);

  // Книги на верхней полке
  roomRect(290, 220, 18, 35, "#405c78", "#405c78", 1);
  roomRect(311, 225, 15, 30, "#7b5447", "#7b5447", 1);
  roomRect(329, 215, 20, 40, "#657a56", "#657a56", 1);
  roomRect(352, 225, 16, 30, "#b28c5a", "#b28c5a", 1);

  // Миниатюрная ваза
  roomRect(395, 230, 32, 25, "#b78365", "#765d4b", 2, 5);
  svgEl("ellipse", { cx: 411, cy: 230, rx: 12, ry: 4, fill: "#d3a284" });

  // Сувенир — маленький домик
  roomRect(460, 225, 40, 30, "#c7a47c", "#84674e", 2, 3);
  svgEl("path", {
    d: "M 455 225 L 480 205 L 505 225 Z",
    fill: "#b78365",
    stroke: "#84674e",
    strokeWidth: 2
  });

  // Книги
  roomRect(530, 220, 15, 35, "#7b5447", "#7b5447", 1);
  roomRect(548, 215, 18, 40, "#405c78", "#405c78", 1);
  roomRect(568, 225, 15, 30, "#657a56", "#657a56", 1);
  roomRect(585, 218, 20, 37, "#b28c5a", "#b28c5a", 1);

  // ─── Большой глобус ───
  svgEl("circle", {
    cx: 450, cy: 205, r: 75,
    fill: "#8db4c5",
    stroke: "#8c754e",
    strokeWidth: 6
  });

  // Линии глобуса
  svgEl("ellipse", {
    cx: 450, cy: 205, rx: 30, ry: 75,
    fill: "none",
    stroke: "#e8dfc5",
    strokeWidth: 3
  });

  svgEl("ellipse", {
    cx: 450, cy: 205, rx: 75, ry: 27,
    fill: "none",
    stroke: "#e8dfc5",
    strokeWidth: 3
  });

  // Континенты
  svgEl("path", {
    d: "M 400 155 Q 430 175 420 200 Q 390 215 405 240 Q 430 260 450 270 Q 485 240 475 215 Q 510 185 490 170 Z",
    fill: "#6d9872"
  });

  // Подставка глобуса
  roomRect(435, 280, 30, 55, "#8c6747", "#60452f", 3, 3);
  roomRect(410, 330, 80, 12, "#8c6747", "#60452f", 3, 4);

  // ─── Диван ───
  roomRect(270, 390, 360, 80, "#8b9c91", "#5e766a", 4, 12);

  // Спинка
  roomRect(280, 365, 340, 50, "#9eafa2", "#5e766a", 3, 10);

  // Подушки
  roomRect(295, 380, 70, 55, "#c5a47d", "#947653", 3, 9);
  roomRect(380, 380, 70, 55, "#b8c9bc", "#718c80", 3, 9);
  roomRect(465, 380, 70, 55, "#b78365", "#8c6048", 3, 9);
  roomRect(550, 380, 55, 55, "#c5a47d", "#947653", 3, 9);

  // Ножки дивана
  roomRect(295, 465, 15, 22, "#76563d", "#6d4a32", 1, 3);
  roomRect(590, 465, 15, 22, "#76563d", "#6d4a32", 1, 3);

  // ─── Кресло слева ───
  roomRect(100, 370, 115, 75, "#b78365", "#8c6048", 4, 12);
  roomRect(110, 345, 95, 55, "#c18f71", "#8c6048", 3, 10);

  // Подушка
  roomRect(125, 365, 65, 45, "#d8bd91", "#a38b65", 2, 8);

  // Ножки кресла
  roomRect(115, 440, 12, 25, "#76563d", "#6d4a32", 1, 3);
  roomRect(190, 440, 12, 25, "#76563d", "#6d4a32", 1, 3);

  // ─── Кресло справа ───
  //roomRect(685, 370, 115, 75, "#718b9a", "#506878", 4, 12);
  //roomRect(695, 345, 95, 55, "#829dac", "#506878", 3, 10);

  // Подушка
  //roomRect(710, 365, 65, 45, "#d3b78e", "#a38b65", 2, 8);

  // Ножки кресла
  //roomRect(700, 440, 12, 25, "#76563d", "#6d4a32", 1, 3);
  //roomRect(775, 440, 12, 25, "#76563d", "#6d4a32", 1, 3);

  // ─── Круглый журнальный столик ───
  svgEl("ellipse", {
    cx: 450, cy: 475, rx: 95, ry: 28,
    fill: "#b49a7b",
    stroke: "#796550",
    strokeWidth: 4
  });

  // Ножка
  roomRect(440, 480, 20, 45, "#8c6747", "#60452f", 2, 3);

  // Основание
  roomRect(410, 520, 80, 10, "#8c6747", "#60452f", 2, 4);

  // Книги на столе
  roomRect(395, 450, 55, 10, "#405c78", "#405c78", 1, 3);
  roomRect(400, 440, 50, 10, "#b28c5a", "#b28c5a", 1, 3);
  roomRect(405, 430, 45, 10, "#7b5447", "#7b5447", 1, 3);

  // Чашка
  roomRect(475, 440, 25, 22, "#eee5d3", "#9a8975", 2, 4);
  svgEl("circle", {
    cx: 502, cy: 450, r: 7,
    fill: "none",
    stroke: "#9a8975",
    strokeWidth: 3
  });

  // ─── Чемодан у кресла ───
  roomRect(75, 475, 70, 50, "#9b6045", "#60452f", 3, 7);
  roomRect(90, 463, 40, 12, "#9b6045", "#60452f", 2, 3);
  roomRect(105, 475, 10, 50, "#c18f71", "#60452f", 1);

  // ─── Растение справа ───
  roomRect(805, 450, 45, 45, "#b78365", "#765d4b", 2, 5);

  svgEl("ellipse", {
    cx: 828, cy: 420, rx: 20, ry: 35,
    fill: "#7ca782"
  });

  svgEl("ellipse", {
    cx: 810, cy: 410, rx: 15, ry: 25,
    fill: "#95bd91"
  });

  svgEl("ellipse", {
    cx: 845, cy: 410, rx: 15, ry: 25,
    fill: "#95bd91"
  });

  svgEl("ellipse", {
    cx: 825, cy: 395, rx: 13, ry: 24,
    fill: "#6d9978"
  });

  // ─── Ковёр ───
  roomRect(250, 500, 400, 50, "#b5bda8", "#8b9c91", 3, 8);
  roomRect(265, 510, 370, 30, "#d4d8cf", "#b5bda8", 2, 5);

  // ─── Игровой объект ───
  drawTaskDesk();

  // ─── Выход ───
  drawExitDoor();
}

// ============================================
// ВЫБОР КОМНАТЫ ПО ФАКУЛЬТЕТУ И ЭТАПУ
// ============================================

function drawClassroom() {
  sceneLayer.replaceChildren();

  const faculty = faculties[state.faculty];

  if (!faculty || !faculty.rooms[state.challenge]) {
    console.error("Не удалось определить комнату:", {
      faculty: state.faculty,
      challenge: state.challenge
    });
    return;
  }

  switch (state.faculty) {
    case "philology":
      [
        drawLexiconRoom,
        drawMorphologyRoom,
        drawTextLabRoom
      ][state.challenge]();
      break;

    case "journalism":
      [
        drawNewsroom,
        drawHeadlineRoom,
        drawMediaStudio
      ][state.challenge]();
      break;

    case "languages":
      [
        drawLanguageClassroom,
        drawTranslationRoom,
        drawCultureRoom
      ][state.challenge]();
      break;

    default:
      console.error("Неизвестный факультет:", state.faculty);
      return;
  }
}

// ========================================
// СТОЛОВАЯ — ТЕСТОВАЯ СЦЕНА
// ========================================

// ========================================
// СТОЛОВАЯ — СТОЙКА РАЗДАЧИ
// ========================================

function drawDiningRoom() {
  sceneLayer.innerHTML = "";

  // ─── Вспомогательные функции ───

  function rect(x, y, w, h, fill, stroke = "none", sw = 1, rx = 0) {
    sceneLayer.appendChild(svgEl("rect", {
      x, y, width: w, height: h,
      fill, stroke,
      "stroke-width": sw,
      rx
    }));
  }

  function line(x1, y1, x2, y2, color, sw = 2) {
    sceneLayer.appendChild(svgEl("line", {
      x1, y1, x2, y2,
      stroke: color,
      "stroke-width": sw,
      "stroke-linecap": "round"
    }));
  }

  function text(x, y, value, size, color, weight = "normal", anchor = "middle") {
    const t = svgEl("text", {
      x, y,
      fill: color,
      "font-family": "Georgia, serif",
      "font-size": size,
      "font-weight": weight,
      "text-anchor": anchor
    });

    t.textContent = value;
    sceneLayer.appendChild(t);
    return t;
  }

  function circle(cx, cy, r, fill, stroke = "none", sw = 1) {
    sceneLayer.appendChild(svgEl("circle", {
      cx, cy, r, fill, stroke, "stroke-width": sw
    }));
  }

  // ========================================
  // СТЕНЫ И ПОЛ
  // ========================================

  rect(0, 0, 900, 600, "#eadcc5");

  // Верхняя часть стены
  rect(0, 0, 900, 430, "#eadcc5");

  // Панели на стенах
  rect(0, 300, 900, 130, "#d5b995");

  // Вертикальные декоративные панели
  for (let x = 30; x < 900; x += 110) {
    line(x, 300, x, 430, "#b99770", 2);
  }

  // Плинтус
  rect(0, 425, 900, 12, "#79563e");

  // Пол
  rect(0, 437, 900, 163, "#b88c62");

  // Плитки пола
  for (let x = 0; x <= 900; x += 100) {
    line(x, 437, x, 600, "#9d754f", 1);
  }

  for (let y = 470; y < 600; y += 45) {
    line(0, y, 900, y, "#9d754f", 1);
  }

  // ========================================
  // ОКНА
  // ========================================

  // Окно слева
  //rect(55, 55, 175, 175, "#a9c9d4", "#8c6246", 8);

  // Светлые блики
  //rect(65, 65, 155, 155, "#d6e8e8");

  // Стёкла
  //rect(72, 72, 68, 68, "#a8cbd9");
  //rect(145, 72, 68, 68, "#b8d5df");
  //rect(72, 145, 68, 68, "#b8d5df");
  //rect(145, 145, 68, 68, "#a8cbd9");

  // Рамы
  //rect(137, 65, 8, 160, "#8c6246");
  //rect(65, 137, 160, 8, "#8c6246");

  // Подоконник
  //rect(45, 230, 195, 12, "#8c6246");

// ========================================
// ЧАСЫ
// ========================================

circle(450, 45, 30, "#f7ead3", "#76543d", 4);
circle(450, 45, 24, "#fff8e9", "#b28a62", 1.5);

// Стрелки часов
line(450, 45, 450, 28, "#684735", 3);
line(450, 45, 463, 52, "#684735", 3);
circle(450, 45, 3, "#684735");

  // ========================================
// МЕНЮ
// ========================================

const menu = svgEl("g", {
  id: "diningMenu",
  cursor: "pointer"
});

// Внешняя рамка
menu.appendChild(svgEl("rect", {
  x: 40, y: 55,
  width: 200, height: 155,
  rx: 8,
  fill: "#5b4937",
  stroke: "#382d23",
  "stroke-width": 4
}));

// Внутренняя поверхность
menu.appendChild(svgEl("rect", {
  x: 48, y: 63,
  width: 184, height: 139,
  rx: 4,
  fill: "#f5e8cc"
}));

function menuText(y, value, size, bold = false) {
  const t = svgEl("text", {
    x: 140,
    y,
    fill: "#684735",
    "font-family": "Georgia, serif",
    "font-size": size,
    "font-weight": bold ? "bold" : "normal",
    "text-anchor": "middle"
  });

  t.textContent = value;
  menu.appendChild(t);
}

// Текст меню
menuText(90, "МЕНЮ", 24, true);
menuText(115, "Супы • Гарниры", 14);
menuText(137, "Мясные блюда • Салаты", 13);
menuText(159, "Компоты • Выпечка", 14);
menuText(184, "Приятного аппетита!", 12);

sceneLayer.appendChild(menu);

  // ========================================
  // СТОЙКА РАЗДАЧИ
  // ========================================

  // Задняя часть стойки
  rect(270, 245, 600, 115, "#b7a18a", "#75563d", 3);

  // Металлическая столешница
  rect(255, 235, 625, 18, "#c8c9c5", "#777b78", 3, 3);

  // Блики на металле
  rect(260, 239, 615, 4, "#e9ece9");

  // Передняя декоративная панель
  rect(270, 255, 600, 105, "#8c6246", "#684735", 3);

  // Панели стойки
  for (let x = 285; x < 870; x += 100) {
    rect(x, 265, 85, 85, "#a77e59", "#684735", 2, 3);
  }

  // Нижняя часть стойки
  rect(270, 360, 600, 18, "#684735");

  // ========================================
  // ВИТРИНА С ЕДОЙ
  // ========================================

  // Основа витрины
  rect(285, 155, 560, 80, "#b5b9b7", "#777b78", 3);

  // Стеклянная часть
  rect(295, 95, 540, 60, "#dce9e5", "#8b9994", 3);

  // Стеклянные блики
  rect(300, 100, 530, 5, "#ffffff", "none");
  rect(300, 105, 8, 45, "#ffffff", "none");

  // Разделители витрины
  line(430, 100, 430, 150, "#a0aaa5", 3);
  line(565, 100, 565, 150, "#a0aaa5", 3);
  line(700, 100, 700, 150, "#a0aaa5", 3);

  // ─── Лоток 1: котлеты ───

  rect(310, 160, 105, 65, "#d5d5d0", "#777b78", 2, 4);

  // Котлеты
  circle(335, 185, 15, "#9a5838", "#75452f", 2);
  circle(380, 185, 15, "#9a5838", "#75452f", 2);
  circle(335, 207, 12, "#b47748", "#75452f", 1.5);
  circle(380, 207, 12, "#b47748", "#75452f", 1.5);

  // ─── Лоток 2: гарнир ───

  rect(445, 160, 105, 65, "#d5d5d0", "#777b78", 2, 4);

  // Картофель
  for (let i = 0; i < 12; i++) {
    circle(
      455 + (i % 4) * 22,
      175 + Math.floor(i / 4) * 15,
      7,
      "#e5c77d",
      "#b99b5c",
      1
    );
  }

  // ─── Лоток 3: салат ───

  rect(580, 160, 105, 65, "#d5d5d0", "#777b78", 2, 4);

  // Овощи
  circle(600, 180, 10, "#6f9b58");
  circle(620, 190, 10, "#b74e45");
  circle(640, 178, 10, "#6f9b58");
  circle(660, 195, 10, "#e1b65e");
  circle(620, 210, 10, "#b74e45");
  circle(645, 210, 8, "#6f9b58");

  // ─── Лоток 4: выпечка ───

  rect(715, 160, 105, 65, "#d5d5d0", "#777b78", 2, 4);

  // Булочки
  circle(740, 185, 14, "#d8a25e", "#a9753d", 2);
  circle(780, 185, 14, "#d8a25e", "#a9753d", 2);
  circle(740, 207, 11, "#c58b4c", "#a9753d", 2);
  circle(780, 207, 11, "#c58b4c", "#a9753d", 2);

  // ========================================
  // ПОДНОСЫ
  // ========================================

  // Стопка подносов на левом краю стойки
  //rect(35, 345, 155, 18, "#b6b9b8", "#777b78", 2, 4);
  //rect(40, 330, 150, 15, "#c6c9c7", "#777b78", 2, 4);
  //rect(45, 315, 145, 15, "#d3d5d3", "#777b78", 2, 4);
  //rect(50, 300, 140, 15, "#e1e3e1", "#777b78", 2, 4);

  // ========================================
  // ПОЛКИ С ПОСУДОЙ
  // ========================================

  // Стеллаж справа
  rect(720, 390, 155, 38, "#8c6246", "#684735", 3);
  rect(720, 315, 155, 12, "#8c6246", "#684735", 2);
  rect(720, 240, 155, 12, "#8c6246", "#684735", 2);

  // Вертикальные стойки
  rect(730, 240, 10, 188, "#79563e");
  rect(855, 240, 10, 188, "#79563e");

  // ========================================
  // ТАРЕЛКИ НА ВЕРХНЕЙ ПОЛКЕ
  // ========================================

  for (let i = 0; i < 5; i++) {
    const x = 750 + i * 22;

    sceneLayer.appendChild(svgEl("ellipse", {
      cx: x,
      cy: 230,
      rx: 15,
      ry: 5,
      fill: "#f6f1e6",
      stroke: "#aaa69c",
      "stroke-width": 1.5
    }));

    sceneLayer.appendChild(svgEl("ellipse", {
      cx: x,
      cy: 225,
      rx: 13,
      ry: 5,
      fill: "#fffaf0",
      stroke: "#aaa69c",
      "stroke-width": 1
    }));
  }

  // ========================================
  // ЧАШКИ НА СРЕДНЕЙ ПОЛКЕ
  // ========================================

  for (let i = 0; i < 4; i++) {
    const x = 750 + i * 28;

    rect(x, 270, 20, 28, "#f5eee0", "#aaa69c", 1.5, 4);

    sceneLayer.appendChild(svgEl("path", {
      d: `M ${x + 20} 276 Q ${x + 32} 276 ${x + 32} 285 Q ${x + 32} 294 ${x + 20} 294`,
      fill: "none",
      stroke: "#aaa69c",
      "stroke-width": 2
    }));
  }

  // ========================================
  // СТАКАНЫ НА НИЖНЕЙ ПОЛКЕ
  // ========================================

  for (let i = 0; i < 5; i++) {
    const x = 745 + i * 25;

    sceneLayer.appendChild(svgEl("path", {
      d: `M ${x} 335 L ${x + 18} 335 L ${x + 15} 370 L ${x + 3} 370 Z`,
      fill: "#c8e0e5",
      stroke: "#82999e",
      "stroke-width": 1.5
    }));

    line(x + 4, 342, x + 14, 342, "#e8f5f6", 1.5);
  }

  // ========================================
  // ТАБЛИЧКИ
  // ========================================

  // Надпись над стойкой
  //rect(290, 390, 360, 35, "#f3e5c8", "#8c6246", 2, 5);
  //text(470, 414, "ВЫБИРАЙТЕ — ПРИЯТНОГО АППЕТИТА!", 16, "#684735", "bold");

  // ========================================
  // ИНТЕРАКТИВНЫЕ ЗОНЫ
  // ========================================

  // Меню
  menu.setAttribute("data-interactive", "menu");

  // Витрина с едой
  const foodZone = svgEl("rect", {
    x: 295,
    y: 95,
    width: 540,
    height: 130,
    fill: "transparent",
    cursor: "pointer",
    "data-interactive": "food"
  });

  sceneLayer.appendChild(foodZone);

  // Полки с посудой
  const dishZone = svgEl("rect", {
    x: 720,
    y: 240,
    width: 155,
    height: 188,
    fill: "transparent",
    cursor: "pointer",
    "data-interactive": "dishes"
  });

  sceneLayer.appendChild(dishZone);

  // Подносы
  const trayZone = svgEl("rect", {
    x: 35,
    y: 300,
    width: 155,
    height: 63,
    fill: "transparent",
    cursor: "pointer",
    "data-interactive": "trays"
  });

  sceneLayer.appendChild(trayZone);

  // ========================================
  // НАЗВАНИЕ КОМНАТЫ
  // ========================================

  //text(450, 490, "СТОЛОВАЯ", 28, "#684735", "bold");
}

// ========================================
// ГАРДЕРОБ
// ========================================

function drawWardrobeRoom() {
  sceneLayer.innerHTML = "";

  // ─── Вспомогательные функции ───

  function line(x1, y1, x2, y2, color, sw = 2) {
    sceneLayer.appendChild(svgEl("line", {
      x1, y1, x2, y2,
      stroke: color,
      "stroke-width": sw,
      "stroke-linecap": "round"
    }));
  }

  function circle(cx, cy, r, fill, stroke = "none", sw = 1) {
    sceneLayer.appendChild(svgEl("circle", {
      cx, cy, r, fill, stroke,
      "stroke-width": sw
    }));
  }

  // ─── Стены ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 0, y: 0,
    width: 900, height: 420,
    fill: "#e4d5bd"
  }));

  // Панели на стенах
  sceneLayer.appendChild(svgEl("rect", {
    x: 0, y: 270,
    width: 900, height: 150,
    fill: "#b9916b"
  }));

  // ─── Пол ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 0, y: 420,
    width: 900, height: 180,
    fill: "#8b684d"
  }));

  // Половицы
  for (let y = 440; y < 600; y += 40) {
    line(0, y, 900, y, "#70513c", 2);
  }

  for (let x = 100; x < 900; x += 150) {
    line(x, 420, x, 600, "#70513c", 1.5);
  }

  // ─── Табличка ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 330, y: 25,
    width: 240, height: 60,
    rx: 8,
    fill: "#674a35",
    stroke: "#3e2d20",
    "stroke-width": 4
  }));

  const sign = svgEl("text", {
    x: 450, y: 64,
    fill: "#f5e8cc",
    "font-family": "Georgia, serif",
    "font-size": 30,
    "font-weight": "bold",
    "text-anchor": "middle"
  });

  sign.textContent = "ГАРДЕРОБ";
  sceneLayer.appendChild(sign);

  // ─── Вешалка ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 90, y: 140,
    width: 700, height: 18,
    rx: 8,
    fill: "#674a35"
  }));

  // Опоры вешалки
  sceneLayer.appendChild(svgEl("rect", {
    x: 110, y: 155,
    width: 12, height: 170,
    fill: "#674a35"
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 758, y: 155,
    width: 12, height: 170,
    fill: "#674a35"
  }));

  // ─── Вешалки ───

  function drawHanger(x, y) {
    const g = svgEl("g");

    g.appendChild(svgEl("path", {
      d: `M ${x} ${y}
          Q ${x-15} ${y+5} ${x-35} ${y+25}
          L ${x+35} ${y+25}
          Q ${x+15} ${y+5} ${x} ${y}`,
      fill: "none",
      stroke: "#d6b27c",
      "stroke-width": 5,
      "stroke-linecap": "round"
    }));

    g.appendChild(svgEl("path", {
      d: `M ${x} ${y}
          Q ${x-8} ${y-12} ${x} ${y-18}
          Q ${x+12} ${y-15} ${x+3} ${y-8}`,
      fill: "none",
      stroke: "#d6b27c",
      "stroke-width": 4
    }));

    sceneLayer.appendChild(g);
  }

  // ─── Пальто ───

  function drawCoat(x, y, color) {
    const g = svgEl("g", {
      cursor: "pointer"
    });

    // Корпус
    g.appendChild(svgEl("path", {
      d: `M ${x-30} ${y}
          L ${x-48} ${y+25}
          L ${x-38} ${y+50}
          L ${x-32} ${y+42}
          L ${x-35} ${y+105}
          L ${x+35} ${y+105}
          L ${x+32} ${y+42}
          L ${x+38} ${y+50}
          L ${x+48} ${y+25}
          L ${x+30} ${y}`,
      fill: color,
      stroke: "#49382b",
      "stroke-width": 3,
      "stroke-linejoin": "round"
    }));

    // Воротник
    g.appendChild(svgEl("path", {
      d: `M ${x-30} ${y}
          L ${x-10} ${y+20}
          L ${x} ${y+5}
          L ${x+10} ${y+20}
          L ${x+30} ${y}`,
      fill: "#e1c6a1",
      stroke: "#49382b",
      "stroke-width": 2
    }));

    // Пуговицы
    for (let by = y+35; by < y+85; by += 20) {
      circle(x, by, 3, "#e7c68c");
    }

    // Карманы
    g.appendChild(svgEl("rect", {
      x: x-23, y: y+65,
      width: 16, height: 20,
      rx: 2,
      fill: "none",
      stroke: "#49382b",
      "stroke-width": 2
    }));

    g.appendChild(svgEl("rect", {
      x: x+7, y: y+65,
      width: 16, height: 20,
      rx: 2,
      fill: "none",
      stroke: "#49382b",
      "stroke-width": 2
    }));

    sceneLayer.appendChild(g);
  }

  // Пальто разных цветов
  drawHanger(200, 145);
  drawCoat(200, 175, "#71869a");

  drawHanger(350, 145);
  drawCoat(350, 175, "#9b5547");

  drawHanger(500, 145);
  drawCoat(500, 175, "#697b55");

  drawHanger(650, 145);
  drawCoat(650, 175, "#c09a62");

  // ─── Шарф ───

  sceneLayer.appendChild(svgEl("path", {
    d: "M 735 160 Q 750 190 740 235 L 765 235 Q 780 190 770 160",
    fill: "#a54e52",
    stroke: "#49382b",
    "stroke-width": 3
  }));

  // Бахрома шарфа
  for (let x = 742; x <= 765; x += 6) {
    line(x, 235, x, 250, "#a54e52", 3);
  }

  // ─── Полка с шапками ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 100, y: 340,
    width: 700, height: 18,
    fill: "#674a35"
  }));

  // Шапка 1
  sceneLayer.appendChild(svgEl("path", {
    d: "M 180 340 Q 185 295 220 295 Q 255 295 260 340 Z",
    fill: "#71869a",
    stroke: "#49382b",
    "stroke-width": 3
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 175, y: 330,
    width: 90, height: 15,
    rx: 5,
    fill: "#526779"
  }));

  // Шапка 2
  sceneLayer.appendChild(svgEl("path", {
    d: "M 370 340 Q 375 295 410 295 Q 445 295 450 340 Z",
    fill: "#9b5547",
    stroke: "#49382b",
    "stroke-width": 3
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 365, y: 330,
    width: 90, height: 15,
    rx: 5,
    fill: "#753d34"
  }));

  // Шапка 3
  sceneLayer.appendChild(svgEl("path", {
    d: "M 560 340 Q 565 295 600 295 Q 635 295 640 340 Z",
    fill: "#697b55",
    stroke: "#49382b",
    "stroke-width": 3
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 555, y: 330,
    width: 90, height: 15,
    rx: 5,
    fill: "#506044"
  }));

  // ─── Зеркало ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 45, y: 170,
    width: 95, height: 155,
    rx: 12,
    fill: "#674a35",
    stroke: "#3e2d20",
    "stroke-width": 4
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 55, y: 180,
    width: 75, height: 135,
    rx: 8,
    fill: "#b8d0d4",
    stroke: "#d9c5a3",
    "stroke-width": 3
  }));

  // Блик в зеркале
  //line(70, 195, 100, 220, "#e8f2ef", 5);
  //line(70, 200, 70, 245, "#e8f2ef", 3);

  // ─── Стойка гардероба ───

  sceneLayer.appendChild(svgEl("rect", {
    x: 270, y: 410,
    width: 360, height: 70,
    rx: 8,
    fill: "#8b6041",
    stroke: "#543b29",
    "stroke-width": 4
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 280, y: 420,
    width: 340, height: 12,
    fill: "#b58a62"
  }));

  // Столешница
  sceneLayer.appendChild(svgEl("rect", {
    x: 250, y: 400,
    width: 400, height: 20,
    rx: 5,
    fill: "#674a35",
    stroke: "#3e2d20",
    "stroke-width": 3
  }));

  // Ножки
  sceneLayer.appendChild(svgEl("rect", {
    x: 290, y: 480,
    width: 20, height: 65,
    fill: "#674a35"
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 590, y: 480,
    width: 20, height: 65,
    fill: "#674a35"
  }));

  // Табличка на стойке
  //const counterSign = svgEl("text", {
    //x: 450, y: 460,
    //fill: "#f5e8cc",
    //"font-family": "Georgia, serif",
    //"font-size": 22,
    //"font-weight": "bold",
    //"text-anchor": "middle"
  //});

  // Надпись на стойке
addText(sceneLayer, 450, 462, "ГАРДЕРОБ", {
  fill: "#f5e8cc",
  "font-family": "Georgia, serif",
  "font-size": 22,
  "font-weight": "bold",
  "text-anchor": "middle"
});

  // ─── Интерактивные зоны ───

  const wardrobeZones = [
    {id: "clothes", x: 150, y: 150, width: 570, height: 150},
    {id: "mirror", x: 40, y: 160, width: 110, height: 180},
    {id: "hats", x: 150, y: 285, width: 520, height: 80},
    {id: "counter", x: 245, y: 395, width: 410, height: 155}
  ];

  wardrobeZones.forEach(zone => {
    sceneLayer.appendChild(svgEl("rect", {
      x: zone.x,
      y: zone.y,
      width: zone.width,
      height: zone.height,
      fill: "transparent",
      "data-wardrobe-zone": zone.id,
      cursor: "pointer"
    }));
  });
}

// ========================================
// БИБЛИОТЕКА — ИНТЕРЬЕР
// ========================================

function drawLibraryRoom() {
  sceneLayer.innerHTML = "";

  // ─── СТЕНЫ ───
  sceneLayer.appendChild(svgEl("rect", {
    x: 0,
    y: 0,
    width: 900,
    height: 600,
    fill: "#e8dfcc"
  }));

  // Задняя стена
  sceneLayer.appendChild(svgEl("rect", {
    x: 0,
    y: 0,
    width: 900,
    height: 420,
    fill: "#d9c7aa"
  }));

  // Пол
  sceneLayer.appendChild(svgEl("rect", {
    x: 0,
    y: 420,
    width: 900,
    height: 180,
    fill: "#b58c68"
  }));

  // ─── ПАНЕЛИ НА СТЕНЕ ───
  for (let x = 0; x < 900; x += 100) {
    sceneLayer.appendChild(svgEl("line", {
      x1: x,
      y1: 0,
      x2: x,
      y2: 420,
      stroke: "#c4ad8e",
      "stroke-width": 2
    }));
  }

  // ─── КОВЁР ───
  sceneLayer.appendChild(svgEl("rect", {
    x: 230,
    y: 430,
    width: 440,
    height: 145,
    rx: 12,
    fill: "#7d5147",
    stroke: "#e0c9a1",
    "stroke-width": 5
  }));

  sceneLayer.appendChild(svgEl("rect", {
    x: 245,
    y: 445,
    width: 410,
    height: 115,
    rx: 8,
    fill: "none",
    stroke: "#d9bd8e",
    "stroke-width": 2
  }));

  // ─── ОКНО ───
  sceneLayer.appendChild(svgEl("rect", {
    x: 350,
    y: 35,
    width: 200,
    height: 145,
    fill: "#a9c7d2",
    stroke: "#f1e5cf",
    "stroke-width": 12
  }));

  // Переплёт окна
  sceneLayer.appendChild(svgEl("line", {
    x1: 450,
    y1: 40,
    x2: 450,
    y2: 175,
    stroke: "#f1e5cf",
    "stroke-width": 8
  }));

  sceneLayer.appendChild(svgEl("line", {
    x1: 355,
    y1: 108,
    x2: 545,
    y2: 108,
    stroke: "#f1e5cf",
    "stroke-width": 8
  }));

  // ─── ЗАГОЛОВОК ───
  addText(sceneLayer, 450, 215, "БИБЛИОТЕКА", {
    fill: "#60442f",
    "font-family": "Georgia, serif",
    "font-size": 32,
    "font-weight": "bold",
    "text-anchor": "middle"
  });

  addText(sceneLayer, 450, 245, "Знание начинается с любопытства", {
    fill: "#765b45",
    "font-family": "Georgia, serif",
    "font-size": 16,
    "font-style": "italic",
    "text-anchor": "middle"
  });

  // ========================================
  // КНИЖНЫЕ ШКАФЫ
  // ========================================

  function drawBookshelf(x, y, width, height, seed) {
    const shelf = svgEl("g");

    // Корпус
    shelf.appendChild(svgEl("rect", {
      x,
      y,
      width,
      height,
      rx: 5,
      fill: "#68452e",
      stroke: "#4b3020",
      "stroke-width": 4
    }));

    // Внутреннее пространство
    shelf.appendChild(svgEl("rect", {
      x: x + 10,
      y: y + 10,
      width: width - 20,
      height: height - 20,
      fill: "#d2b28a"
    }));

    const rows = 4;
    const rowHeight = (height - 20) / rows;

    const bookColors = [
      "#9b5147",
      "#526e60",
      "#455b79",
      "#c49a5a",
      "#735b83",
      "#a66d42",
      "#d0b98c",
      "#496b67",
      "#8b6752"
    ];

    for (let row = 0; row < rows; row++) {
      const shelfY = y + 10 + row * rowHeight;

      let bookX = x + 13;

      while (bookX < x + width - 15) {
        const bookWidth = 12 + ((bookX + row * 13 + seed) % 12);
        const bookHeight = rowHeight - 12 -
          ((bookX + seed + row) % 10);

        const colorIndex = Math.abs(
          Math.floor(bookX + seed + row * 7)
        ) % bookColors.length;

        shelf.appendChild(svgEl("rect", {
          x: bookX,
          y: shelfY + rowHeight - bookHeight - 5,
          width: bookWidth,
          height: bookHeight,
          rx: 2,
          fill: bookColors[colorIndex],
          stroke: "#553b2b",
          "stroke-width": 1
        }));

        // Золотая полоска на корешке
        shelf.appendChild(svgEl("line", {
          x1: bookX + 3,
          y1: shelfY + rowHeight - 10,
          x2: bookX + bookWidth - 3,
          y2: shelfY + rowHeight - 10,
          stroke: "#dfc18a",
          "stroke-width": 1.5
        }));

        bookX += bookWidth + 2;
      }

      // Полка
      shelf.appendChild(svgEl("rect", {
        x: x + 5,
        y: shelfY + rowHeight - 5,
        width: width - 10,
        height: 8,
        fill: "#8d6240",
        stroke: "#553b2b",
        "stroke-width": 1
      }));
    }

    sceneLayer.appendChild(shelf);
  }

  // Левый книжный шкаф
  drawBookshelf(35, 55, 190, 330, 3);

  // Правый книжный шкаф
  drawBookshelf(675, 55, 190, 330, 8);

  // ─── ЛЕСТНИЦА У ШКАФА ───
  sceneLayer.appendChild(svgEl("g", {
    transform: "translate(205 300)"
  }));

  // ========================================
  // ЦЕНТРАЛЬНЫЙ СТОЛ
  // ========================================

  // Столешница
  sceneLayer.appendChild(svgEl("rect", {
    x: 300,
    y: 330,
    width: 300,
    height: 95,
    rx: 12,
    fill: "#956741",
    stroke: "#634329",
    "stroke-width": 4
  }));

  // Ножки
  [
    [320, 410],
    [565, 410]
  ].forEach(([x, y]) => {
    sceneLayer.appendChild(svgEl("rect", {
      x,
      y,
      width: 20,
      height: 75,
      fill: "#65452e"
    }));
  });

  // ─── ОТКРЫТАЯ КНИГА ───
  sceneLayer.appendChild(svgEl("path", {
    d: "M365 345 Q410 325 450 345 Q490 325 535 345 L535 395 Q490 375 450 395 Q410 375 365 395 Z",
    fill: "#f2e6c9",
    stroke: "#7c6348",
    "stroke-width": 2
  }));

  sceneLayer.appendChild(svgEl("line", {
    x1: 450,
    y1: 345,
    x2: 450,
    y2: 395,
    stroke: "#b39a77",
    "stroke-width": 2
  }));

  // Строки в книге
  for (let i = 0; i < 4; i++) {
    sceneLayer.appendChild(svgEl("line", {
      x1: 380,
      y1: 355 + i * 9,
      x2: 430,
      y2: 355 + i * 9,
      stroke: "#b7a489",
      "stroke-width": 1
    }));

    sceneLayer.appendChild(svgEl("line", {
      x1: 470,
      y1: 355 + i * 9,
      x2: 520,
      y2: 355 + i * 9,
      stroke: "#b7a489",
      "stroke-width": 1
    }));
  }

  // ========================================
  // НАСТОЛЬНАЯ ЛАМПА
  // ========================================

  // Основание
  sceneLayer.appendChild(svgEl("ellipse", {
    cx: 570,
    cy: 365,
    rx: 22,
    ry: 8,
    fill: "#6b5941"
  }));

  // Стойка
  sceneLayer.appendChild(svgEl("line", {
    x1: 570,
    y1: 360,
    x2: 570,
    y2: 325,
    stroke: "#6b5941",
    "stroke-width": 7
  }));

  // Абажур
  sceneLayer.appendChild(svgEl("path", {
    d: "M545 325 L558 295 L582 295 L595 325 Z",
    fill: "#d4b16f",
    stroke: "#81653c",
    "stroke-width": 2
  }));

  // Свет
  sceneLayer.appendChild(svgEl("path", {
    d: "M550 326 L590 326 L610 350 L530 350 Z",
    fill: "#f5df9c",
    opacity: 0.22
  }));

  // ========================================
  // СТАРЫЙ МАНУСКРИПТ
  // ========================================

  sceneLayer.appendChild(svgEl("rect", {
    x: 100,
    y: 405,
    width: 110,
    height: 75,
    rx: 4,
    fill: "#dfc99e",
    stroke: "#8a6b42",
    "stroke-width": 3,
    transform: "rotate(-8 155 442)"
  }));

  // Текст рукописи
  addText(sceneLayer, 155, 435, "Manuscript", {
    fill: "#735337",
    "font-family": "Georgia, serif",
    "font-size": 13,
    "font-style": "italic",
    "text-anchor": "middle"
  });

  // ========================================
  // ЛУПА
  // ========================================

  // Стекло
  sceneLayer.appendChild(svgEl("circle", {
    cx: 730,
    cy: 445,
    r: 28,
    fill: "#c5d8d9",
    opacity: 0.6,
    stroke: "#655846",
    "stroke-width": 5
  }));

  // Ручка
  sceneLayer.appendChild(svgEl("line", {
    x1: 750,
    y1: 465,
    x2: 778,
    y2: 493,
    stroke: "#70523a",
    "stroke-width": 12,
    "stroke-linecap": "round"
  }));

  // ========================================
  // ТАБЛИЧКИ
  // ========================================

  addText(sceneLayer, 130, 395, "СТАРАЯ РУКОПИСЬ", {
    fill: "#60442f",
    "font-family": "Georgia, serif",
    "font-size": 13,
    "font-weight": "bold",
    "text-anchor": "middle"
  });

  addText(sceneLayer, 450, 510, "ЧИТАЛЬНЫЙ ЗАЛ", {
    fill: "#f0dfbd",
    "font-family": "Georgia, serif",
    "font-size": 20,
    "font-weight": "bold",
    "text-anchor": "middle"
  });

  // ========================================
  // ИНТЕРАКТИВНЫЕ ЗОНЫ
  // ========================================

  const libraryZones = [
    {
      id: "books",
      x: 35,
      y: 55,
      width: 190,
      height: 330
    },
    {
      id: "manuscript",
      x: 90,
      y: 400,
      width: 130,
      height: 90
    },
    {
      id: "magnifier",
      x: 700,
      y: 415,
      width: 100,
      height: 90
    },
    {
      id: "librarian",
      x: 300,
      y: 320,
      width: 300,
      height: 170
    }
  ];

  libraryZones.forEach(zone => {
    sceneLayer.appendChild(svgEl("rect", {
      x: zone.x,
      y: zone.y,
      width: zone.width,
      height: zone.height,
      fill: "transparent",
      "data-library-zone": zone.id,
      cursor: "pointer"
    }));
  });
}


  // ========================================
  // 5. SVG-ПЕРСОНАЖ
  // ========================================

  function drawPlayer() {
    playerLayer.replaceChildren();

    const character = svgEl("g", {
      transform: `translate(${state.player.x} ${state.player.y})`
    }, playerLayer);

    // Тень
    svgEl("ellipse", {
      cx: 0, cy: 10, rx: 17, ry: 6,
      fill: "rgba(0,0,0,.3)"
    }, character);

    // Рюкзак
    svgEl("rect", {
      x: -15, y: -2, width: 9, height: 20, rx: 4,
      fill: "#806044"
    }, character);

    // Ноги и обувь
    svgEl("rect", { x: -9, y: 3, width: 7, height: 12, fill: "#344354" }, character);
    svgEl("rect", { x: 2, y: 3, width: 7, height: 12, fill: "#344354" }, character);
    svgEl("ellipse", { cx: -6, cy: 15, rx: 6, ry: 3, fill: "#382b27" }, character);
    svgEl("ellipse", { cx: 6, cy: 15, rx: 6, ry: 3, fill: "#382b27" }, character);

    // Свитер и рукава
    svgEl("rect", {
      x: -12, y: -7, width: 24, height: 17, rx: 5,
      fill: "#78918b"
    }, character);
    svgEl("rect", { x: -15, y: -4, width: 5, height: 12, fill: "#78918b" }, character);
    svgEl("rect", { x: 10, y: -4, width: 5, height: 12, fill: "#78918b" }, character);

    // Руки
    svgEl("circle", { cx: -13, cy: 8, r: 3, fill: "#d9b18c" }, character);
    svgEl("circle", { cx: 13, cy: 8, r: 3, fill: "#d9b18c" }, character);

    // Шея и голова
    svgEl("rect", { x: -4, y: -12, width: 8, height: 7, fill: "#d9b18c" }, character);
    svgEl("circle", { cx: 0, cy: -17, r: 10, fill: "#e0bb98" }, character);

    // Волосы
    svgEl("path", {
      d: "M -10 -20 A 10 10 0 0 1 10 -20",
      fill: "none", stroke: "#594238", "stroke-width": 5,
      "stroke-linecap": "round"
    }, character);
    svgEl("ellipse", {
      cx: -8, cy: -17, rx: 3, ry: 6,
      transform: "rotate(-17 -8 -17)",
      fill: "#594238"
    }, character);

    // Глаза
    svgEl("circle", { cx: -4, cy: -16, r: 1, fill: "#45352f" }, character);
    svgEl("circle", { cx: 4, cy: -16, r: 1, fill: "#45352f" }, character);
  }

  function nearObject() {
  const p = state.player;

  if (state.scene === "hall") {

    // Двери факультетов
    for (const door of doors) {
      const x = door.x + door.width / 2;
      const y = door.y + door.height / 2;

      if (Math.hypot(p.x - x, p.y - y) < 85) {
        return { type: "facultyDoor", id: door.id };
      }
    }

    // Гардероб — центр холла
    if (Math.hypot(p.x - 450, p.y - 380) < 100) {
      return { type: "wardrobe" };
    }

    // Библиотека — справа
    if (Math.hypot(p.x - 765, p.y - 380) < 100) {
      return { type: "library" };
    }
  }

  if (state.scene === "classroom") {
    if (
      !state.answered &&
      Math.hypot(p.x - 450, p.y - 400) < 110
    ) {
      return { type: "desk" };
    }

    if (
      state.answered &&
      Math.hypot(p.x - 760, p.y - 325) < 85
    ) {
      return { type: "nextDoor" };
    }
  }

  return null;
}

// ========================================
// АНИМАЦИЯ ПЕРЕХОДОВ
// ========================================

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function getTransitionOverlay() {
  let overlay = document.getElementById("game-transition");

  if (!overlay) {
    overlay = document.createElement("div");
    overlay.id = "game-transition";
    document.body.appendChild(overlay);
  }

  return overlay;
}

async function transitionScene({
  doorId = null,
  action
}) {
  if (state.transitioning) return;

  state.transitioning = true;
  state.keys.clear();

  const overlay = getTransitionOverlay();

  try {
    // Открываем конкретную дверь
    if (doorId) {
      const door = sceneLayer.querySelector(
        `.door-panel[data-door-id="${doorId}"]`
      );

      if (door) {
        door.classList.add("open");
        await wait(400);
      }
    }

  // Подготавливаем затемнение
overlay.style.opacity = "0";

await new Promise(resolve =>
  requestAnimationFrame(resolve)
);

// Затемняем экран
overlay.style.opacity = "1";
await wait(350);

    // Меняем сцену
    action();

    // Ждём обновления игрового кадра
    await new Promise(resolve => requestAnimationFrame(resolve));

    // Проявляем новую сцену
    overlay.style.opacity = "0";
    await wait(400);

  } finally {
    state.transitioning = false;
    state.keys.clear();
  }
}

// ========================================
// 7. ВЗАИМОДЕЙСТВИЕ
// ========================================

function interact() {
  if (
    !state.started ||
    state.questionOpen ||
    state.transitioning ||
    !ui.finishWindow.hidden
  ) {
    return;
  }

  const target = nearObject();

  if (!target) return;

  if (target.type === "facultyDoor") {
    enterFaculty(target.id);
  }

  if (target.type === "desk") {
    openQuestion();
  }

  if (target.type === "nextDoor") {
    goNextRoom();
  }
}


// ========================================
// ВХОД НА ФАКУЛЬТЕТ
// ========================================

function enterFaculty(id) {
  transitionScene({
    doorId: `faculty-${id}`,

    action: () => {
      state.faculty = id;
      state.challenge = 0;
      state.answered = false;
      state.scene = "classroom";

      state.player.x = 450;
      state.player.y = 510;

      updateInterface();
    }
  });
}

// ========================================
// ВХОД В СТОЛОВУЮ
// ========================================

function enterDiningRoom() {
  transitionScene({
    action: () => {
      state.scene = "dining";

      state.faculty = null;
      state.challenge = 0;
      state.answered = false;
      state.questionOpen = false;

      state.player.x = 450;
      state.player.y = 510;

      updateInterface();
    }
  });
}

// ========================================
// ВХОД В ГАРДЕРОБ
// ========================================

function enterWardrobeRoom() {
  transitionScene({
    action: () => {
      state.scene = "wardrobe";
      state.faculty = null;
      state.challenge = 0;
      state.answered = false;
      state.questionOpen = false;

      state.player.x = 450;
      state.player.y = 510;

      updateInterface();
    }
  });
}

// ========================================
// ВХОД В БИБЛИОТЕКУ
// ========================================

function enterLibraryRoom() {
  transitionScene({
    action: () => {
      state.scene = "library";

      state.faculty = null;
      state.challenge = 0;
      state.answered = false;
      state.questionOpen = false;

      state.player.x = 450;
      state.player.y = 510;

      updateInterface();
    }
  });
}


// ========================================
// СЛЕДУЮЩАЯ КОМНАТА
// ========================================

function goNextRoom() {
  if (!state.answered || state.transitioning) return;

  transitionScene({
    doorId: "next-room",

    action: () => {
      if (
        state.challenge <
        faculties[state.faculty].tasks.length - 1
      ) {
        state.challenge++;
        state.answered = false;

        state.player.x = 450;
        state.player.y = 510;

        updateInterface();
      } else {
        finishGame();
      }
    }
  });
}

// ========================================
// ВОЗВРАТ В ХОЛЛ
// ========================================

async function returnToHall() {
  if (state.transitioning) return;

  await transitionScene({
    action: () => {
      ui.finishWindow.hidden = true;

      state.started = true;
      state.scene = "hall";
      state.faculty = null;
      state.challenge = 0;
      state.answered = false;
      state.questionOpen = false;

      state.player.x = 450;
      state.player.y = 510;

      updateInterface();
    }
  });
}

  // ========================================
// 8. СИСТЕМА РАЗНЫХ ТИПОВ ЗАДАНИЙ
// ========================================

let taskData = null;
let foundWords = [];
let firstCell = null;
let builtWords = [];
let selectedSentenceWords = [];

// ========================================
// ЗАДАНИЯ СТОЛОВОЙ
// ========================================

const diningTasks = {

  // ─── МЕНЮ ───
  menu: {
  type: "choice",
  title: "Меню",
  question:
    "Ты в столовой. Прочитай слова в меню и выбери, что означает чешское слово „pečivo“.\n\n",
  options: [
    "Суп",
    "Основное блюдо",
    "Салат",
    "Выпечка"
  ],
  correct: 3,
  explanation:
    "Pečivo — это выпечка: хлеб, булочки и другие изделия из теста."
},

  // ─── ВИТРИНА С ЕДОЙ ───
food: {
  type: "choice",
  title: "Литературный обед",
  question:
    "Представь, что ты готовишь обед для героев русской литературы.\n\nКакое блюдо больше всего ассоциируется с произведением Н. В. Гоголя «Мёртвые души» и знаменитым обедом Собакевича?",
  options: [
    "Овсяная каша",
    "Щи и пирог",
    "Гречневая каша",
    "Картофельный суп"
  ],
  correct: 1,
  explanation:
    "У Собакевича обед был сытным и основательным. В произведении подробно описываются блюда, которыми он угощал Чичикова.",

  // ─── ИНТЕРЕСНЫЙ ФАКТ ───
  interestingFact:
    "Если ты член Профсоюза, с понедельника по пятницу можешь заглянуть в столовую своего корпуса и бесплатно получить профзавтрак.\n\nА по четвергам — ещё и блины 🥞\n\nКак это работает:\n• профзавтрак проходит с 10:00 до 12:00;\n• заходишь в чат-бот в ВК, Telegram или МАХ;\n• вводишь свои данные и выбираешь столовую;\n• показываешь уведомление сотруднику столовой — и забираешь завтрак.",

  factTitle: "💡 Профзавтрак в ИФИЯМ"
},

  // ─── ПОЛКИ С ПОСУДОЙ ───
dishes: {
  type: "match",
  title: "Посудная полка",
  question:
    "Соедини предмет посуды с его названием на польском.",

  pairs: [
    {
      term: "Тарелка",
      definition: "talerz"
    },
    {
      term: "Вилка",
      definition: "widelec"
    },
    {
      term: "Стакан",
      definition: "szklanka"
    },
    {
      term: "Ложка",
      definition: "łyżka"
    }
  ],

  explanation:
    "А кастрюля по-польски будет garnek",

  // ─── ИНТЕРЕСНЫЙ ФАКТ ───
  interestingFact:
    "🍽️ Полезные обеды на выбор: от картошки с котлетой до риса с овощами.\n\n" +
    "💸 Сколько стоит?\n\n" +
    "По профсоюзному билету полноценный обед обойдётся тебе в 130 рублей.\n\n" +
    "Набор с напитком на выбор (морс, вода или чай) — 160 ₽, а набор с капучино — 220 ₽.\n\n" +
    "📍 Где купить?\n\n" +
    "Купить Профланч можно только в ИФИЯМ (Ленина, 8). Вкусные обеды будут ждать тебя на витринах кафе CampusCoffee (1 этаж).",

  factTitle: "💡 Профланч в ИФИЯМ"
},

  // ─── ПОДНОСЫ ───
  trays: {
    type: "choice",
    title: "Собираем поднос",
    question:
      "Ты пришёл в столовую и взял поднос. Какое слово обозначает плоскую посуду, на которой удобно переносить несколько блюд и стакан?",
    options: [
      "Кастрюля",
      "Поднос",
      "Сковорода",
      "Чайник"
    ],
    correct: 1,
    explanation:
      "Поднос — плоская ёмкость, на которой переносят посуду и еду."
  }
};

// ========================================
// ЗАДАНИЯ ГАРДЕРОБА
// ========================================

const wardrobeTasks = {

  // ─── ОДЕЖДА ───
  clothes: {
    type: "choice",
    title: "Редакция зимних новостей",
    question:
      "Представь, что редакция университетской газеты готовит новость о благотворительной акции: студенты собирают тёплую одежду для нуждающихся.\n\n" +
      "Какой заголовок наиболее соответствует принципам информационной журналистики?",
    options: [
      "Сибирский холод не страшен: студенты спасают мир!",
      "Невероятная история шарфа, который изменил всё",
      "Студенты ИФИЯМ организовали сбор тёплой одежды для нуждающихся",
      "Срочно! Каждый должен отдать свою зимнюю одежду!"
    ],
    correct: 2,
    explanation:
      "Информационный заголовок должен точно, ясно и нейтрально передавать суть события. Третий вариант сообщает, кто организовал акцию и в чём она заключается, не прибегая к эмоциональным преувеличениям."
  },

  // ─── ЗЕРКАЛО ───
  mirror: {
    type: "choice",
    title: "Look in the mirror",
    question:
      "Посмотри в зеркало и представь, что описываешь свой сегодняшний образ на английском языке.\n\n" +
      "Выбери грамматически правильное предложение.",
    options: [
      "I wear a coat yesterday.",
      "I am wearing a coat and a scarf today.",
      "I wearing coat and scarf now.",
      "I am wear a coat today."
    ],
    correct: 1,
    explanation:
      "I am wearing a coat and a scarf today. — Сегодня на мне пальто и шарф. Present Continuous используется для описания одежды, которую человек носит в данный момент. Схема: am/is/are + verb-ing."
  },

  // ─── ШАПКИ И ШАРФЫ ───
hats: {
  type: "match",
  title: "Зимняя одежда",
  question:
    "Соедини английские слова с их переводом.",
  pairs: [
    {
      term: "hat",
      definition: "шапка"
    },
    {
      term: "scarf",
      definition: "шарф"
    },
    {
      term: "gloves",
      definition: "перчатки"
    },
    {
      term: "boots",
      definition: "ботинки"
    }
  ],
  explanation:
    "Hat — шапка, scarf — шарф, gloves — перчатки, boots — ботинки."
},

  // ─── СТОЙКА ГАРДЕРОБА ──
counter: {
    type: "choice",
    title: "Лингвистическая экспертиза",
    question:
      "Гардеробщик принимает пальто. Лингвист замечает, что слово «пальто» ведёт себя необычно при изменении падежа.\n\n" +
      "Какое свойство русского языка демонстрирует это слово?",
    options: [
      "Слово «пальто» не изменяется по падежам и относится к несклоняемым существительным.",
      "Слово «пальто» изменяется только по числам, но не по родам.",
      "Слово «пальто» является глаголом, обозначающим действие.",
      "Слово «пальто» имеет два корня и является сложным словом."
    ],
    correct: 0,
    explanation:
      "Пальто — несклоняемое существительное. Его форма не меняется: новое пальто, нет пальто, доволен пальто, говорю о пальто. Несмотря на отсутствие формальных падежных окончаний, падеж определяется синтаксической связью с другими словами."
  }
};

// ========================================
// ЗАДАНИЯ БИБЛИОТЕКИ
// ========================================

const libraryTasks = {

  // ─── КНИЖНАЯ ПОЛКА ───
  books: {
    type: "choice",
    title: "Литературная полка",
    question:
      "На полке стоят произведения русской литературы. Какое из перечисленных произведений написал Ф. М. Достоевский?",
    options: [
      "«Мёртвые души»",
      "«Преступление и наказание»",
      "«Отцы и дети»",
      "«Война и мир»"
    ],
    correct: 1,
    explanation:
      "«Преступление и наказание» — роман Ф. М. Достоевского. «Мёртвые души» написал Н. В. Гоголь, «Отцы и дети» — И. С. Тургенев, «Войну и мир» — Л. Н. Толстой."
  },

  // ─── СТАРЫЙ МАНУСКРИПТ ───
  manuscript: {
    type: "choice",
    title: "Тайна старой рукописи",
    question:
      "Ты нашла старую рукопись. В тексте встречается слово «очи», которое сегодня почти не используется в повседневной речи.\n\n" +
      "К какой группе лексики относится это слово?",
    options: [
      "К вульгаризмам",
      "К архаизмам",
      "К неологизмам",
      "К историзмам"
    ],
    correct: 1,
    explanation:
      "«Очи» — архаизм. Это устаревшее слово, которое было вытеснено из повседневного употребления современным словом «глаза»."
  },

  // ─── ЛУПА ───
  magnifier: {
    type: "choice",
    title: "Лингвистическое расследование",
    question:
      "Рассмотри слова: «лес», «лесной», «лесник», «перелесок».\n\n" +
      "Что объединяет эти слова?",
    options: [
      "Они имеют одинаковое окончание",
      "Они относятся к одной части речи",
      "Они имеют общий корень",
      "Они являются синонимами"
    ],
    correct: 2,
    explanation:
      "Все эти слова имеют общий корень -лес-. Они образуют группу однокоренных слов, хотя относятся к разным частям речи и имеют разные значения."
  },

  // ─── СТОЛ БИБЛИОТЕКАРЯ ───
  librarian: {
    type: "choice",
    title: "At the library",
    question:
      "Ты пришла в библиотеку и хочешь попросить книгу на английском языке.\n\n" +
      "Как правильно сказать: «Можно мне эту книгу, пожалуйста?»",
    options: [
      "Can I have this book, please?",
      "I book have please.",
      "Can you this book yesterday?",
      "I am read this book."
    ],
    correct: 0,
    explanation:
      "Can I have this book, please? — «Можно мне эту книгу, пожалуйста?» Это вежливая просьба."
  }
};

function openQuestion() {
  const faculty = faculties[state.faculty];
  taskData = faculty.tasks[state.challenge];

  state.questionOpen = true;

  ui.questionFaculty.textContent = faculty.short.toUpperCase();
  ui.questionTitle.textContent =
    `Испытание ${state.challenge + 1}: ${taskData.title}`;

  ui.questionText.textContent = taskData.question;
  ui.feedback.textContent = "";
  ui.answers.innerHTML = "";

  foundWords = [];
  firstCell = null;
  builtWords = [];
  selectedSentenceWords = [];

  renderTask();

  ui.questionWindow.hidden = false;
}

// ========================================
// ОТКРЫТИЕ ЗАДАНИЯ СТОЛОВОЙ
// ========================================

function openDiningTask(objectType) {
  if (
    state.questionOpen ||
    state.transitioning ||
    state.answered
  ) {
    return;
  }

  taskData = diningTasks[objectType];

  if (!taskData) return;

  state.questionOpen = true;

  ui.questionFaculty.textContent = "СТОЛОВАЯ";

  ui.questionTitle.textContent =
    taskData.title;

  ui.questionText.textContent =
    taskData.question;

  ui.feedback.textContent = "";
  ui.answers.innerHTML = "";

  foundWords = [];
  firstCell = null;
  builtWords = [];
  selectedSentenceWords = [];

  renderTask();

  ui.questionWindow.hidden = false;
}

// ========================================
// ОТКРЫТИЕ ЗАДАНИЯ ГАРДЕРОБА
// ========================================

function openWardrobeTask(objectType) {
  if (
    state.questionOpen ||
    state.transitioning ||
    state.answered
  ) {
    return;
  }

  taskData = wardrobeTasks[objectType];

  if (!taskData) return;

  state.questionOpen = true;

  ui.questionFaculty.textContent = "ГАРДЕРОБ";

  ui.questionTitle.textContent =
    taskData.title;

  ui.questionText.textContent =
    taskData.question;

  ui.feedback.textContent = "";
  ui.answers.innerHTML = "";

  foundWords = [];
  firstCell = null;
  builtWords = [];
  selectedSentenceWords = [];

  renderTask();

  ui.questionWindow.hidden = false;
}

// ========================================
// ОТКРЫТИЕ ЗАДАНИЯ БИБЛИОТЕКИ
// ========================================

function openLibraryTask(objectType) {
  if (
    state.questionOpen ||
    state.transitioning ||
    state.answered
  ) {
    return;
  }

  taskData = libraryTasks[objectType];

  if (!taskData) return;

  state.questionOpen = true;

  ui.questionFaculty.textContent = "БИБЛИОТЕКА";

  ui.questionTitle.textContent =
    taskData.title;

  ui.questionText.textContent =
    taskData.question;

  ui.feedback.textContent = "";
  ui.answers.innerHTML = "";

  foundWords = [];
  firstCell = null;
  builtWords = [];
  selectedSentenceWords = [];

  renderTask();

  ui.questionWindow.hidden = false;
}

// Выбираем интерфейс в зависимости от типа задания
function renderTask() {
  switch (taskData.type) {
    case "wordSearch":
      renderWordSearch();
      break;

    case "textInput":
    case "editText":
      renderTextInput();
      break;

    case "wordBuilder":
      renderWordBuilder();
      break;

    case "sentenceOrder":
      renderSentenceOrder();
      break;

    case "choice":
      renderChoice();
      break;

    case "match":
      renderMatch();
      break;
  }
}

function closeQuestion() {
  ui.questionWindow.hidden = true;
  state.questionOpen = false;

  // В дополнительных локациях можно повторно открывать задания
  if (
    state.scene === "dining" ||
    state.scene === "wardrobe" ||
    state.scene === "library"
  ) {
    state.answered = false;
  }

  // В аудитории не сбрасываем answered,
  // иначе дверь снова станет закрытой

  ui.feedback.textContent = "";

  updateInterface();
}

// ----------------------------------------
// ТИП 1. ПОИСК СЛОВ В БУКВЕННОМ КВАДРАТЕ
// ----------------------------------------

function renderWordSearch() {
  const wrapper = document.createElement("div");
  wrapper.className = "word-search";

  const list = document.createElement("div");
  list.className = "word-list";

  list.innerHTML = "<strong>Найди слова:</strong>";

  taskData.words.forEach(word => {
    const item = document.createElement("span");
    item.className = "word-target";
    item.textContent = word;
    item.dataset.word = word;
    list.appendChild(item);
  });

  const grid = document.createElement("div");
  grid.className = "letter-grid";

  taskData.grid.forEach((row, rowIndex) => {
    row.forEach((letter, colIndex) => {
      const cell = document.createElement("button");

      cell.type = "button";
      cell.className = "letter-cell";
      cell.textContent = letter;
      cell.dataset.row = rowIndex;
      cell.dataset.col = colIndex;

      cell.addEventListener("click", () => {
        selectWordCell(rowIndex, colIndex);
      });

      grid.appendChild(cell);
    });
  });

  wrapper.appendChild(list);
  wrapper.appendChild(grid);

  const counter = document.createElement("p");
  counter.className = "task-counter";
  counter.id = "wordCounter";
  counter.textContent = `Найдено: 0 / ${taskData.words.length}`;

  wrapper.appendChild(counter);
  ui.answers.appendChild(wrapper);
}

function selectWordCell(row, col) {
  if (state.answered) return;

  if (!firstCell) {
    firstCell = { row, col };

    document
      .querySelectorAll(".letter-cell")
      .forEach(cell => {
        cell.classList.remove("selected");
      });

    getCell(row, col).classList.add("selected");
    return;
  }

  const secondCell = { row, col };

  const word = getWordBetween(firstCell, secondCell);

  if (word) {
    const reversed = word.split("").reverse().join("");

    const found = taskData.words.find(target =>
      target === word || target === reversed
    );

    if (found && !foundWords.includes(found)) {
      foundWords.push(found);

      markFoundWord(firstCell, secondCell);

      const target = document.querySelector(
        `.word-target[data-word="${found}"]`
      );

      if (target) target.classList.add("found");

      ui.feedback.textContent = `Отлично! Найдено слово: ${found}`;
    } else {
      ui.feedback.textContent = found
        ? "Это слово уже найдено."
        : "Здесь нет нужного слова. Попробуй ещё раз.";
    }
  } else {
    ui.feedback.textContent =
      "Выбери прямую линию: горизонтально, вертикально или по диагонали.";
  }

  firstCell = null;

  document
    .querySelectorAll(".letter-cell")
    .forEach(cell => {
      cell.classList.remove("selected");
    });

  const counter = document.getElementById("wordCounter");

  if (counter) {
    counter.textContent =
      `Найдено: ${foundWords.length} / ${taskData.words.length}`;
  }

  if (foundWords.length === taskData.words.length) {
    completeTask(taskData.explanation ||
      "Ты нашёл все спрятанные слова!");
  }
}

function getCell(row, col) {
  return document.querySelector(
    `.letter-cell[data-row="${row}"][data-col="${col}"]`
  );
}

function getWordBetween(start, end) {
  const rowDiff = end.row - start.row;
  const colDiff = end.col - start.col;

  const rowStep = Math.sign(rowDiff);
  const colStep = Math.sign(colDiff);

  if (
    rowDiff !== 0 &&
    colDiff !== 0 &&
    Math.abs(rowDiff) !== Math.abs(colDiff)
  ) {
    return "";
  }

  let word = "";
  let row = start.row;
  let col = start.col;

  while (true) {
    word += taskData.grid[row][col];

    if (row === end.row && col === end.col) break;

    row += rowStep;
    col += colStep;
  }

  return word;
}

function markFoundWord(start, end) {
  const rowStep = Math.sign(end.row - start.row);
  const colStep = Math.sign(end.col - start.col);

  let row = start.row;
  let col = start.col;

  while (true) {
    const cell = getCell(row, col);

    if (cell) {
      cell.classList.add("found-cell");
      cell.disabled = true;
    }

    if (row === end.row && col === end.col) break;

    row += rowStep;
    col += colStep;
  }
}

// ----------------------------------------
// ТИП 2. САМОСТОЯТЕЛЬНЫЙ ВВОД ОТВЕТА
// ----------------------------------------

function renderTextInput() {
  const wrapper = document.createElement("div");
  wrapper.className = "text-task";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-input";
  input.placeholder = "Введи свой ответ...";

  const button = document.createElement("button");
  button.className = "task-submit";
  button.textContent = "Проверить ответ";

  button.addEventListener("click", () => {
    checkTextAnswer(input.value);
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      checkTextAnswer(input.value);
    }
  });

  wrapper.appendChild(input);
  wrapper.appendChild(button);

  ui.answers.appendChild(wrapper);

  input.focus();
}

function normalizeAnswer(value) {
  return value
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[.,!?;:«»"]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function checkTextAnswer(value) {
  const normalized = normalizeAnswer(value);

  if (!normalized) {
    ui.feedback.textContent = "Сначала введи ответ.";
    return;
  }

  const accepted = taskData.answer.map(normalizeAnswer);

  if (accepted.includes(normalized)) {
    completeTask(taskData.explanation);
  } else {
    ui.feedback.textContent =
      "Пока неверно. Попробуй ещё раз!";
  }
}

// ----------------------------------------
// ТИП 3. СОСТАВЛЕНИЕ СЛОВ ИЗ БУКВ
// ----------------------------------------

function renderWordBuilder() {
  const wrapper = document.createElement("div");
  wrapper.className = "text-task";

  const source = document.createElement("div");
  source.className = "source-word";
  source.textContent = taskData.sourceWord;

  const counter = document.createElement("p");
  counter.className = "task-counter";
  counter.id = "builtCounter";

  const input = document.createElement("input");
  input.type = "text";
  input.className = "task-input";
  input.placeholder = "Введи английское слово...";

  const button = document.createElement("button");
  button.className = "task-submit";
  button.textContent = "Добавить слово";

  const list = document.createElement("div");
  list.className = "built-word-list";
  list.id = "builtWordList";

  button.addEventListener("click", () => {
    addBuiltWord(input.value);
  });

  input.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      addBuiltWord(input.value);
    }
  });

  wrapper.appendChild(source);
  wrapper.appendChild(counter);
  wrapper.appendChild(input);
  wrapper.appendChild(button);
  wrapper.appendChild(list);

  ui.answers.appendChild(wrapper);

  updateBuiltWords();
  input.focus();
}

function canBuildWord(word) {
  const sourceLetters = taskData.sourceWord
    .toUpperCase()
    .split("");

  const usedLetters = word.split("");

  for (const letter of usedLetters) {
    const index = sourceLetters.indexOf(letter);

    if (index === -1) return false;

    sourceLetters.splice(index, 1);
  }

  return true;
}

function addBuiltWord(value) {
  const word = value.trim().toUpperCase();

  if (!word) {
    ui.feedback.textContent = "Введи слово.";
    return;
  }

  if (builtWords.includes(word)) {
    ui.feedback.textContent = "Ты уже добавил это слово.";
    return;
  }

  if (!canBuildWord(word)) {
    ui.feedback.textContent =
      "В этом слове используются буквы, которых нет в исходном слове, или одна из букв повторяется слишком часто.";
    return;
  }

  if (!taskData.answers.includes(word)) {
    ui.feedback.textContent =
      "Такое слово не входит в список принимаемых ответов. Попробуй другое.";
    return;
  }

  builtWords.push(word);

  const input = ui.answers.querySelector(".task-input");
  if (input) input.value = "";

  ui.feedback.textContent = `Принято: ${word}`;

  updateBuiltWords();

  if (builtWords.length === taskData.answers.length) {
    completeTask(taskData.explanation);
  }
}

function updateBuiltWords() {
  const counter = document.getElementById("builtCounter");
  const list = document.getElementById("builtWordList");

  if (counter) {
    counter.textContent =
      `Составлено: ${builtWords.length} / ${taskData.answers.length}`;
  }

  if (list) {
    list.innerHTML = "";

    builtWords.forEach(word => {
      const item = document.createElement("span");
      item.className = "built-word";
      item.textContent = word;
      list.appendChild(item);
    });
  }
}

// ----------------------------------------
// ТИП 4. СБОРКА ПРЕДЛОЖЕНИЯ
// ----------------------------------------

function renderSentenceOrder() {
  const wrapper = document.createElement("div");
  wrapper.className = "text-task";

  const selected = document.createElement("div");
  selected.className = "sentence-selected";
  selected.id = "sentenceSelected";
  selected.textContent = "Нажимай на слова в правильном порядке";

  const pool = document.createElement("div");
  pool.className = "sentence-pool";

  // Перемешиваем слова
  const shuffled = [...taskData.words].sort(
    () => Math.random() - 0.5
  );

  shuffled.forEach((word, index) => {
    const button = document.createElement("button");

    button.className = "word-tile";
    button.textContent = word;
    button.dataset.index = index;

    button.addEventListener("click", () => {
      if (button.disabled || state.answered) return;

      selectedSentenceWords.push({
        word,
        button
      });

      button.disabled = true;
      button.classList.add("used");

      updateSentenceDisplay();
    });

    pool.appendChild(button);
  });

  const reset = document.createElement("button");
  reset.className = "task-submit secondary";
  reset.textContent = "Начать заново";

  reset.addEventListener("click", () => {
    selectedSentenceWords = [];

    pool.querySelectorAll("button").forEach(button => {
      button.disabled = false;
      button.classList.remove("used");
    });

    updateSentenceDisplay();
    ui.feedback.textContent = "";
  });

  const check = document.createElement("button");
  check.className = "task-submit";
  check.textContent = "Проверить предложение";

  check.addEventListener("click", checkSentence);

  wrapper.appendChild(selected);
  wrapper.appendChild(pool);
  wrapper.appendChild(reset);
  wrapper.appendChild(check);

  ui.answers.appendChild(wrapper);
}

function updateSentenceDisplay() {
  const display = document.getElementById("sentenceSelected");

  if (!display) return;

  display.textContent = selectedSentenceWords.length
    ? selectedSentenceWords.map(item => item.word).join(" ")
    : "Нажимай на слова в правильном порядке";
}

function checkSentence() {
  const actual = selectedSentenceWords.map(item => item.word);
  const expected = taskData.answer;

  if (
    actual.length === expected.length &&
    actual.every((word, index) => word === expected[index])
  ) {
    completeTask(taskData.explanation);
  } else {
    ui.feedback.textContent =
      "Порядок слов пока неправильный. Попробуй ещё раз.";
  }
}

// ----------------------------------------
// ТИП 5. ВЫБОР ОТВЕТА
// ----------------------------------------

function renderChoice() {
  taskData.options.forEach((answer, index) => {
    const button = document.createElement("button");

    button.className = "answer-button";
    button.textContent = `${["А", "Б", "В", "Г"][index]}. ${answer}`;

    button.addEventListener("click", () => {
      if (index === taskData.correct) {
        completeTask(taskData.explanation);
      } else {
        button.classList.add("wrong");
        button.disabled = true;

        ui.feedback.textContent =
          "Не совсем! Подумай ещё и попробуй другой вариант.";
      }
    });

    ui.answers.appendChild(button);
  });
}

// ----------------------------------------
// ТИП 6. СООТНЕСЕНИЕ ТЕРМИН — ОПРЕДЕЛЕНИЕ
// ----------------------------------------

function renderMatch() {
  const wrapper = document.createElement("div");
  wrapper.className = "match-task";

  const termsCol = document.createElement("div");
  termsCol.className = "match-column";

  const defsCol = document.createElement("div");
  defsCol.className = "match-column";

  const pairs = taskData.pairs;

  // Перемешиваем определения
  const shuffledDefs = pairs
    .map((pair, index) => ({ pair, index }))
    .sort(() => Math.random() - 0.5);

  let selectedTerm = null;
  let matchedCount = 0;

  pairs.forEach((pair, index) => {
    const termButton = document.createElement("button");
    termButton.type = "button";
    termButton.className = "match-item match-term";
    termButton.textContent = pair.term;
    termButton.dataset.index = index;

    termButton.addEventListener("click", () => {
      if (state.answered) return;
      if (termButton.classList.contains("matched")) return;

      // Снимаем выделение с других терминов
      termsCol.querySelectorAll(".match-term").forEach(btn => {
        btn.classList.remove("selected");
      });

      selectedTerm = { index, button: termButton };
      termButton.classList.add("selected");
      ui.feedback.textContent =
        `Выбран термин: ${pair.term}. Теперь выбери определение.`;
    });

    termsCol.appendChild(termButton);
  });

  shuffledDefs.forEach(({ pair, index }) => {
    const defButton = document.createElement("button");
    defButton.type = "button";
    defButton.className = "match-item match-def";
    defButton.textContent = pair.definition;
    defButton.dataset.index = index;

    defButton.addEventListener("click", () => {
      if (state.answered) return;
      if (defButton.classList.contains("matched")) return;

      if (!selectedTerm) {
        ui.feedback.textContent = "Сначала выбери термин слева.";
        return;
      }

      if (selectedTerm.index === index) {
        // Верно
        selectedTerm.button.classList.remove("selected");
        selectedTerm.button.classList.add("matched");
        selectedTerm.button.disabled = true;

        defButton.classList.add("matched");
        defButton.disabled = true;

        matchedCount++;
        ui.feedback.textContent = `Верно: ${pair.term}.`;

        selectedTerm = null;

        if (matchedCount === pairs.length) {
          completeTask(taskData.explanation);
        }
      } else {
        // Неверно
        defButton.classList.add("wrong");
        setTimeout(() => defButton.classList.remove("wrong"), 800);

        ui.feedback.textContent =
          "Не совпадает. Попробуй другое определение.";

        selectedTerm.button.classList.remove("selected");
        selectedTerm = null;
      }
    });

    defsCol.appendChild(defButton);
  });

  wrapper.appendChild(termsCol);
  wrapper.appendChild(defsCol);
  ui.answers.appendChild(wrapper);
}

// ----------------------------------------
// ОБЩЕЕ ЗАВЕРШЕНИЕ ЗАДАНИЯ
// ----------------------------------------

function completeTask(message) {
  if (state.answered) return;

  state.answered = true;

  ui.feedback.textContent =
    "Верно! " + (message || "Испытание пройдено.");

  updateInterface();

  const nextButton = document.createElement("button");
  nextButton.className = "answer-button correct";

  // ─── АУДИТОРИЯ ───
  if (state.scene === "classroom") {
    nextButton.textContent = "Вернуться в аудиторию →";

    nextButton.addEventListener("click", () => {
      ui.questionWindow.hidden = true;
      state.questionOpen = false;

      // Сохраняем выполненное задание
      state.answered = true;

      // Перерисовываем аудиторию:
      // дверь должна стать открытой
      drawCurrentRoom();
      updateInterface();
    });

    ui.answers.appendChild(nextButton);
    return;
  }

  // ─── Дополнительные локации ───
if (
  state.scene === "dining" ||
  state.scene === "wardrobe" ||
  state.scene === "library"
) {
  nextButton.textContent = "Продолжить исследование →";

  nextButton.addEventListener("click", () => {
    ui.questionWindow.hidden = true;
    state.questionOpen = false;
    state.answered = false;
    ui.feedback.textContent = "";
  });

  ui.answers.appendChild(nextButton);

  // ─── Интересный факт текущего задания ───

  if (taskData.interestingFact) {
    const factButton = document.createElement("button");

    factButton.textContent =
      taskData.factTitle || "💡 Интересный факт";

    Object.assign(factButton.style, {
      background: "transparent",
      border: "none",
      color: "#527b91",
      textDecoration: "underline",
      fontSize: "15px",
      cursor: "pointer",
      padding: "10px",
      display: "block",
      margin: "5px auto"
    });

    factButton.addEventListener("click", () => {
      showDiningFact(
        taskData.interestingFact,
        taskData.factTitle || "💡 Интересный факт"
      );
    });

    ui.answers.appendChild(factButton);
  }

  return;
}

  // ─── ФАКУЛЬТЕТСКИЕ КОМНАТЫ ───

  const faculty = faculties[state.faculty];

  const isLastTask =
    state.challenge >= faculty.tasks.length - 1;

  nextButton.textContent =
    isLastTask ? "Завершить →" : "Продолжить →";

  nextButton.addEventListener("click", () => {
    ui.questionWindow.hidden = true;
    state.questionOpen = false;

    if (isLastTask) {
      finishFaculty();
    } else {
      state.challenge++;
      state.answered = false;

      drawCurrentRoom();
      updateInterface();
    }
  });

  ui.answers.appendChild(nextButton);
}

  // ========================================
  // 9. ЗАВЕРШЕНИЕ МАРШРУТА
  // ========================================

function finishGame() {
  const faculty = faculties[state.faculty];

  const finishIntro = ui.finishWindow.querySelector(".finish-intro");
  const finishSite = ui.finishWindow.querySelector(".finish-site");

  if (finishIntro) {
    finishIntro.innerHTML = `
      Поздравляем! Ты успешно прошёл(ла) маршрут
      <strong>«${faculty.short}».</strong>
    `;
  }

  if (finishSite) {
    finishSite.href =
      faculty.admissionUrl || "http://isu.ru/Abitur/pk2026/main/";

    finishSite.innerHTML = `
      Приёмная кампания · ${faculty.short}
      <span>↗</span>
    `;
  }

  ui.finishWindow.hidden = false;
  state.started = false;
}

  // ========================================
  // 10. ИНТЕРФЕЙС
  // ========================================

// ========================================
// 10. ИНТЕРФЕЙС
// ========================================

function updateInterface() {
  document.body.classList.toggle(
    "in-hall",
    state.scene === "hall"
  );

  if (state.scene === "hall") {
    ui.location.style.display = "";
    ui.location.textContent = "Главный холл";

    ui.route.textContent = "Пока не выбран";
    ui.progress.textContent = "0 / 3";

    return;
  }

  // ─── НОВЫЕ КОМНАТЫ ───

  if (state.scene === "dining") {
    ui.location.style.display = "none";
    ui.route.textContent = "Столовая";
    ui.progress.textContent = "0 / 1";
    return;
  }

  if (state.scene === "wardrobe") {
    ui.location.style.display = "none";
    ui.route.textContent = "Гардероб";
    ui.progress.textContent = "0 / 1";
    return;
  }

  if (state.scene === "library") {
    ui.location.style.display = "none";
    ui.route.textContent = "Библиотека";
    ui.progress.textContent = "0 / 1";
    return;
  }

  // ─── ФАКУЛЬТЕТСКИЕ АУДИТОРИИ ───

  const faculty = faculties[state.faculty];

  ui.location.style.display = "none";
  ui.route.textContent = faculty.short;

  ui.progress.textContent =
    `${state.challenge + (state.answered ? 1 : 0)} / 3`;
}

  // ========================================
  // 11. ДВИЖЕНИЕ
  // ========================================

  function update(dt) {
if (
  !state.started ||
  state.questionOpen ||
  state.transitioning
) {
  state.nearby = null;
  ui.hint.textContent = "";
  return;
}
    const p = state.player;
    const keys = state.keys;

    let dx = 0;
    let dy = 0;

    if (
      keys.has("ArrowLeft") ||
      keys.has("a")
    ) dx--;

    if (
      keys.has("ArrowRight") ||
      keys.has("d")
    ) dx++;

    if (
      keys.has("ArrowUp") ||
      keys.has("w")
    ) dy--;

    if (
      keys.has("ArrowDown") ||
      keys.has("s")
    ) dy++;

    // Диагональное движение не должно быть быстрее
    if (dx && dy) {
      dx *= Math.SQRT1_2;
      dy *= Math.SQRT1_2;
    }

    p.x += dx * p.speed * dt;
    p.y += dy * p.speed * dt;

    // Границы помещения
    p.x = Math.max(30, Math.min(870, p.x));
    p.y = Math.max(90, Math.min(565, p.y));

    state.nearby = nearObject();

    ui.hint.hidden = !state.nearby;

    if (state.nearby) {
      if (state.nearby.type === "facultyDoor") {
        ui.hint.textContent =
          "Нажми пробел, чтобы войти на факультет";

      } else if (state.nearby.type === "desk") {
        ui.hint.textContent =
          "Нажми пробел, чтобы получить задание";

      } else {
        ui.hint.textContent =
          "Нажми пробел, чтобы пройти в следующую комнату";
      }
    }

    if (ui.backButton) {
  ui.backButton.hidden =
    !state.started ||
    state.scene === "hall" ||
    !ui.finishWindow.hidden;
}
  }

  // ========================================
  // 12. ИГРОВОЙ ЦИКЛ
  // ========================================

  let renderedSceneKey = "";

  function render() {
    const sceneKey = [
      state.scene,
      state.faculty,
      state.challenge,
      state.answered
    ].join("|");

    // Статический интерьер перестраивается только при смене комнаты
// или состояния двери; персонаж обновляется отдельно каждый кадр.

if (sceneKey !== renderedSceneKey) {

  if (state.scene === "hall") {
    drawHall();

  } else if (state.scene === "classroom") {
    drawClassroom();

  } else if (state.scene === "dining") {
    drawDiningRoom();

  } else if (state.scene === "wardrobe") {
    drawWardrobeRoom();

  } else if (state.scene === "library") {
    drawLibraryRoom();
  }

  renderedSceneKey = sceneKey;
}

    drawPlayer();
  }

  let lastTime = 0;

  function gameLoop(timestamp) {
    const dt = Math.min(
      (timestamp - lastTime) / 1000 || 0,
      0.04
    );

    lastTime = timestamp;

    update(dt);
    render();

    requestAnimationFrame(gameLoop);
  }



/// ========================================
// 13. УПРАВЛЕНИЕ КЛАВИАТУРОЙ
// ========================================

window.addEventListener("keydown", event => {

  // Если пользователь печатает в текстовом поле,
  // не перехватываем клавиши управления игрой
  const isTyping =
    event.target.tagName === "INPUT" ||
    event.target.tagName === "TEXTAREA" ||
    event.target.isContentEditable;

  if (isTyping) {
    if (event.key === "Enter") {
      event.preventDefault();
    }

    return;
  }

  const key = event.key.length === 1
    ? event.key.toLowerCase()
    : event.key;

  if (
    ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "]
      .includes(key)
  ) {
    event.preventDefault();
  }

  if (key === "e" || key === " ") {
    interact();
    return;
  }

  state.keys.add(key);
});

window.addEventListener("keyup", event => {

  const isTyping =
    event.target.tagName === "INPUT" ||
    event.target.tagName === "TEXTAREA" ||
    event.target.isContentEditable;

  if (isTyping) return;

  const key = event.key.length === 1
    ? event.key.toLowerCase()
    : event.key;

  state.keys.delete(key);
});

// ========================================
// УПРАВЛЕНИЕ КЛИКАМИ: МЫШЬ И СЕНСОР
// ========================================

function getSvgCoordinates(event) {
  const point = svg.createSVGPoint();

  point.x = event.clientX;
  point.y = event.clientY;

  const svgPoint = point.matrixTransform(
    svg.getScreenCTM().inverse()
  );

  return {
    x: svgPoint.x,
    y: svgPoint.y
  };
}


function handleScenePointer(event) {

  if (
    !state.started ||
    state.questionOpen ||
    state.transitioning ||
    !ui.finishWindow.hidden
  ) {
    return;
  }

  const { x, y } = getSvgCoordinates(event);
  

  // ========================================
// ХОЛЛ — КЛИКИ ПО ДВЕРЯМ И ТАБЛИЧКАМ
// ========================================

if (state.scene === "hall") {

  // ─── Двери факультетов ───
  const door = doors.find(d =>
    x >= d.x &&
    x <= d.x + d.width &&
    y >= d.y &&
    y <= d.y + d.height
  );

  if (door) {
    enterFaculty(door.id);
    return;
  }

  // ─── Столовая ───
  if (
    x >= 10 && x <= 110 &&
    y >= 355 && y <= 403
  ) {
    enterDiningRoom();
    return;
  }

  // ─── Гардероб ───
  if (
    x >= 400 && x <= 500 &&
    y >= 355 && y <= 403
  ) {
    enterWardrobeRoom();
    return;
  }

  // ─── Библиотека ───
  if (
    x >= 795 && x <= 885 &&
    y >= 325 && y <= 373
  ) {
    enterLibraryRoom();
    return;
  }

  return;
}


  // ========================================
  // АУДИТОРИИ
  // ========================================

  if (state.scene === "classroom") {

    // Клик по столу с заданием
    if (
      !state.answered &&
      Math.hypot(x - 450, y - 400) < 110
    ) {
      openQuestion();
      return;
    }

    // Клик по двери в следующую комнату
    if (
      state.answered &&
      x >= 720 &&
      x <= 800 &&
      y >= 260 &&
      y <= 395
    ) {
      goNextRoom();
      return;
    }
  }

  // ========================================
// СТОЛОВАЯ — ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ
// ========================================

if (state.scene === "dining") {

// Меню на левой стене
if (
  x >= 40 && x <= 240 &&
  y >= 55 && y <= 210
) {
  openDiningTask("menu");
  return;
}

  // ─── Витрина с едой ───
  if (
    x >= 295 && x <= 835 &&
    y >= 95 && y <= 225
  ) {
    openDiningTask("food");
    return;
  }

  // ─── Подносы ───
  if (
    x >= 35 && x <= 190 &&
    y >= 300 && y <= 363
  ) {
    openDiningTask("trays");
    return;
  }

  // ─── Полки с посудой ───
  if (
    x >= 720 && x <= 875 &&
    y >= 240 && y <= 428
  ) {
    openDiningTask("dishes");
    return;
  }
}

// ========================================
// ГАРДЕРОБ — ИНТЕРАКТИВНЫЕ ЗОНЫ
// ========================================

if (state.scene === "wardrobe") {

  // Зеркало — проверяем первым, так как оно находится
  // рядом с одеждой
  if (x >= 40 && x <= 150 && y >= 160 && y <= 340) {
    openWardrobeTask("mirror");
    return;
  }

  // Вешалка и одежда
  if (x >= 150 && x <= 720 && y >= 150 && y <= 300) {
    openWardrobeTask("clothes");
    return;
  }

  // Шапки и шарф
  if (x >= 150 && x <= 670 && y >= 285 && y <= 365) {
    openWardrobeTask("hats");
    return;
  }

  // Стойка
  if (x >= 245 && x <= 655 && y >= 395 && y <= 550) {
    openWardrobeTask("counter");
    return;
  }
}

// ========================================
// БИБЛИОТЕКА — ИНТЕРАКТИВНЫЕ ОБЪЕКТЫ
// ========================================

if (state.scene === "library") {

  // ─── Старая рукопись ───
  if (
    x >= 80 && x <= 230 &&
    y >= 390 && y <= 500
  ) {
    openLibraryTask("manuscript");
    return;
  }

  // ─── Лупа ───
  if (
    x >= 690 && x <= 820 &&
    y >= 405 && y <= 520
  ) {
    openLibraryTask("magnifier");
    return;
  }

  // ─── Книжные шкафы ───
  if (
    x >= 35 && x <= 225 &&
    y >= 55 && y <= 385
  ) {
    openLibraryTask("books");
    return;
  }

  // ─── Стол библиотекаря ───
  if (
    x >= 300 && x <= 600 &&
    y >= 320 && y <= 490
  ) {
    openLibraryTask("librarian");
    return;
  }
}
}


// ========================================
// КУРСОР ПРИ НАВЕДЕНИИ
// ========================================

function handleSceneHover(event) {

  // Убираем предыдущую подсветку
  sceneLayer.querySelectorAll(".door.hovered")
    .forEach(door => door.classList.remove("hovered"));

  sceneLayer.querySelectorAll(".task-hover-glow.active")
    .forEach(glow => glow.classList.remove("active"));

  if (
    event.pointerType !== "mouse" ||
    !state.started ||
    state.questionOpen ||
    state.transitioning ||
    !ui.finishWindow.hidden
  ) {
    svg.style.cursor = "default";
    return;
  }

  const { x, y } = getSvgCoordinates(event);

  let interactive = false;

  /// ========================================
// ХОЛЛ — ДВЕРИ И ТАБЛИЧКИ
// ========================================

if (state.scene === "hall") {

  // ─── Двери факультетов ───
  const door = doors.find(d =>
    x >= d.x &&
    x <= d.x + d.width &&
    y >= d.y &&
    y <= d.y + d.height
  );

  if (door) {
    interactive = true;

    const doorElement = sceneLayer.querySelector(
      `.door[data-door-id="faculty-${door.id}"]`
    );

    if (doorElement) {
      doorElement.classList.add("hovered");
    }
  }

  // ─── Столовая ───
  if (
    x >= 10 && x <= 110 &&
    y >= 355 && y <= 403
  ) {
    interactive = true;
  }

  // ─── Гардероб ───
  if (
    x >= 400 && x <= 500 &&
    y >= 355 && y <= 403
  ) {
    interactive = true;
  }

  // ─── Библиотека ───
  if (
    x >= 795 && x <= 885 &&
    y >= 325 && y <= 373
  ) {
    interactive = true;
  }
}

  // ========================================
  // АУДИТОРИЯ
  // ========================================

  if (state.scene === "classroom") {

    // Стол с заданием
    if (
      !state.answered &&
      Math.hypot(x - 450, y - 400) < 110
    ) {
      interactive = true;

      const glow = sceneLayer.querySelector(".task-hover-glow");

      if (glow) {
        glow.classList.add("active");
      }
    }

    // Дверь в следующую комнату
    if (
      state.answered &&
      x >= 720 &&
      x <= 800 &&
      y >= 260 &&
      y <= 395
    ) {
      interactive = true;

      const exitDoor = sceneLayer.querySelector(
        '.door[data-door-id="next-room"]'
      );

      if (exitDoor) {
        exitDoor.classList.add("hovered");
      }
    }
  }

  // ========================================
// СТОЛОВАЯ — НАВЕДЕНИЕ НА ОБЪЕКТЫ
// ========================================

if (state.scene === "dining") {

// Наведение на меню
if (
  x >= 40 && x <= 240 &&
  y >= 55 && y <= 210
) {
  interactive = true;
}

  // Витрина
  else if (
    x >= 295 && x <= 835 &&
    y >= 95 && y <= 225
  ) {
    interactive = true;
  }

  // Подносы
  else if (
    x >= 35 && x <= 190 &&
    y >= 300 && y <= 363
  ) {
    interactive = true;
  }

  // Полки
  else if (
    x >= 720 && x <= 875 &&
    y >= 240 && y <= 428
  ) {
    interactive = true;
  }
}

  svg.style.cursor = interactive
    ? "pointer"
    : "default";
}


// Обработчики мыши и сенсорного экрана
svg.addEventListener("pointerup", handleScenePointer);
svg.addEventListener("pointermove", handleSceneHover);
svg.addEventListener("pointerleave", () => {
  svg.style.cursor = "default";
});

// ========================================
// 14. КНОПКИ И ЗАПУСК
// ========================================

const startButton = $("startButton");

startButton.addEventListener("touchend", (event) => {
  event.preventDefault();

  state.started = true;
  ui.welcome.style.display = "none";
}, { passive: false });

startButton.addEventListener("click", () => {
  if (state.started) return;

  state.started = true;
  ui.welcome.style.display = "none";
});

$("closeQuestion").addEventListener("click", closeQuestion);

$("returnButton").addEventListener("click", returnToHall);

updateInterface();
requestAnimationFrame(gameLoop);


})();