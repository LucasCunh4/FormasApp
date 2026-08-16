import * as THREE from "three";

import {
  OrbitControls
} from "three/addons/controls/OrbitControls.js";


/* =========================================================
   CONFIGURAÇÃO
========================================================= */

const COLORS = {

  mono:
    0x6c63ff,

  face:
    0x2fc8b8,

  edge:
    0xff5f7d,

  vertex:
    0xffc83d

};


const SOLIDS = [

  {
    id: "cube",
    name: "Cubo"
  },

  {
    id: "cuboid",
    name: "Paralelepípedo"
  },

  {
    id: "triPrism",
    name: "Prisma triangular"
  },

  {
    id: "pentPrism",
    name: "Prisma pentagonal"
  },

  {
    id: "hexPrism",
    name: "Prisma hexagonal"
  },

  {
    id: "tetrahedron",
    name: "Tetraedro"
  },

  {
    id: "squarePyramid",
    name: "Pirâmide quadrangular"
  },

  {
    id: "pentPyramid",
    name: "Pirâmide pentagonal"
  },

  {
    id: "hexPyramid",
    name: "Pirâmide hexagonal"
  },

  {
    id: "octahedron",
    name: "Octaedro"
  },

  {
    id: "dodecahedron",
    name: "Dodecaedro"
  },

  {
    id: "icosahedron",
    name: "Icosaedro"
  },

  {
    id: "cylinder",
    name: "Cilindro"
  },

  {
    id: "cone",
    name: "Cone"
  },

  {
    id: "sphere",
    name: "Esfera"
  }

];


const NET_CACHE =
  new Map();


/* =========================================================
   ELEMENTOS HTML
========================================================= */

const canvas =
  document.getElementById(
    "sceneCanvas"
  );


const solidList =
  document.getElementById(
    "solidList"
  );


const solidTitle =
  document.getElementById(
    "solidTitle"
  );


const monoBtn =
  document.getElementById(
    "monoBtn"
  );


const facesBtn =
  document.getElementById(
    "facesBtn"
  );


const edgesBtn =
  document.getElementById(
    "edgesBtn"
  );


const verticesBtn =
  document.getElementById(
    "verticesBtn"
  );


const unfoldBtn =
  document.getElementById(
    "unfoldBtn"
  );


const resetBtn =
  document.getElementById(
    "resetBtn"
  );


const fullscreenBtn =
  document.getElementById(
    "fullscreenBtn"
  );


const status =
  document.getElementById(
    "status"
  );


const mouseHint =
  document.getElementById(
    "mouseHint"
  );


/* =========================================================
   CENA
========================================================= */

const scene =
  new THREE.Scene();


const camera =
  new THREE.PerspectiveCamera(

    40,

    1,

    0.1,

    100

  );


const CAMERA_NORMAL =
  new THREE.Vector3(

    3.9,

    2.8,

    4.9

  );


const CAMERA_FLAT =
  new THREE.Vector3(

    0,

    0,

    7.4

  );


camera.position.copy(
  CAMERA_NORMAL
);


/* =========================================================
   RENDERER
========================================================= */

const renderer =
  new THREE.WebGLRenderer({

    canvas,

    antialias:
      true,

    alpha:
      true,

    powerPreference:
      "high-performance"

  });


renderer.setPixelRatio(

  Math.min(

    window.devicePixelRatio,

    2

  )

);


renderer.setClearColor(
  0xffffff,
  0
);


renderer.outputColorSpace =
  THREE.SRGBColorSpace;


renderer.toneMapping =
  THREE.ACESFilmicToneMapping;


renderer.toneMappingExposure =
  1.06;


/* =========================================================
   CONTROLES
========================================================= */

const controls =
  new OrbitControls(

    camera,

    canvas

  );


controls.enableDamping =
  true;


controls.dampingFactor =
  0.07;


controls.enablePan =
  false;


controls.minDistance =
  3;


controls.maxDistance =
  11;


controls.rotateSpeed =
  0.7;


controls.zoomSpeed =
  0.85;


controls.target.set(

  0,

  0,

  0

);


controls.update();


/* =========================================================
   ILUMINAÇÃO
========================================================= */

scene.add(

  new THREE.HemisphereLight(

    0xffffff,

    0xaab4db,

    2.4

  )

);


const keyLight =
  new THREE.DirectionalLight(

    0xffffff,

    3.7

  );


keyLight.position.set(

  4.5,

  6.5,

  5.5

);


scene.add(
  keyLight
);


const fillLight =
  new THREE.DirectionalLight(

    0xbac2ff,

    1.8

  );


fillLight.position.set(

  -4,

  2,

  -4

);


scene.add(
  fillLight
);


const rimLight =
  new THREE.DirectionalLight(

    0xc6fff3,

    1.3

  );


rimLight.position.set(

  2,

  -4,

  5

);


scene.add(
  rimLight
);


/* =========================================================
   MODELO BASE
========================================================= */

function createModel(

  capabilities = {

    faces:
      true,

    edges:
      true,

    vertices:
      true

  }

) {

  const root =
    new THREE.Group();


  const materials = {

    face:

      new THREE.MeshStandardMaterial({

        color:
          COLORS.mono,

        roughness:
          0.56,

        metalness:
          0,

        side:
          THREE.DoubleSide,

        polygonOffset:
          true,

        polygonOffsetFactor:
          1,

        polygonOffsetUnits:
          1

      }),


    edge:

      new THREE.MeshBasicMaterial({

        color:
          COLORS.mono

      }),


    vertex:

      new THREE.MeshStandardMaterial({

        color:
          COLORS.vertex,

        roughness:
          0.42

      })

  };


  return {

    root,

    materials,

    pieces:
      [],

    edgeMeshes:
      [],

    vertexMeshes:
      [],

    extraGeometries:
      [],

    capabilities,

    canUnfold:
      true,

    unfolded:
      false,

    flatScale:
      1,

    assembledScale:
      1,

    isPrism:
      false,

    kind:
      "polyhedron",


    updateAppearance(
      state
    ) {

      materials.face
        .color
        .setHex(

          state.faces

            ? COLORS.face

            : COLORS.mono

        );


      materials.edge
        .color
        .setHex(

          state.edges

            ? COLORS.edge

            : COLORS.mono

        );


      /*
        Os vértices só aparecem
        quando o botão é ativado.
      */

      this.vertexMeshes.forEach(

        vertex => {

          vertex.visible =
            state.vertices;


          vertex.scale.setScalar(

            state.vertices

              ? 1.14

              : 1

          );

        }

      );


      /*
        As arestas ficam realmente
        mais grossas quando ativadas.
      */

      this.edgeMeshes.forEach(

        edge => {

          if (

            edge.userData.kind ===
            "straight-edge"

          ) {

            const factor =

              state.edges

                ? 1.7

                : 1;


            edge.scale.set(

              factor,

              1,

              factor

            );

          }


          else if (

            edge.userData.kind ===
            "round-edge"

          ) {

            edge.scale.setScalar(

              state.edges

                ? 1.22

                : 1

            );

          }

        }

      );

    },


    dispose() {

      const geometries =
        new Set(
          this.extraGeometries
        );


      root.traverse(

        object => {

          if (
            object.geometry
          ) {

            geometries.add(
              object.geometry
            );

          }

        }

      );


      geometries.forEach(

        geometry =>
          geometry.dispose()

      );


      Object
        .values(
          materials
        )
        .forEach(

          material =>
            material.dispose()

        );

    }

  };

}


/* =========================================================
   GEOMETRIA DO POLÍGONO
========================================================= */

function polygonGeometry(
  points
) {

  const values =
    [];


  for (

    let i = 1;

    i <
    points.length - 1;

    i++

  ) {

    [

      points[0],

      points[i],

      points[i + 1]

    ].forEach(

      point => {

        values.push(

          point.x,

          point.y,

          point.z ?? 0

        );

      }

    );

  }


  const geometry =
    new THREE.BufferGeometry();


  geometry.setAttribute(

    "position",

    new THREE.Float32BufferAttribute(

      values,

      3

    )

  );


  geometry.computeVertexNormals();


  return geometry;

}


/* =========================================================
   ARESTA RETA
========================================================= */

