/* ===== 地图数据：真实 CS2 地图俯视图 + 关键点位标注 ===== */
/* 坐标系 1000 x 700，底图为 1000x700 的 PNG，标注叠加其上 */

// 关键点位：圆环 + 字母，用于标注重要位置
function site(x, y, label, color, sub) {
  return `<g class="map-site">
            <circle cx="${x}" cy="${y}" r="19" fill="rgba(13,20,32,.82)" stroke="${color}" stroke-width="2.5"/>
            <text x="${x}" y="${y + 6}" text-anchor="middle" fill="${color}" style="font-size:17px;font-weight:700">${label}</text>
            ${sub ? `<text x="${x}" y="${y + 34}" text-anchor="middle" class="zone-label" fill="${color}" style="font-size:12px">${sub}</text>` : ''}
          </g>`;
}

// 出生点标记（方框）
function spawn(x, y, label, color) {
  return `<g>
            <rect x="${x - 34}" y="${y - 15}" width="68" height="30" rx="6" fill="rgba(13,20,32,.8)" stroke="${color}" stroke-width="2"/>
            <text x="${x}" y="${y + 5}" text-anchor="middle" fill="${color}" style="font-size:13px;font-weight:700">${label}</text>
          </g>`;
}

const MAPS = {
  /* ---------------- Dust2 炙热沙城 II ---------------- */
  dust2: {
    name: "Dust2",
    build() {
      return `
        <image href="assets/maps/dust2_board.png" x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid meet"/>
        ${site(294, 115, "A", "#ffb454", "A 点")}
        ${site(726, 118, "B", "#ffb454", "B 点")}
        ${site(500, 300, "MID", "#5ac8ff", "中路")}
        ${spawn(410, 620, "T 出生", "#7ee08a")}
        ${spawn(596, 150, "CT 出生", "#ff8f8f")}
        <text x="250" y="205" class="zone-label">长 A 大道</text>
        <text x="790" y="205" class="zone-label">B 洞</text>
      `;
    }
  },

  /* ---------------- Mirage 荒漠迷城 ---------------- */
  mirage: {
    name: "Mirage",
    build() {
      return `
        <image href="assets/maps/mirage_board.png" x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid meet"/>
        ${site(252, 128, "A", "#ffb454", "A 点")}
        ${site(560, 545, "B", "#ffb454", "B 点")}
        ${site(565, 300, "MID", "#5ac8ff", "中路")}
        ${spawn(310, 470, "T 出生", "#7ee08a")}
        ${spawn(840, 195, "CT 出生", "#ff8f8f")}
        <text x="360" y="205" class="zone-label">A 大道</text>
        <text x="720" y="470" class="zone-label">B 小道</text>
      `;
    }
  },

  /* ---------------- Inferno 炼狱小镇 ---------------- */
  inferno: {
    name: "Inferno",
    build() {
      return `
        <image href="assets/maps/inferno_board.png" x="0" y="0" width="1000" height="700" preserveAspectRatio="xMidYMid meet"/>
        ${site(468, 145, "A", "#ffb454", "A 点")}
        ${site(760, 480, "B", "#ffb454", "B 点")}
        ${site(560, 340, "MID", "#5ac8ff", "中路")}
        ${spawn(205, 455, "T 出生", "#7ee08a")}
        ${spawn(835, 260, "CT 出生", "#ff8f8f")}
        <text x="690" y="235" class="zone-label">香蕉道</text>
        <text x="430" y="560" class="zone-label">拱门 ARCH</text>
      `;
    }
  }
};

/* ===== 预设战术：坐标已贴合真实地图底图 ===== */
const PRESETS = {
  dust2: [
    {
      name: "A 大坡进攻",
      desc: "长 A 封烟 + 平台火",
      marks: [
        { type: "smoke", x: 300, y: 180, color: "#9aa7b5" },
        { type: "molotov", x: 270, y: 120, color: "#ff6a3d" },
        { type: "flash", x: 330, y: 150, color: "#ffd34d" },
        { type: "arrow", x1: 410, y1: 620, x2: 300, y2: 200, color: "#4aa8ff" }
      ]
    },
    {
      name: "B 洞快攻",
      desc: "B 洞封烟 + 闪光清点",
      marks: [
        { type: "smoke", x: 720, y: 190, color: "#9aa7b5" },
        { type: "flash", x: 730, y: 145, color: "#ffd34d" },
        { type: "arrow", x1: 410, y1: 620, x2: 700, y2: 220, color: "#4aa8ff" }
      ]
    }
  ],
  mirage: [
    {
      name: "A 点爆弹进攻",
      desc: "中路万一 + A 大道双烟",
      marks: [
        { type: "smoke", x: 330, y: 175, color: "#9aa7b5" },
        { type: "smoke", x: 430, y: 150, color: "#9aa7b5" },
        { type: "flash", x: 280, y: 140, color: "#ffd34d" },
        { type: "molotov", x: 245, y: 110, color: "#ff6a3d" },
        { type: "arrow", x1: 310, y1: 470, x2: 330, y2: 200, color: "#4aa8ff" },
        { type: "arrow", x1: 565, y1: 300, x2: 300, y2: 180, color: "#4aa8ff" }
      ]
    },
    {
      name: "B 点快攻",
      desc: "B 小道封烟 + 跳台闪",
      marks: [
        { type: "smoke", x: 580, y: 500, color: "#9aa7b5" },
        { type: "flash", x: 540, y: 520, color: "#ffd34d" },
        { type: "arrow", x1: 310, y1: 470, x2: 560, y2: 520, color: "#4aa8ff" }
      ]
    }
  ],
  inferno: [
    {
      name: "A 点爆弹进攻",
      desc: "拱门烟 + 市场火",
      marks: [
        { type: "smoke", x: 470, y: 230, color: "#9aa7b5" },
        { type: "molotov", x: 500, y: 170, color: "#ff6a3d" },
        { type: "flash", x: 450, y: 175, color: "#ffd34d" },
        { type: "arrow", x1: 205, y1: 455, x2: 460, y2: 250, color: "#4aa8ff" }
      ]
    },
    {
      name: "B 点香蕉道控制",
      desc: "木板烟 + 凹槽火",
      marks: [
        { type: "smoke", x: 720, y: 380, color: "#9aa7b5" },
        { type: "molotov", x: 745, y: 450, color: "#ff6a3d" },
        { type: "flash", x: 700, y: 330, color: "#ffd34d" },
        { type: "arrow", x1: 205, y1: 455, x2: 720, y2: 400, color: "#4aa8ff" }
      ]
    }
  ]
};
