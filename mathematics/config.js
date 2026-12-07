
export const settings = {
  showDistribution: false,
};

// Only include distribution figures approved for public use.
export const distribution = [];

export const collections = [
  {
    id: "number-sense",

    title: "Number Sense & Manipulatives",

    intro:
      "Some of the first widgets I worked on at Derivita were digital versions of tools students would normally use in a classroom.",

    objective:
      "Help students understand quantities, place value, and basic arithmetic through visual representations.",

    challenge:
      "The challenge was to recreate these physical tools digitally without losing the way students naturally interact with them.",

    decisions:
      "I wanted students to be able to move beads, arrange counters, and build numbers rather than simply type an answer into a box.",

    contribution:
      "I worked independently on adapting traditional mathematics activities for digital use and created or helped develop reusable widgets for these activities.",

    impact:
      "Other implementers have used and modified these widgets for different questions and mathematical concepts.",

    examples:
      "Number racks, ten frames, decimal blocks, colored tiles, fraction ordering, and number lines.",

    demos: [
      {
        type: "rack",
        title: "Interactive Number Rack",
        options: {
          target: 7,
        },
      },
      {
        type: "decimal-blocks",
        title: "Decimal Place Value",
        options: {
          target: 246,
          initialCounts: [1, 1, 1],
        },
      },
      {
        type: "ten-frame",
        title: "Ten and More",
        options: {
          target: 14,
        },
      },
    ],
  },

  {
    id: "geometry",

    title: "Geometry & Spatial Reasoning",

    intro:
      "I've worked on a variety of geometry activities where movement and visualization can help students understand something that is difficult to show in a static diagram.",

    objective:
      "Help students explore geometric transformations, spatial relationships, and the connection between two-dimensional and three-dimensional shapes.",

    challenge:
      "It can be difficult to understand how a flat shape folds into a solid object or how a geometric transformation works from a picture alone.",

    decisions:
      "For the cube demonstration, the faces retain their dimensions as the net folds. This allows students to follow how the individual faces move and connect.",

    contribution:
      "My work at Derivita has included animated cube nets, reflections on isometric grids, dilations on radial grids, and interactive shape-coloring activities.",

    impact:
      "I've contributed to reusable geometric interactions and worked with curriculum specialists to refine questions and ensure mathematical accuracy.",

    examples:
      "Animated cube nets, isometric reflections, radial-grid dilations, and shape classification and coloring.",

    demos: [
      {
        id: "isometric-reflection",
        type: "isometric-reflection",
        title: "Reflection on an Isometric Grid",
        idea: "A reflection reverses orientation while preserving lengths and angles. Count perpendicular distance to the mirror line, not just steps along any grid direction.",
        options: {},
      },
      {
        id: "radial-dilation",
        type: "radial-dilation",
        title: "Dilation from a Center",
        idea: "A scale factor of 2 doubles every distance from the center. Corresponding vertices stay on the same rays; the image has twice the side lengths and four times the area.",
        options: { factor: 2 },
      },
      {
        type: "cube",
        title: "Folding a Cube Net",
        options: {},
      },
    ],
  },

  {
    id: "instruments",

    title: "Interactive Measurement Tools",

    intro:
      "Not every classroom activity translates easily to a screen. Rulers and protractors are two examples where the physical interaction is an important part of the exercise.",

    objective:
      "Allow students to practice measuring lengths and angles using digital versions of familiar classroom tools.",

    challenge:
      "Automatically displaying a measurement would remove much of the skill the student is supposed to practice.",

    decisions:
      "The digital protractor can be moved and rotated independently of the angle, allowing students to position it and read the scale themselves.",

    contribution:
      "I've developed interactive rulers and protractors that can be positioned and manipulated by students within mathematical activities.",

    impact:
      "These tools were developed as reusable components that could be adapted for different measurement questions.",

    examples:
      "Movable rulers and movable, rotatable protractors.",

    demos: [
      {
        type: "protractor",
        title: "Interactive Protractor",
        idea: "Measuring an angle involves placing the center, aligning a baseline, and choosing the scale that starts at zero on that ray.",
        options: {
          quadrilateral: true,
          tolerance: 2,
        },
      },
      {
        id: "interactive-ruler",
        type: "ruler",
        title: "Measure a Map",
        idea: "A map scale connects a measured diagram distance to a real distance. The same ruler can measure both sides of a rectangle; its perimeter includes each side twice.",
        options: {},
      },
    ],
  },

  {
    id: "modeling",

    title: "Graphs & Mathematical Visualization",

    intro:
      "A large part of my work involves graphs and finding ways to let students explore mathematical relationships directly.",

    objective:
      "Connect algebraic expressions and mathematical relationships with their graphical representations.",

    challenge:
      "Interactive graphs need to give students enough freedom to explore while still behaving in mathematically meaningful ways.",

    decisions:
      "Draggable points, constrained movement, and selectable regions allow students to interact directly with the mathematics being represented.",

    contribution:
      "I've worked on interactive parabolas, overlapping inequality regions, coordinate plotting tools, and a variety of dynamic mathematical graphs.",

    impact:
      "I've collaborated with curriculum specialists to improve graph-based questions and developed reusable interactions for different types of activities.",

    examples:
      "Parabolas, overlapping inequalities, coordinate plotting, and dynamic graphs.",

    demos: [{
      id: "quadratic-functions",
      type: "quadratic",
      title: "Shape a Parabolic Arch",
      idea: "The vertex form y = a(x − h)² + k separates translation from the opening. The sign of a determines whether the vertex is a maximum or minimum; its magnitude changes the vertical scale.",
      options: {},
    }, {
      id: "selectable-regions",
      type: "regions",
      title: "Select the Overlapping Regions",
      idea: "Each boundary divides the plane into points that satisfy a constraint and points that do not. Within one region, those three yes-or-no answers stay the same.",
      options: {},
    }],
  },
];

// Only lessons with published: true will appear on the website.
export const lessons = [];