function createStraightEdge(

  group,

  a,

  b,

  model,

  radius = 0.0125

) {

  const start =
    new THREE.Vector3(

      a.x,

      a.y,

      (a.z ?? 0)
      +
      0.016

    );


  const end =
    new THREE.Vector3(

      b.x,

      b.y,

      (b.z ?? 0)
      +
      0.016

    );


  const direction =
    end
      .clone()
      .sub(
        start
      );


  const length =
    direction.length();


  if (
    length <
    0.000001
  ) {

    return;

  }


  const geometry =
    new THREE.CylinderGeometry(

      radius,

      radius,

      length,

      10

    );


  const edge =
    new THREE.Mesh(

      geometry,

      model.materials.edge

    );


  edge.position
    .copy(
      start
    )
    .add(
      end
    )
    .multiplyScalar(
      0.5
    );


  edge.quaternion
    .setFromUnitVectors(

      new THREE.Vector3(

        0,

        1,

        0

      ),

      direction
        .clone()
        .normalize()

    );


  edge.userData.kind =
    "straight-edge";


  group.add(
    edge
  );


  model.edgeMeshes.push(
    edge
  );

}


/* =========================================================
   FACE
========================================================= */

function createFace(

  points,

  model,

  {

    edges = true,

    vertices = true

  } = {}

) {

  const group =
    new THREE.Group();


  const mesh =
    new THREE.Mesh(

      polygonGeometry(
        points
      ),

      model.materials.face

    );


  group.add(
    mesh
  );


  if (
    edges
  ) {

    for (

      let i = 0;

      i <
      points.length;

      i++

    ) {

      createStraightEdge(

        group,

        points[i],

        points[
          (i + 1)
          %
          points.length
        ],

        model

      );

    }

  }


  if (
    vertices
  ) {

    const vertexGeometry =
      new THREE.SphereGeometry(

        0.061,

        16,

        10

      );


    model.extraGeometries.push(
      vertexGeometry
    );


    points.forEach(

      point => {

        const vertex =
          new THREE.Mesh(

            vertexGeometry,

            model.materials.vertex

          );


        vertex.position.set(

          point.x,

          point.y,

          (point.z ?? 0)
          +
          0.027

        );


        vertex.visible =
          false;


        group.add(
          vertex
        );


        model.vertexMeshes.push(
          vertex
        );

      }

    );

  }


  return group;

}


/* =========================================================
   CLONAR TRANSFORMAÇÃO
========================================================= */

function cloneTransform(
  object
) {

  return {

    position:
      object.position.clone(),

    quaternion:
      object.quaternion.clone()

  };

}


/* =========================================================
   NORMALIZAR FACES
========================================================= */

function normalizeFaces(

  vertices,

  faces

) {

  const solidCenter =

    vertices
      .reduce(

        (
          sum,
          vertex
        ) =>

          sum.add(
            vertex
          ),

        new THREE.Vector3()

      )

      .multiplyScalar(

        1 /
        vertices.length

      );


  return faces.map(

    face => {

      const ordered =
        [...face];


      const a =
        vertices[
          ordered[0]
        ];


      const b =
        vertices[
          ordered[1]
        ];


      const c =
        vertices[
          ordered[2]
        ];


      const normal =

        b
          .clone()
          .sub(a)

          .cross(

            c
              .clone()
              .sub(a)

          )

          .normalize();


      const faceCenter =

        ordered
          .reduce(

            (
              sum,
              index
            ) =>

              sum.add(

                vertices[
                  index
                ]

              ),

            new THREE.Vector3()

          )

          .multiplyScalar(

            1 /
            ordered.length

          );


      if (

        normal.dot(

          faceCenter
            .clone()
            .sub(
              solidCenter
            )

        )

        <
        0

      ) {

        ordered.reverse();

      }


      return ordered;

    }

  );

}


/* =========================================================
   CUBO / PARALELEPÍPEDO
========================================================= */

function createBoxData(

  width,

  height,

  depth

) {

  const x =
    width / 2;


  const y =
    height / 2;


  const z =
    depth / 2;


  const vertices = [

    new THREE.Vector3(
      -x,
      -y,
      -z
    ),

    new THREE.Vector3(
      x,
      -y,
      -z
    ),

    new THREE.Vector3(
      x,
      y,
      -z
    ),

    new THREE.Vector3(
      -x,
      y,
      -z
    ),

    new THREE.Vector3(
      -x,
      -y,
      z
    ),

    new THREE.Vector3(
      x,
      -y,
      z
    ),

    new THREE.Vector3(
      x,
      y,
      z
    ),

    new THREE.Vector3(
      -x,
      y,
      z
    )

  ];


  const faces = [

    [4, 5, 6, 7],

    [1, 0, 3, 2],

    [5, 1, 2, 6],

    [0, 4, 7, 3],

    [7, 6, 2, 3],

    [0, 1, 5, 4]

  ];


  return {

    vertices,

    faces:
      normalizeFaces(

        vertices,

        faces

      )

  };

}


/* =========================================================
   PRISMAS REGULARES

   Eles já são criados horizontalmente.
========================================================= */

function createPrismData(

  sides,

  radius = 1.08,

  length = 2.2

) {

  const vertices =
    [];


  const half =
    length / 2;


  /*
    Base esquerda.
  */

  for (

    let i = 0;

    i < sides;

    i++

  ) {

    const angle =

      Math.PI / 2

      +

      (
        i *
        Math.PI *
        2
      )

      /

      sides;


    vertices.push(

      new THREE.Vector3(

        -half,

        radius *
        Math.cos(
          angle
        ),

        radius *
        Math.sin(
          angle
        )

      )

    );

  }


  /*
    Base direita.
  */

  for (

    let i = 0;

    i < sides;

    i++

  ) {

    const angle =

      Math.PI / 2

      +

      (
        i *
        Math.PI *
        2
      )

      /

      sides;


    vertices.push(

      new THREE.Vector3(

        half,

        radius *
        Math.cos(
          angle
        ),

        radius *
        Math.sin(
          angle
        )

      )

    );

  }


  const faces = [

    [...Array(sides).keys()]
      .reverse(),

    [...Array(sides).keys()]
      .map(
        i =>
          i +
          sides
      )

  ];


  for (

    let i = 0;

    i < sides;

    i++

  ) {

    const j =
      (
        i + 1
      )
      %
      sides;


    faces.push([

      i,

      j,

      sides + j,

      sides + i

    ]);

  }


  return {

    vertices,

    faces:
      normalizeFaces(

        vertices,

        faces

      )

  };

}


/* =========================================================
   PIRÂMIDES REGULARES
========================================================= */

function createPyramidData(

  sides,

  radius = 1.2,

  height = 2.35

) {

  const vertices =
    [];


  const half =
    height / 2;


  for (

    let i = 0;

    i < sides;

    i++

  ) {

    const angle =

      Math.PI / 2

      +

      (
        i *
        Math.PI *
        2
      )

      /

      sides;


    vertices.push(

      new THREE.Vector3(

        radius *
        Math.cos(
          angle
        ),

        -half,

        radius *
        Math.sin(
          angle
        )

      )

    );

  }


  const apex =
    vertices.length;


  vertices.push(

    new THREE.Vector3(

      0,

      half,

      0

    )

  );


  const faces = [

    [...Array(sides).keys()]
      .reverse()

  ];


  for (

    let i = 0;

    i < sides;

    i++

  ) {

    const j =
      (
        i + 1
      )
      %
      sides;


    faces.push([

      i,

      j,

      apex

    ]);

  }


  return {

    vertices,

    faces:
      normalizeFaces(

        vertices,

        faces

      )

  };

}


/* =========================================================
   GEOMETRIA THREE -> POLIEDRO

   Reconstrói as faces verdadeiras
   dos sólidos platônicos.
========================================================= */

