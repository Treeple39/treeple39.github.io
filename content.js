// 这是站点唯一需要频繁编辑的内容文件。换成真实经历后，界面会自动更新。
// 可选 images: ["图片路径", ...]；portrait: "透明立绘路径"。视频优先，随后按顺序浏览图片。
// 如需自定义顺序，使用 media 数组代替 image、images 和 video，示例见 README。
window.PORTFOLIO = {
  menuPortrait: {
    src: "assets/models/tree-h80.glb",
    poster: "assets/models/tree-h80.webp",
    posterTall: "assets/models/tree-h80-tall.webp",
    hideTall: ["HairJoint_LongHair"],
    head: "Head",
    yaw: 83,
    pitch: -4,
    roll: 166,
    height: .49,
    framing: { x: .221, below: .32 },
    pose: { Head: [-39, -18.5, 8.6], HairJoint_SideHair: [46, 0, 0], HairJoint_LongHair: [26, 0, 0] },
    glance: [-26, -50, 2],
    bust: {
      chest: "Chest", upperChest: "UpperChest", neck: "Neck",
      left: "ShoulderL", right: "ShoulderR"
    },
    scales: { HairJoint_Drops: [.79, .74, .92] },
    eyes: ["J_Adj_L_FaceEye", "J_Adj_R_FaceEye"],
    palette: {
      hair: "source", hairMix: .12, rim: "#00e4be", iris: "#47ffc8",
      coat: "#a4f5d3", accent: "#ff4979",
      shadow: "#93f7d7", line: "#003b42", ink: "#020d09"
    },
    materials: {
      Headphones: "headset", Glasses: "metal", Drops: "metal", Orbit: "submerged",
      PinsPink: "accent", PinsWhite: "hair", Studs: "ink", Belt: "ink", Jacket: "jacket"
    }
  },
  projects: [
    {
      id: "meeting-sunshine",
      guideTitle: "晾晒时光",
      category: "game",
      type: "TapTap · Android demo",
      title: "Meeting Sunshine",
      subtitle: "Game programmer",
      image: "assets/projects/meeting-sunshine.png",
      tags: ["Programming", "Android demo"],
      description: "A mobile game about the little spirits who dry laundry on neighborhood balconies. I worked on the programming.",
      url: "https://www.taptap.cn/app/727332?os=android",
      featured: true
    },
    {
      id: "ue-endfield-prototype",
      guideTitle: "终末地 UE 原型",
      category: "game",
      type: "Unreal Engine · In development",
      title: "Endfield Study",
      subtitle: "Character rendering study",
      image: "assets/projects/ue-poster.jpg",
      video: "assets/projects/ue-turntable.mp4",
      tags: ["Unreal Engine", "In development"],
      description: "An Unreal Engine prototype inspired by Arknights: Endfield.",
      featured: false
    },
    {
      id: "treeagent",
      guideTitle: "TreeAgent 游戏开发工具",
      category: "tool",
      type: "Developer tool · In development",
      title: "TreeAgent",
      subtitle: "Tools for game development",
      tags: ["Developer tool", "In development"],
      description: "A tool for game development, currently in development.",
      featured: false
    },
    {
      id: "lingqi-workshop",
      guideTitle: "灵栖工坊",
      category: "game",
      type: "TapTap · PC Demo",
      title: "Lingqi Workshop",
      subtitle: "Lead programmer",
      tags: ["Lead programmer", "PC Demo"],
      description: "Lead programmer on a bead-art simulation game.",
      url: "https://www.taptap.cn/app/983216?os=pc",
      featured: true
    },
    {
      id: "plugging-the-mask",
      guideTitle: "面具拼接",
      category: "game",
      type: "GGJ 2026 · 48H Game Jam",
      title: "plugging-the-mask",
      subtitle: "Sole programmer · 48-hour Unity game jam",
      tags: ["Unity", "HTML5", "Game Jam"],
      description: "A browser game made in 48 hours for Global Game Jam 2026.",
      url: "https://treeple.itch.io/plugging-the-mask",
      featured: true
    },
    {
      id: "loopangel",
      guideTitle: "画圈的天使",
      category: "game",
      type: "Game Jam Project",
      title: "Loop Angel",
      subtitle: "Sole programmer · Browser demo",
      tags: ["Unity", "HTML5", "Game Jam"],
      description: "A browser game started at a game jam and still being developed.",
      url: "https://treeple.itch.io/loopangel",
      featured: true
    },
    {
      id: "catcleaner",
      guideTitle: "猫咪清洁工",
      category: "game",
      type: "Released · Game Jam Project",
      title: "CatCleaner",
      subtitle: "Sole programmer · Unity browser game",
      tags: ["Unity", "HTML5", "Released"],
      description: "A released Unity game jam project, playable in the browser.",
      url: "https://treeple.itch.io/catcleaner",
      featured: false
    }
  ]
};
