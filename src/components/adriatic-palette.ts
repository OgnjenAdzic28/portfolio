export type Stop = [number, string];

/** The colors of the scene at one time of day. The shapes never change. */
export type Palette = {
  sky: Stop[];
  /** The brighter western sky, laid over the left of the scene. */
  west: Stop[];
  /** Left to right along each ridge, farthest ridge first. */
  ridges: [Stop[], Stop[], Stop[], Stop[]];
  haze: Stop[];
  waterline: Stop[];
  cloudy: boolean;
  /** Whether the ship's lights are on. The water is lit to match. */
  lit: boolean;
  ship: {
    bridge: string;
    windows: string;
    masts: string;
    /** The edge and face of each stack, bow to stern. */
    containers: [string, string][];
    ribs: string;
    hull: string;
    stripe: string;
    keel: string;
    rail: string;
  };
};

export const dusk: Palette = {
  sky: [
    [0, "#294b81"],
    [0.33, "#506393"],
    [0.55, "#6a6991"],
    [0.78, "#8d6881"],
    [1, "#475375"],
  ],
  west: [
    [0, "#495e94"],
    [0.17, "#606b9e"],
    [0.35, "#847ba6"],
    [0.52, "#ae86a0"],
    [0.64, "#d48b8f"],
    [0.74, "#f78b77"],
    [0.81, "#ff8767"],
    [0.86, "#fc775e"],
    [0.9, "#db6968"],
    [0.94, "#a66274"],
    [1, "#695c76"],
  ],
  ridges: [
    [
      [0.32, "#89627b"],
      [0.5, "#595777"],
      [0.7, "#394c72"],
    ],
    [
      [0.47, "#595675"],
      [0.65, "#3a4b71"],
      [0.86, "#293f66"],
    ],
    [
      [0.18, "#735975"],
      [0.34, "#775c78"],
      [0.52, "#2e4268"],
      [0.68, "#263c62"],
      [0.93, "#102d54"],
    ],
    [
      [0.36, "#574e6d"],
      [0.48, "#304367"],
      [0.6, "#273b60"],
      [0.79, "#142f54"],
      [1, "#041e3e"],
    ],
  ],
  haze: [
    [0.75, "#ae91ac00"],
    [0.91, "#ae91ac12"],
    [1, "#c09bb33a"],
  ],
  waterline: [
    [0, "#282e4b"],
    [1, "#041c46"],
  ],
  cloudy: false,
  lit: true,
  ship: {
    bridge: "#192d48",
    windows: "#ffecbe",
    masts: "#07172e",
    containers: [
      ["#442834", "#040f23"],
      ...Array.from({ length: 7 }, (): [string, string] => ["#09192f", "#040f23"]),
    ],
    ribs: "#26314a52",
    hull: "#041329",
    stripe: "#081b34",
    keel: "#030f21",
    rail: "#795040",
  },
};

export const day: Palette = {
  sky: [
    [0, "#4a92cf"],
    [0.4, "#7fb6de"],
    [0.75, "#b5d6ea"],
    [1, "#d9e9f0"],
  ],
  west: [
    [0, "#6fabd9"],
    [0.35, "#a3cbe6"],
    [0.65, "#cfe3ee"],
    [0.85, "#efeee6"],
    [1, "#f4ecdf"],
  ],
  ridges: [
    [
      [0.32, "#b9cfdd"],
      [0.5, "#a4c0d3"],
      [0.7, "#94b4ca"],
    ],
    [
      [0.47, "#a1bccd"],
      [0.65, "#89aabf"],
      [0.86, "#7b9fb6"],
    ],
    [
      [0.18, "#a9c1ce"],
      [0.34, "#94b1c0"],
      [0.52, "#7899a9"],
      [0.68, "#698c9b"],
      [0.93, "#5a7f8c"],
    ],
    [
      [0.36, "#87a5b1"],
      [0.48, "#6b8e9a"],
      [0.6, "#5a808a"],
      [0.79, "#497177"],
      [1, "#3b6365"],
    ],
  ],
  haze: [
    [0.6, "#e6f0f400"],
    [0.88, "#e6f0f440"],
    [1, "#eaf2f48c"],
  ],
  waterline: [
    [0, "#8fb9cd"],
    [1, "#5f97b4"],
  ],
  cloudy: true,
  lit: false,
  ship: {
    bridge: "#eef1ef",
    windows: "#3c566b",
    masts: "#d5dbdb",
    containers: [
      ["#8f4a3c", "#b5604c"],
      ["#2f5d7c", "#3f7596"],
      ["#b98a45", "#d0a25a"],
      ["#7d3f38", "#a4544a"],
      ["#4c7370", "#5f8c87"],
      ["#2f5d7c", "#457c9d"],
      ["#a9adab", "#c6cac6"],
      ["#8f4a3c", "#b5604c"],
    ],
    ribs: "#1c2c3a38",
    hull: "#24425c",
    stripe: "#33546f",
    keel: "#7e3a36",
    rail: "#e5e8e4",
  },
};