function geometryToPolyhedron(
  sourceGeometry
) {

  const geometry =

    sourceGeometry.index

      ?

      sourceGeometry
        .toNonIndexed()

      :

      sourceGeometry
        .clone();


  const position =
    geometry.getAttribute(
      "position"
    );


  const vertices =
    [];


  const vertexMap =
    new Map();


  const triangles =
    [];


  function weld(
    vertex
  ) {

    const key =

      `${Math.round(vertex.x * 100000)},` +

      `${Math.round(vertex.y * 100000)},` +

      `${Math.round(vertex.z * 100000)}`;


    if (
      !vertexMap.has(
        key
      )
    ) {

      vertexMap.set(

        key,

        vertices.length

      );


      vertices.push(
        vertex.clone()
      );

    }


    return vertexMap.get(
      key
    );

  }


  for (

    let i = 0;

    i <
    position.count;

    i += 3

  ) {

    const a =
      new THREE.Vector3()
        .fromBufferAttribute(

          position,

          i

        );


    const b =
      new THREE.Vector3()
        .fromBufferAttribute(

          position,

          i + 1

        );


    const c =
      new THREE.Vector3()
        .fromBufferAttribute(

          position,

          i + 2

        );


    const normal =

      b
        .clone()
        .sub(a)

        .cross(

          c
            .clone()
            .sub(a)

        )

        .normalize();


    triangles.push({

      ids: [

        weld(a),

        weld(b),

        weld(c)

      ],

      normal,

      d:
        normal.dot(
          a
        )

    });

  }


  /*
    Junta triângulos coplanares.

    Isso transforma novamente,
    por exemplo, os triângulos que
    formam uma face pentagonal do
    dodecaedro em um pentágono.
  */

  const planeGroups =
    new Map();


  triangles.forEach(

    triangle => {

      const scale =
        10000;


      const key = [

        Math.round(
          triangle.normal.x *
          scale
        ),

        Math.round(
          triangle.normal.y *
          scale
        ),

        Math.round(
          triangle.normal.z *
          scale
        ),

        Math.round(
          triangle.d *
          scale
        )

      ].join(",");


      if (
        !planeGroups.has(
          key
        )
      ) {

        planeGroups.set(

          key,

          []

        );

      }


      planeGroups
        .get(key)
        .push(
          triangle.ids
        );

    }

  );


  const faces =
    [];


  planeGroups.forEach(

    groupTriangles => {

      const edgeCount =
        new Map();


      const edgeEnds =
        new Map();


      groupTriangles.forEach(

        triangle => {

          for (

            let i = 0;

            i < 3;

            i++

          ) {

            const a =
              triangle[i];


            const b =
              triangle[
                (i + 1)
                %
                3
              ];


            const key =

              a < b

                ?

                `${a}:${b}`

                :

                `${b}:${a}`;


            edgeCount.set(

              key,

              (
                edgeCount.get(
                  key
                )
                ||
                0
              )

              +

              1

            );


            edgeEnds.set(

              key,

              [
                a,
                b
              ]

            );

          }

        }

      );


      /*
        Mantém só a borda externa
        da face.
      */

      const boundary =

        [...edgeCount.entries()]

          .filter(

            (
              [
                ,
                count
              ]
            ) =>

              count ===
              1

          )

          .map(

            (
              [key]
            ) =>

              edgeEnds.get(
                key
              )

          );


      if (
        boundary.length < 3
      ) {

        return;

      }


      const adjacency =
        new Map();


      boundary.forEach(

        (
          [
            a,
            b
          ]
        ) => {

          if (
            !adjacency.has(
              a
            )
          ) {

            adjacency.set(

              a,

              []

            );

          }


          if (
            !adjacency.has(
              b
            )
          ) {

            adjacency.set(

              b,

              []

            );

          }


          adjacency
            .get(a)
            .push(b);


          adjacency
            .get(b)
            .push(a);

        }

      );


      const start =
        boundary[0][0];


      const ordered =
        [start];


      let previous =
        null;


      let current =
        start;


      for (

        let safety = 0;

        safety <
        boundary.length + 3;

        safety++

      ) {

        if (
          ordered.length ===
          boundary.length
        ) {

          break;

        }


        const neighbors =

          adjacency.get(
            current
          )

          ||

          [];


        const next =

          neighbors.find(

            vertex =>

              vertex !==
              previous

              &&

              !ordered.includes(
                vertex
              )

          );


        if (
          next ===
          undefined
        ) {

          break;

        }


        ordered.push(
          next
        );


        previous =
          current;


        current =
          next;

      }


      if (

        ordered.length ===
        boundary.length

      ) {

        faces.push(
          ordered
        );

      }

    }

  );


  geometry.dispose();


  sourceGeometry.dispose();


  return {

    vertices,

    faces:
      normalizeFaces(

        vertices,

        faces

      )

  };

}


/* =========================================================
   CRIAR FACE LOCAL A PARTIR DA FACE 3D
========================================================= */

function buildFaceRecord(

  vertices,

  face,

  model

) {

  const worldPoints =

    face.map(

      index =>
        vertices[
          index
        ]

    );


  const origin =
    worldPoints[0]
      .clone();


  const xAxis =

    worldPoints[1]
      .clone()
      .sub(
        origin
      )
      .normalize();


  const normal =

    worldPoints[1]
      .clone()
      .sub(
        origin
      )

      .cross(

        worldPoints[2]
          .clone()
          .sub(
            origin
          )

      )

      .normalize();


  const yAxis =

    normal
      .clone()
      .cross(
        xAxis
      )
      .normalize();


  const rawLocal =

    worldPoints.map(

      point => {

        const delta =
          point
            .clone()
            .sub(
              origin
            );


        return new THREE.Vector2(

          delta.dot(
            xAxis
          ),

          delta.dot(
            yAxis
          )

        );

      }

    );


  const center2 =

    rawLocal
      .reduce(

        (
          sum,
          point
        ) =>

          sum.add(
            point
          ),

        new THREE.Vector2()

      )

      .multiplyScalar(

        1 /
        rawLocal.length

      );


  const localPoints2 =

    rawLocal.map(

      point =>

        point
          .clone()
          .sub(
            center2
          )

    );


  const localPoints3 =

    localPoints2.map(

      point =>

        new THREE.Vector3(

          point.x,

          point.y,

          0

        )

    );


  const worldCenter =

    origin
      .clone()

      .add(

        xAxis
          .clone()
          .multiplyScalar(
            center2.x
          )

      )

      .add(

        yAxis
          .clone()
          .multiplyScalar(
            center2.y
          )

      );


  const piece =
    createFace(

      localPoints3,

      model

    );


  const basis =
    new THREE.Matrix4()
      .makeBasis(

        xAxis,

        yAxis,

        normal

      );


  piece.position.copy(
    worldCenter
  );


  piece.quaternion
    .setFromRotationMatrix(
      basis
    );


  const localByVertex =
    new Map();


  face.forEach(

    (
      vertexId,
      index
    ) => {

      localByVertex.set(

        vertexId,

        localPoints2[
          index
        ]
        .clone()

      );

    }

  );


  return {

    face,

    piece,

    localPoints2,

    localByVertex

  };

}


/* =========================================================
   ADJACÊNCIA ENTRE FACES
========================================================= */

function buildAdjacency(
  faces
) {

  const edgeMap =
    new Map();


  faces.forEach(

    (
      face,
      faceIndex
    ) => {

      for (

        let i = 0;

        i <
        face.length;

        i++

      ) {

        const a =
          face[i];


        const b =
          face[
            (i + 1)
            %
            face.length
          ];


        const min =
          Math.min(
            a,
            b
          );


        const max =
          Math.max(
            a,
            b
          );


        const key =
          `${min}:${max}`;


        if (
          !edgeMap.has(
            key
          )
        ) {

          edgeMap.set(

            key,

            []

          );

        }


        edgeMap
          .get(key)
          .push({

            faceIndex,

            edge:
              [
                min,
                max
              ]

          });

      }

    }

  );


  const adjacency =

    Array.from(

      {
        length:
          faces.length
      },

      () => []

    );


  edgeMap.forEach(

    entries => {

      if (
        entries.length !==
        2
      ) {

        return;

      }


      const [
        a,
        b
      ] =
        entries;


      adjacency[
        a.faceIndex
      ].push({

        faceIndex:
          b.faceIndex,

        edge:
          a.edge

      });


      adjacency[
        b.faceIndex
      ].push({

        faceIndex:
          a.faceIndex,

        edge:
          a.edge

      });

    }

  );


  return adjacency;

}


/* =========================================================
   TRANSFORMAÇÕES 2D
========================================================= */

function transformPoint2D(

  transform,

  point

) {

  const y =

    transform.flip

      ?

      -point.y

      :

      point.y;


  const c =
    Math.cos(
      transform.angle
    );


  const s =
    Math.sin(
      transform.angle
    );


  return new THREE.Vector2(

    c *
    point.x

    -

    s *
    y

    +

    transform.tx,


    s *
    point.x

    +

    c *
    y

    +

    transform.ty

  );

}


function createEdgeTransform(

  localU,

  localV,

  targetU,

  targetV,

  flip

) {

  const u =
    new THREE.Vector2(

      localU.x,

      flip

        ?
        -localU.y

        :
        localU.y

    );


  const v =
    new THREE.Vector2(

      localV.x,

      flip

        ?
        -localV.y

        :
        localV.y

    );


  const localAngle =

    Math.atan2(

      v.y -
      u.y,

      v.x -
      u.x

    );


  const targetAngle =

    Math.atan2(

      targetV.y -
      targetU.y,

      targetV.x -
      targetU.x

    );


  const angle =
    targetAngle -
    localAngle;


  const c =
    Math.cos(
      angle
    );


  const s =
    Math.sin(
      angle
    );


  const rotatedU =
    new THREE.Vector2(

      c *
      u.x

      -

      s *
      u.y,


      s *
      u.x

      +

      c *
      u.y

    );


  return {

    angle,

    tx:

      targetU.x -
      rotatedU.x,

    ty:

      targetU.y -
      rotatedU.y,

    flip

  };

}


/* =========================================================
   TRANSFORMAÇÃO 2D -> QUATERNION
========================================================= */

function transformToQuaternion(
  transform
) {

  const qz =

    new THREE.Quaternion()
      .setFromAxisAngle(

        new THREE.Vector3(

          0,

          0,

          1

        ),

        transform.angle

      );


  if (
    !transform.flip
  ) {

    return qz;

  }


  const qx =

    new THREE.Quaternion()
      .setFromAxisAngle(

        new THREE.Vector3(

          1,

          0,

          0

        ),

        Math.PI

      );


  return qz.multiply(
    qx
  );

}


/* =========================================================
   POLÍGONO TRANSFORMADO
========================================================= */

function transformedPolygon(

  record,

  transform

) {

  return record
    .localPoints2
    .map(

      point =>
        transformPoint2D(

          transform,

          point

        )

    );

}


function polygonCentroid(
  polygon
) {

  return polygon
    .reduce(

      (
        sum,
        point
      ) =>

        sum.add(
          point
        ),

      new THREE.Vector2()

    )

    .multiplyScalar(

      1 /
      polygon.length

    );

}


/* =========================================================
   TESTE DE SOBREPOSIÇÃO
========================================================= */

function projectPolygon(

  polygon,

  axis

) {

  let min =
    Infinity;


  let max =
    -Infinity;


  polygon.forEach(

    point => {

      const value =
        point.dot(
          axis
        );


      min =
        Math.min(
          min,
          value
        );


      max =
        Math.max(
          max,
          value
        );

    }

  );


  return [

    min,

    max

  ];

}


function polygonsOverlap(

  a,

  b,

  epsilon = 0.00005

) {

  for (
    const polygon
    of
    [a, b]
  ) {

    for (

      let i = 0;

      i <
      polygon.length;

      i++

    ) {

      const p1 =
        polygon[i];


      const p2 =
        polygon[
          (i + 1)
          %
          polygon.length
        ];


      const edge =
        p2
          .clone()
          .sub(
            p1
          );


      if (
        edge.lengthSq() <
        1e-12
      ) {

        continue;

      }


      const axis =
        new THREE.Vector2(

          -edge.y,

          edge.x

        )
        .normalize();


      const [
        minA,
        maxA
      ] =

        projectPolygon(

          a,

          axis

        );


      const [
        minB,
        maxB
      ] =

        projectPolygon(

          b,

          axis

        );


      /*
        Se só encostar pelas arestas,
        não conta como sobreposição.
      */

      if (

        maxA <=
        minB +
        epsilon

        ||

        maxB <=
        minA +
        epsilon

      ) {

        return false;

      }

    }

  }


  return true;

}


/* =========================================================
   POSIÇÕES POSSÍVEIS PARA A FACE VIZINHA
========================================================= */

function childPlacementOptions(

  records,

  parentIndex,

  childIndex,

  edge,

  parentTransform

) {

  const parent =
    records[
      parentIndex
    ];


  const child =
    records[
      childIndex
    ];


  const [
    u,
    v
  ] =
    edge;


  const targetU =

    transformPoint2D(

      parentTransform,

      parent
        .localByVertex
        .get(u)

    );


  const targetV =

    transformPoint2D(

      parentTransform,

      parent
        .localByVertex
        .get(v)

    );


  const childU =

    child
      .localByVertex
      .get(u);


  const childV =

    child
      .localByVertex
      .get(v);


  const parentPolygon =

    transformedPolygon(

      parent,

      parentTransform

    );


  const parentCenter =
    polygonCentroid(
      parentPolygon
    );


  const edgeMiddle =

    targetU
      .clone()
      .add(
        targetV
      )
      .multiplyScalar(
        0.5
      );


  const edgeDirection =

    targetV
      .clone()
      .sub(
        targetU
      )
      .normalize();


  const sideNormal =
    new THREE.Vector2(

      -edgeDirection.y,

      edgeDirection.x

    );


  const parentSide =

    Math.sign(

      parentCenter
        .clone()
        .sub(
          edgeMiddle
        )
        .dot(
          sideNormal
        )

    )

    ||

    1;


  const options =

    [
      false,
      true
    ]

    .map(

      flip => {

        const transform =

          createEdgeTransform(

            childU,

            childV,

            targetU,

            targetV,

            flip

          );


        const polygon =

          transformedPolygon(

            child,

            transform

          );


        const center =
          polygonCentroid(
            polygon
          );


        const childSide =

          Math.sign(

            center
              .clone()
              .sub(
                edgeMiddle
              )
              .dot(
                sideNormal
              )

          )

          ||

          1;


        return {

          transform,

          polygon,

          preferred:

            childSide ===
            -parentSide

        };

      }

    );


  options.sort(

    (
      a,
      b
    ) =>

      Number(
        b.preferred
      )

      -

      Number(
        a.preferred
      )

  );


  return options;

}


/* =========================================================
   RANDOM DETERMINÍSTICO
========================================================= */

function seededRandom(
  seed
) {

  let value =
    seed >>> 0;


  return () => {

    value =

      (
        1664525 *
        value

        +

        1013904223
      )

      >>>
      0;


    return value /
      4294967296;

  };

}


function shuffle(

  array,

  random

) {

  const copy =
    [...array];


  for (

    let i =
      copy.length - 1;

    i > 0;

    i--

  ) {

    const j =

      Math.floor(

        random()

        *

        (
          i + 1
        )

      );


    [
      copy[i],
      copy[j]
    ]

    =

    [
      copy[j],
      copy[i]
    ];

  }


  return copy;

}


/* =========================================================
   PONTUAÇÃO DA REDE
========================================================= */

function layoutScore(
  polygons
) {

  const box =
    new THREE.Box2();


  polygons.forEach(

    polygon => {

      polygon.forEach(

        point =>
          box.expandByPoint(
            point
          )

      );

    }

  );


  const size =
    new THREE.Vector2();


  box.getSize(
    size
  );


  const area =
    size.x *
    size.y;


  const aspect =

    Math.max(

      size.x,

      size.y

    )

    /

    Math.max(

      0.001,

      Math.min(

        size.x,

        size.y

      )

    );


  return (

    area

    +

    Math.max(

      size.x,

      size.y

    )

    *
    0.2

    +

    Math.max(

      0,

      aspect - 3

    )

    *
    2

  );

}


/* =========================================================
   ENCONTRAR UMA REDE PLANA VÁLIDA
========================================================= */

function findValidNet(

  records,

  faces,

  cacheKey = ""

) {

  const cached =
    NET_CACHE.get(
      cacheKey
    );


  if (

    cached

    &&

    cached.length ===
    faces.length

  ) {

    const transforms =

      cached.map(

        item => ({

          ...item.transform

        })

      );


    const depth =

      cached.map(

        item =>
          item.depth

      );


    const polygons =

      transforms.map(

        (
          transform,
          index
        ) =>

          transformedPolygon(

            records[index],

            transform

          )

      );


    return {

      transforms,

      polygons,

      depth,

      score:
        layoutScore(
          polygons
        )

    };

  }


  const adjacency =
    buildAdjacency(
      faces
    );


  const count =
    faces.length;


  let best =
    null;


  let successes =
    0;


  /*
    Sólidos com muitas faces
    recebem mais tentativas.
  */

  const attempts =

    count >= 18

      ?

      260

      :

      count >= 10

        ?

        180

        :

        110;


  for (

    let attempt = 0;

    attempt < attempts;

    attempt++

  ) {

    const random =

      seededRandom(

        12345

        +

        attempt *
        7919

        +

        count *
        97

        +

        cacheKey.length *
        131

      );


    const root =
      attempt %
      count;


    const transforms =

      Array(
        count
      )
      .fill(
        null
      );


    const polygons =

      Array(
        count
      )
      .fill(
        null
      );


    const depth =

      Array(
        count
      )
      .fill(
        0
      );


    transforms[root] = {

      angle:
        0,

      tx:
        0,

      ty:
        0,

      flip:
        false

    };


    polygons[root] =

      transformedPolygon(

        records[root],

        transforms[root]

      );


    let placed =
      1;


    let failed =
      false;


    while (
      placed <
      count
    ) {

      const candidates =
        [];


      for (

        let parentIndex = 0;

        parentIndex <
        count;

        parentIndex++

      ) {

        if (
          !transforms[
            parentIndex
          ]
        ) {

          continue;

        }


        adjacency[
          parentIndex
        ].forEach(

          neighbor => {

            if (
              !transforms[
                neighbor.faceIndex
              ]
            ) {

              candidates.push({

                parentIndex,

                childIndex:
                  neighbor.faceIndex,

                edge:
                  neighbor.edge

              });

            }

          }

        );

      }


      if (
        !candidates.length
      ) {

        failed =
          true;

        break;

      }


      let placedOne =
        false;


      for (

        const candidate
        of
        shuffle(

          candidates,

          random

        )

      ) {

        const options =

          childPlacementOptions(

            records,

            candidate.parentIndex,

            candidate.childIndex,

            candidate.edge,

            transforms[
              candidate.parentIndex
            ]

          );


        for (
          const option
          of options
        ) {

          let collision =
            false;


          for (

            let i = 0;

            i < count;

            i++

          ) {

            if (
              !polygons[i]
            ) {

              continue;

            }


            if (

              polygonsOverlap(

                option.polygon,

                polygons[i]

              )

            ) {

              collision =
                true;

              break;

            }

          }


          if (
            collision
          ) {

            continue;

          }


          transforms[
            candidate.childIndex
          ] =
            option.transform;


          polygons[
            candidate.childIndex
          ] =
            option.polygon;


          depth[
            candidate.childIndex
          ] =

            depth[
              candidate.parentIndex
            ]

            +

            1;


          placed++;


          placedOne =
            true;


          break;

        }


        if (
          placedOne
        ) {

          break;

        }

      }


      if (
        !placedOne
      ) {

        failed =
          true;

        break;

      }

    }


    if (

      !failed

      &&

      placed ===
      count

    ) {

      successes++;


      const score =
        layoutScore(
          polygons
        );


      if (

        !best

        ||

        score <
        best.score

      ) {

        best = {

          transforms,

          polygons,

          depth,

          score

        };

      }


      if (
        successes >=
        12
      ) {

        break;

      }

    }

  }


  if (

    best

    &&

    cacheKey

  ) {

    NET_CACHE.set(

      cacheKey,

      best.transforms.map(

        (
          transform,
          index
        ) => ({

          transform: {

            ...transform

          },

          depth:
            best.depth[
              index
            ]

        })

      )

    );

  }


  return best;

}


/* =========================================================
   CENTRALIZAÇÃO DA PLANIFICAÇÃO

   Essa função mede a rede inteira,
   encontra seu centro real e reduz
   o tamanho para sempre caber.
========================================================= */

function centerFlatLayout(

  model,

  targetSize = 3.0

) {

  if (
    !model.pieces.length
  ) {

    return;

  }


  const saved =

    model.pieces.map(

      piece => ({

        position:
          piece.object
            .position
            .clone(),

        quaternion:
          piece.object
            .quaternion
            .clone()

      })

    );


  const rootPosition =
    model.root
      .position
      .clone();


  const rootQuaternion =
    model.root
      .quaternion
      .clone();


  const rootScale =
    model.root
      .scale
      .clone();


  model.root.position.set(
    0,
    0,
    0
  );


  model.root.quaternion
    .identity();


  model.root.scale.set(
    1,
    1,
    1
  );


  /*
    Coloca temporariamente
    todas as peças na rede.
  */

  model.pieces.forEach(

    piece => {

      piece.object
        .position
        .copy(
          piece.flat.position
        );


      piece.object
        .quaternion
        .copy(
          piece.flat.quaternion
        );

    }

  );


  model.root
    .updateMatrixWorld(
      true
    );


  /*
    Mede a rede inteira.
  */

  const box =
    new THREE.Box3()
      .setFromObject(
        model.root
      );


  const center =
    box.getCenter(

      new THREE.Vector3()

    );


  const size =
    box.getSize(

      new THREE.Vector3()

    );


  /*
    Reposiciona todos os destinos
    para que o centro fique em 0,0.
  */

  model.pieces.forEach(

    piece => {

      piece.flat.position.x -=
        center.x;


      piece.flat.position.y -=
        center.y;


      piece.flat.position.z -=
        center.z;

    }

  );


  /*
    Deixa a planificação menor
    e com margem ao redor.
  */

  model.flatScale =

    Math.min(

      1,

      targetSize

      /

      Math.max(

        size.x,

        size.y,

        0.001

      )

    );


  /*
    Volta para a forma montada.
  */

  model.pieces.forEach(

    (
      piece,
      index
    ) => {

      piece.object
        .position
        .copy(
          saved[
            index
          ].position
        );


      piece.object
        .quaternion
        .copy(
          saved[
            index
          ].quaternion
        );

    }

  );


  model.root.position.copy(
    rootPosition
  );


  model.root.quaternion.copy(
    rootQuaternion
  );


  model.root.scale.copy(
    rootScale
  );


  model.root
    .updateMatrixWorld(
      true
    );

}


/* =========================================================
   POLIEDRO GENÉRICO
========================================================= */

function createPolyhedronModel(

  data,

  {

    id = "",

    isPrism = false

  } = {}

) {

  const model =
    createModel();


  model.isPrism =
    isPrism;


  const faces =

    normalizeFaces(

      data.vertices,

      data.faces

    );


  const records =
    [];


  faces.forEach(

    face => {

      const record =

        buildFaceRecord(

          data.vertices,

          face,

          model

        );


      model.root.add(
        record.piece
      );


      records.push(
        record
      );

    }

  );


  /*
    Busca uma rede plana real,
    respeitando as arestas
    compartilhadas.
  */

  const layout =

    findValidNet(

      records,

      faces,

      id

    );


  if (
    !layout
  ) {

    model.canUnfold =
      false;


    records.forEach(

      record => {

        model.pieces.push({

          object:
            record.piece,

          assembled:
            cloneTransform(
              record.piece
            ),

          flat:
            cloneTransform(
              record.piece
            ),

          delay:
            0

        });

      }

    );


    return model;

  }


  const maxDepth =

    Math.max(

      ...layout.depth,

      1

    );


  records.forEach(

    (
      record,
      index
    ) => {

      const transform =

        layout.transforms[
          index
        ];


      model.pieces.push({

        object:
          record.piece,


        assembled:
          cloneTransform(
            record.piece
          ),


        flat: {

          position:

            new THREE.Vector3(

              transform.tx,

              transform.ty,

              0

            ),


          quaternion:

            transformToQuaternion(
              transform
            )

        },


        delay:

          0.2

          *

          (
            layout.depth[
              index
            ]

            /

            maxDepth
          )

      });

    }

  );


  /*
    Todas as planificações
    poligonais ficam menores
    e centralizadas.
  */

  centerFlatLayout(

    model,

    3.0

  );


  return model;

}


/* =========================================================
   CILINDRO

   256 segmentos para a superfície
   ficar praticamente contínua.
========================================================= */

function createCylinder() {

  const model =

    createModel({

      faces:
        true,

      edges:
        true,

      vertices:
        false

    });


  model.kind =
    "cylinder";


  const radius =
    1.05;


  const height =
    2.1;


  const segments =
    256;


  const arcWidth =

    (
      2 *
      Math.PI *
      radius
    )

    /

    segments;


  const apothem =

    radius

    *

    Math.cos(

      Math.PI /
      segments

    );


  /*
    Leve sobreposição entre
    os painéis elimina frestas.
  */

  const panelWidth =

    arcWidth *
    1.002;


  for (

    let i = 0;

    i < segments;

    i++

  ) {

    const theta =

      (
        (
          i +
          0.5
        )

        *
        Math.PI *
        2
      )

      /

      segments;


    const points = [

      new THREE.Vector3(

        -panelWidth / 2,

        -height / 2,

        0

      ),

      new THREE.Vector3(

        panelWidth / 2,

        -height / 2,

        0

      ),

      new THREE.Vector3(

        panelWidth / 2,

        height / 2,

        0

      ),

      new THREE.Vector3(

        -panelWidth / 2,

        height / 2,

        0

      )

    ];


    /*
      Sem arestas internas.
    */

    const piece =

      createFace(

        points,

        model,

        {

          edges:
            false,

          vertices:
            false

        }

      );


    const horizontal =
      new THREE.Vector3(

        Math.sin(
          theta
        ),

        0,

        -Math.cos(
          theta
        )

      );


    const vertical =
      new THREE.Vector3(

        0,

        1,

        0

      );


    const outward =
      new THREE.Vector3(

        Math.cos(
          theta
        ),

        0,

        Math.sin(
          theta
        )

      );


    const basis =

      new THREE.Matrix4()
        .makeBasis(

          horizontal,

          vertical,

          outward

        );


    piece.position.copy(

      outward
        .clone()
        .multiplyScalar(
          apothem
        )

    );


    piece.quaternion
      .setFromRotationMatrix(
        basis
      );


    model.root.add(
      piece
    );


    model.pieces.push({

      object:
        piece,


      assembled:
        cloneTransform(
          piece
        ),


      flat: {

        position:

          new THREE.Vector3(

            (
              i

              -

              (
                segments -
                1
              )

              /
              2
            )

            *

            arcWidth,

            0,

            0

          ),


        quaternion:
          new THREE.Quaternion()

      },


      delay:

        0.2

        *

        (
          i

          /

          (
            segments -
            1
          )
        )

    });

  }


  /*
    BASES CIRCULARES
  */

  function addCap(
    top
  ) {

    const group =
      new THREE.Group();


    const circle =
      new THREE.Mesh(

        new THREE.CircleGeometry(

          radius,

          256

        ),

        model.materials.face

      );


    group.add(
      circle
    );


    const ring =
      new THREE.Mesh(

        new THREE.TorusGeometry(

          radius,

          0.016,

          12,

          256

        ),

        model.materials.edge

      );


    ring.userData.kind =
      "round-edge";


    group.add(
      ring
    );


    model.edgeMeshes.push(
      ring
    );


    group.position.set(

      0,

      top

        ?
        height / 2

        :
        -height / 2,

      0

    );


    group.rotation.x =

      top

        ?
        -Math.PI / 2

        :
        Math.PI / 2;


    model.root.add(
      group
    );


    model.pieces.push({

      object:
        group,


      assembled:
        cloneTransform(
          group
        ),


      flat: {

        position:

          new THREE.Vector3(

            0,

            top

              ?
              height / 2
              +
              radius

              :
              -height / 2
              -
              radius,

            0

          ),


        quaternion:
          new THREE.Quaternion()

      },


      delay:
        0.14

    });

  }


  addCap(
    true
  );


  addCap(
    false
  );


  /*
    Um pouco menor do que
    as redes dos poliedros.
  */

  centerFlatLayout(

    model,

    2.85

  );


  return model;

}


/* =========================================================
   TRANSFORMAÇÃO DO CONE
========================================================= */

function triangleTransform(

  localA,

  localB,

  localC,

  worldA,

  worldB,

  worldC

) {

  const localX =

    localB
      .clone()
      .sub(
        localA
      )
      .normalize();


  const localZ =

    localB
      .clone()
      .sub(
        localA
      )

      .cross(

        localC
          .clone()
          .sub(
            localA
          )

      )

      .normalize();


  const localY =

    localZ
      .clone()
      .cross(
        localX
      )
      .normalize();


  const worldX =

    worldB
      .clone()
      .sub(
        worldA
      )
      .normalize();


  const worldZ =

    worldB
      .clone()
      .sub(
        worldA
      )

      .cross(

        worldC
          .clone()
          .sub(
            worldA
          )

      )

      .normalize();


  const worldY =

    worldZ
      .clone()
      .cross(
        worldX
      )
      .normalize();


  const localBasis =

    new THREE.Matrix4()
      .makeBasis(

        localX,

        localY,

        localZ

      );


  const worldBasis =

    new THREE.Matrix4()
      .makeBasis(

        worldX,

        worldY,

        worldZ

      );


  const rotation =

    worldBasis
      .clone()

      .multiply(

        localBasis
          .clone()
          .transpose()

      );


  const quaternion =

    new THREE.Quaternion()
      .setFromRotationMatrix(
        rotation
      );


  const position =

    worldA
      .clone()

      .sub(

        localA
          .clone()
          .applyQuaternion(
            quaternion
          )

      );


  return {

    position,

    quaternion

  };

}


/* =========================================================
   CONE

   256 segmentos.
========================================================= */

function createCone() {

  const model =

    createModel({

      faces:
        true,

      edges:
        true,

      vertices:
        true

    });


  model.kind =
    "cone";


  const radius =
    1.08;


  const height =
    2.3;


  const segments =
    256;


  const slant =

    Math.hypot(

      radius,

      height

    );


  const baseChord =

    2

    *

    radius

    *

    Math.sin(

      Math.PI /
      segments

    );


  const panelAngle =

    2

    *

    Math.asin(

      baseChord

      /

      (
        2 *
        slant
      )

    );


  const totalSectorAngle =

    panelAngle *
    segments;


  const apexWorld =
    new THREE.Vector3(

      0,

      height / 2,

      0

    );


  const baseY =
    -height / 2;


  const localA =
    new THREE.Vector3(

      0,

      0,

      0

    );


  const localB =
    new THREE.Vector3(

      slant,

      0,

      0

    );


  const localC =
    new THREE.Vector3(

      slant *
      Math.cos(
        panelAngle
      ),

      slant *
      Math.sin(
        panelAngle
      ),

      0

    );


  /*
    Setor circular centralizado
    para cima.
  */

  const sectorStart =

    Math.PI / 2

    -

    totalSectorAngle / 2;


  for (

    let i = 0;

    i < segments;

    i++

  ) {

    const a0 =

      (
        i *
        Math.PI *
        2
      )

      /

      segments;


    const a1 =

      (
        (
          i + 1
        )

        *
        Math.PI *
        2
      )

      /

      segments;


    const worldB =
      new THREE.Vector3(

        radius *
        Math.cos(
          a0
        ),

        baseY,

        radius *
        Math.sin(
          a0
        )

      );


    const worldC =
      new THREE.Vector3(

        radius *
        Math.cos(
          a1
        ),

        baseY,

        radius *
        Math.sin(
          a1
        )

      );


    /*
      Sem linhas internas entre
      os 256 triângulos.
    */

    const piece =

      createFace(

        [

          localA,

          localB,

          localC

        ],

        model,

        {

          edges:
            false,

          vertices:
            false

        }

      );


    const assembled =

      triangleTransform(

        localA,

        localB,

        localC,

        apexWorld,

        worldB,

        worldC

      );


    piece.position.copy(
      assembled.position
    );


    piece.quaternion.copy(
      assembled.quaternion
    );


    model.root.add(
      piece
    );


    model.pieces.push({

      object:
        piece,


      assembled,


      flat: {

        position:

          new THREE.Vector3(

            0,

            0,

            0

          ),


        quaternion:

          new THREE.Quaternion()
            .setFromAxisAngle(

              new THREE.Vector3(

                0,

                0,

                1

              ),

              sectorStart

              +

              i *
              panelAngle

            )

      },


      delay:

        0.18

        *

        (
          i

          /

          (
            segments -
            1
          )
        )

    });

  }


  /*
    CÍRCULO DA BASE
  */

  const baseGroup =
    new THREE.Group();


  baseGroup.add(

    new THREE.Mesh(

      new THREE.CircleGeometry(

        radius,

        256

      ),

      model.materials.face

    )

  );


  const baseRing =
    new THREE.Mesh(

      new THREE.TorusGeometry(

        radius,

        0.016,

        12,

        256

      ),

      model.materials.edge

    );


  baseRing.userData.kind =
    "round-edge";


  baseGroup.add(
    baseRing
  );


  model.edgeMeshes.push(
    baseRing
  );


  baseGroup.position.set(

    0,

    baseY,

    0

  );


  baseGroup.rotation.x =
    Math.PI / 2;


  model.root.add(
    baseGroup
  );


  /*
    O círculo fica junto ao setor.

    Depois, centerFlatLayout()
    mede os DOIS juntos e centraliza
    o conjunto inteiro.
  */

  model.pieces.push({

    object:
      baseGroup,


    assembled:
      cloneTransform(
        baseGroup
      ),


    flat: {

      position:

        new THREE.Vector3(

          0,

          slant

          +

          radius

          +

          0.03,

          0

        ),


      quaternion:
        new THREE.Quaternion()

    },


    delay:
      0.14

  });


  /*
    VÉRTICE
  */

  const vertexGeometry =
    new THREE.SphereGeometry(

      0.069,

      16,

      10

    );


  model.extraGeometries.push(
    vertexGeometry
  );


  const vertex =
    new THREE.Mesh(

      vertexGeometry,

      model.materials.vertex

    );


  vertex.visible =
    false;


  const vertexGroup =
    new THREE.Group();


  vertexGroup.add(
    vertex
  );


  vertexGroup.position.copy(
    apexWorld
  );


  model.root.add(
    vertexGroup
  );


  model.vertexMeshes.push(
    vertex
  );


  model.pieces.push({

    object:
      vertexGroup,


    assembled:
      cloneTransform(
        vertexGroup
      ),


    flat: {

      position:

        new THREE.Vector3(

          0,

          0,

          0.03

        ),


      quaternion:
        new THREE.Quaternion()

    },


    delay:
      0

  });


  /*
    O cone ganha ainda mais margem
    porque a planificação é alta.

    Isso evita que o círculo
    fique para fora da tela.
  */

  centerFlatLayout(

    model,

    2.45

  );


  return model;

}


/* =========================================================
   ESFERA
========================================================= */

function createSphere() {

  const model =

    createModel({

      faces:
        true,

      edges:
        false,

      vertices:
        false

    });


  model.canUnfold =
    false;


  model.kind =
    "sphere";


  const sphere =
    new THREE.Mesh(

      new THREE.SphereGeometry(

        1.32,

        128,

        64

      ),

      model.materials.face

    );


  model.root.add(
    sphere
  );


  return model;

}


/* =========================================================
   CONSTRUTOR DE FORMAS
========================================================= */

function buildSolid(
  id
) {

  switch (
    id
  ) {

    case "cube":

      return createPolyhedronModel(

        createBoxData(

          2.1,

          2.1,

          2.1

        ),

        {
          id
        }

      );


    case "cuboid":

      return createPolyhedronModel(

        createBoxData(

          2.55,

          1.75,

          1.95

        ),

        {
          id
        }

      );


    /*
      Os prismas são horizontais
      diretamente pela geometria.
    */

    case "triPrism":

      return createPolyhedronModel(

        createPrismData(

          3,

          1.18,

          2.35

        ),

        {

          id,

          isPrism:
            true

        }

      );


    case "pentPrism":

      return createPolyhedronModel(

        createPrismData(

          5,

          1.1,

          2.35

        ),

        {

          id,

          isPrism:
            true

        }

      );


    case "hexPrism":

      return createPolyhedronModel(

        createPrismData(

          6,

          1.06,

          2.35

        ),

        {

          id,

          isPrism:
            true

        }

      );


    case "tetrahedron":

      return createPolyhedronModel(

        geometryToPolyhedron(

          new THREE.TetrahedronGeometry(

            1.55,

            0

          )

        ),

        {
          id
        }

      );


    case "squarePyramid":

      return createPolyhedronModel(

        createPyramidData(

          4,

          1.27,

          2.35

        ),

        {
          id
        }

      );


    case "pentPyramid":

      return createPolyhedronModel(

        createPyramidData(

          5,

          1.21,

          2.35

        ),

        {
          id
        }

      );


    case "hexPyramid":

      return createPolyhedronModel(

        createPyramidData(

          6,

          1.16,

          2.35

        ),

        {
          id
        }

      );


    case "octahedron":

      return createPolyhedronModel(

        geometryToPolyhedron(

          new THREE.OctahedronGeometry(

            1.52,

            0

          )

        ),

        {
          id
        }

      );


    case "dodecahedron":

      return createPolyhedronModel(

        geometryToPolyhedron(

          new THREE.DodecahedronGeometry(

            1.4,

            0

          )

        ),

        {
          id
        }

      );


    case "icosahedron":

      return createPolyhedronModel(

        geometryToPolyhedron(

          new THREE.IcosahedronGeometry(

            1.46,

            0

          )

        ),

        {
          id
        }

      );


    case "cylinder":

      return createCylinder();


    case "cone":

      return createCone();


    case "sphere":

      return createSphere();


    default:

      return createPolyhedronModel(

        createBoxData(

          2.1,

          2.1,

          2.1

        ),

        {
          id:
            "cube"
        }

      );

  }

}


/* =========================================================
   ESTADO
========================================================= */

let currentSolid =
  SOLIDS[0];


let model =
  null;


let animating =
  false;


const highlight = {

  faces:
    false,

  edges:
    false,

  vertices:
    false

};


/* =========================================================
   MENU
========================================================= */

SOLIDS.forEach(

  solid => {

    const button =
      document.createElement(
        "button"
      );


    button.className =
      "solid-button";


    button.dataset.id =
      solid.id;


    button.innerHTML =

      `<span>${solid.name}</span>`;


    button.addEventListener(

      "click",

      () =>
        switchSolid(
          solid
        )

    );


    solidList.appendChild(
      button
    );

  }

);


/* =========================================================
   MENU ATIVO
========================================================= */

function updateMenu() {

  document
    .querySelectorAll(
      ".solid-button"
    )

    .forEach(

      button => {

        button.classList.toggle(

          "active",

          button.dataset.id ===
          currentSolid.id

        );

      }

    );

}


/* =========================================================
   BOTÕES
========================================================= */

function updateButtons() {

  if (
    !model
  ) {

    return;

  }


  if (
    !model.capabilities.faces
  ) {

    highlight.faces =
      false;

  }


  if (
    !model.capabilities.edges
  ) {

    highlight.edges =
      false;

  }


  if (
    !model.capabilities.vertices
  ) {

    highlight.vertices =
      false;

  }


  model.updateAppearance(
    highlight
  );


  facesBtn.classList.toggle(

    "selected",

    highlight.faces

  );


  edgesBtn.classList.toggle(

    "selected",

    highlight.edges

  );


  verticesBtn.classList.toggle(

    "selected",

    highlight.vertices

  );


  monoBtn.classList.toggle(

    "selected",

    !highlight.faces

    &&

    !highlight.edges

    &&

    !highlight.vertices

  );


  monoBtn.disabled =
    animating;


  facesBtn.disabled =

    animating

    ||

    !model.capabilities.faces;


  edgesBtn.disabled =

    animating

    ||

    !model.capabilities.edges;


  verticesBtn.disabled =

    animating

    ||

    !model.capabilities.vertices;


  unfoldBtn.disabled =

    animating

    ||

    !model.canUnfold;


  resetBtn.disabled =
    animating;

}


/* =========================================================
   TROCAR FORMA
========================================================= */

async function switchSolid(
  solid
) {

  if (
    animating
  ) {

    return;

  }


  currentSolid =
    solid;


  solidTitle.textContent =
    solid.name;


  if (
    model
  ) {

    scene.remove(
      model.root
    );


    model.dispose();

  }


  model =
    buildSolid(
      solid.id
    );


  scene.add(
    model.root
  );


  model.root.position.set(

    0,

    0,

    0

  );


  model.root.quaternion
    .identity();


  model.root.scale
    .setScalar(
      model.assembledScale
    );


  model.updateAppearance(
    highlight
  );


  updateMenu();


  updateButtons();


  unfoldBtn.textContent =
    "↔ Planificar";


  if (
    solid.id ===
    "sphere"
  ) {

    status.textContent =
      "A esfera não possui planificação exata";

  }


  else if (
    !model.canUnfold
  ) {

    status.textContent =
      "Não foi possível calcular esta planificação";

  }


  else {

    status.textContent =
      "Forma montada";

  }


  controls.enableRotate =
    true;


  await animateCamera(

    CAMERA_NORMAL,

    430

  );

}


/* =========================================================
   BOTÕES DE COR
========================================================= */

monoBtn.addEventListener(

  "click",

  () => {

    highlight.faces =
      false;


    highlight.edges =
      false;


    highlight.vertices =
      false;


    updateButtons();

  }

);


facesBtn.addEventListener(

  "click",

  () => {

    if (
      facesBtn.disabled
    ) {

      return;

    }


    highlight.faces =
      !highlight.faces;


    updateButtons();

  }

);


edgesBtn.addEventListener(

  "click",

  () => {

    if (
      edgesBtn.disabled
    ) {

      return;

    }


    highlight.edges =
      !highlight.edges;


    updateButtons();

  }

);


verticesBtn.addEventListener(

  "click",

  () => {

    if (
      verticesBtn.disabled
    ) {

      return;

    }


    highlight.vertices =
      !highlight.vertices;


    updateButtons();

  }

);


/* =========================================================
   EASING
========================================================= */

function ease(
  t
) {

  return (

    t < 0.5

      ?

      4 *
      t *
      t *
      t

      :

      1

      -

      Math.pow(

        -2 *
        t +
        2,

        3

      )

      /

      2

  );

}


function clamp01(
  value
) {

  return Math.max(

    0,

    Math.min(

      1,

      value

    )

  );

}


/* =========================================================
   CÂMERA
========================================================= */

function animateCamera(

  destination,

  duration = 700

) {

  const start =
    camera.position.clone();


  const startTarget =
    controls.target.clone();


  const endTarget =
    new THREE.Vector3(

      0,

      0,

      0

    );


  const begin =
    performance.now();


  return new Promise(

    resolve => {

      function frame(
        now
      ) {

        const raw =

          Math.min(

            1,

            (
              now -
              begin
            )

            /

            duration

          );


        const t =
          ease(
            raw
          );


        camera.position
          .lerpVectors(

            start,

            destination,

            t

          );


        controls.target
          .lerpVectors(

            startTarget,

            endTarget,

            t

          );


        controls.update();


        if (
          raw < 1
        ) {

          requestAnimationFrame(
            frame
          );

        }


        else {

          resolve();

        }

      }


      requestAnimationFrame(
        frame
      );

    }

  );

}


/* =========================================================
   PLANIFICAR / MONTAR
========================================================= */

async function unfold(
  opening
) {

  if (

    !model

    ||

    !model.canUnfold

    ||

    !model.pieces.length

    ||

    animating

  ) {

    return;

  }


  animating =
    true;


  controls.enabled =
    false;


  updateButtons();


  status.textContent =

    opening

      ?

      "Abrindo a planificação…"

      :

      "Montando a forma…";


  const starts =

    model.pieces.map(

      piece => ({

        position:

          piece.object
            .position
            .clone(),

        quaternion:

          piece.object
            .quaternion
            .clone()

      })

    );


  const targets =

    model.pieces.map(

      piece =>

        opening

          ?
          piece.flat

          :
          piece.assembled

    );


  const startingScale =
    model.root.scale.x;


  const targetScale =

    opening

      ?
      model.flatScale

      :
      model.assembledScale;


  const maxDelay =

    Math.max(

      ...model.pieces.map(

        piece =>
          piece.delay
          ||
          0

      ),

      0

    );


  const begin =
    performance.now();


  const duration =

    model.kind ===
    "polyhedron"

      ?
      1500

      :
      1700;


  const shapeAnimation =

    new Promise(

      resolve => {

        function frame(
          now
        ) {

          const globalRaw =

            Math.min(

              1,

              (
                now -
                begin
              )

              /

              duration

            );


          model.pieces.forEach(

            (
              piece,
              index
            ) => {

              const originalDelay =
                piece.delay
                ||
                0;


              /*
                Quando fecha, a sequência
                acontece ao contrário.
              */

              const delay =

                opening

                  ?

                  originalDelay

                  :

                  Math.max(

                    0,

                    maxDelay -
                    originalDelay

                  )

                  *
                  0.78;


              const localRaw =

                clamp01(

                  (
                    globalRaw -
                    delay
                  )

                  /

                  Math.max(

                    0.001,

                    1 -
                    maxDelay

                  )

                );


              const t =
                ease(
                  localRaw
                );


              piece.object
                .position
                .lerpVectors(

                  starts[
                    index
                  ].position,

                  targets[
                    index
                  ].position,

                  t

                );


              piece.object
                .quaternion
                .slerpQuaternions(

                  starts[
                    index
                  ].quaternion,

                  targets[
                    index
                  ].quaternion,

                  t

                );


              /*
                Pequeno arco durante o
                movimento deixa a animação
                menos parecida com um simples
                deslizamento.
              */

              if (

                localRaw > 0

                &&

                localRaw < 1

              ) {

                piece.object
                  .position
                  .z +=

                    Math.sin(

                      Math.PI *
                      localRaw

                    )

                    *
                    0.10;

              }

            }

          );


          model.root.scale
            .setScalar(

              THREE.MathUtils.lerp(

                startingScale,

                targetScale,

                ease(
                  globalRaw
                )

              )

            );


          if (
            globalRaw < 1
          ) {

            requestAnimationFrame(
              frame
            );

          }


          else {

            resolve();

          }

        }


        requestAnimationFrame(
          frame
        );

      }

    );


  await Promise.all([

    shapeAnimation,


    animateCamera(

      opening

        ?
        CAMERA_FLAT

        :
        CAMERA_NORMAL,

      1050

    )

  ]);


  model.unfolded =
    opening;


  animating =
    false;


  controls.enabled =
    true;


  /*
    Forma montada:
    pode girar.

    Planificação:
    fica travada de frente.
  */

  controls.enableRotate =
    !opening;


  unfoldBtn.textContent =

    opening

      ?
      "↘ Montar"

      :
      "↔ Planificar";


  status.textContent =

    opening

      ?
      "Planificação aberta"

      :
      "Forma montada";


  updateButtons();

}


/* =========================================================
   BOTÃO PLANIFICAR
========================================================= */

unfoldBtn.addEventListener(

  "click",

  () => {

    unfold(
      !model.unfolded
    );

  }

);


/* =========================================================
   RESET
========================================================= */

resetBtn.addEventListener(

  "click",

  async () => {

    if (

      animating

      ||

      !model

    ) {

      return;

    }


    controls.enabled =
      false;


    await animateCamera(

      model.unfolded

        ?
        CAMERA_FLAT

        :
        CAMERA_NORMAL,

      550

    );


    controls.enabled =
      true;


    controls.enableRotate =
      !model.unfolded;

  }

);


/* =========================================================
   FULLSCREEN
========================================================= */

function fullscreenActive() {

  return (

    Boolean(
      document.fullscreenElement
    )

    ||

    document.body
      .classList
      .contains(
        "fullscreen-fallback"
      )

  );

}


function updateFullscreen() {

  const active =
    fullscreenActive();


  document.body
    .classList
    .toggle(

      "fullscreen-mode",

      active

    );


  fullscreenBtn.textContent =

    active

      ?
      "⤢"

      :
      "⛶";


  setTimeout(

    resize,

    100

  );

}


fullscreenBtn.addEventListener(

  "click",

  async () => {

    if (
      fullscreenActive()
    ) {

      if (
        document.fullscreenElement
      ) {

        try {

          await document
            .exitFullscreen();

        }


        catch {

          /*
            Se falhar, apenas segue
            para o fallback.
          */

        }

      }


      document.body
        .classList
        .remove(
          "fullscreen-fallback"
        );


      updateFullscreen();


      return;

    }


    try {

      await document
        .documentElement
        .requestFullscreen();

    }


    catch {

      /*
        Alguns navegadores / modos
        não permitem fullscreen nativo.
      */

      document.body
        .classList
        .add(
          "fullscreen-fallback"
        );


      updateFullscreen();

    }

  }

);


document.addEventListener(

  "fullscreenchange",

  updateFullscreen

);


document.addEventListener(

  "keydown",

  event => {

    if (

      event.key ===
      "Escape"

      &&

      document.body
        .classList
        .contains(
          "fullscreen-fallback"
        )

    ) {

      document.body
        .classList
        .remove(
          "fullscreen-fallback"
        );


      updateFullscreen();

    }

  }

);


/* =========================================================
   DICA DO MOUSE
========================================================= */

canvas.addEventListener(

  "pointerdown",

  () => {

    mouseHint
      .classList
      .add(
        "hide"
      );

  },

  {
    once:
      true
  }

);


/* =========================================================
   REDIMENSIONAMENTO
========================================================= */

function resize() {

  const rect =

    canvas
      .parentElement
      .getBoundingClientRect();


  if (

    rect.width <= 0

    ||

    rect.height <= 0

  ) {

    return;

  }


  renderer.setSize(

    rect.width,

    rect.height,

    false

  );


  camera.aspect =

    rect.width

    /

    rect.height;


  camera
    .updateProjectionMatrix();

}


window.addEventListener(

  "resize",

  resize

);


new ResizeObserver(
  resize
)
.observe(
  canvas.parentElement
);


/* =========================================================
   LOOP
========================================================= */

function render() {

  requestAnimationFrame(
    render
  );


  controls.update();


  renderer.render(

    scene,

    camera

  );

}


/* =========================================================
   INÍCIO
========================================================= */

switchSolid(
  SOLIDS[0]
);


resize();


render();