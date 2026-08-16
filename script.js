import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const COLORS={mono:0x6c63ff,face:0x2fc8b8,edge:0xff5f7d,vertex:0xffc83d};
const SOLIDS=[
  ["cube","Cubo"],["cuboid","Paralelepípedo"],["triPrism","Prisma triangular"],["pentPrism","Prisma pentagonal"],["hexPrism","Prisma hexagonal"],
  ["tetrahedron","Tetraedro"],["squarePyramid","Pirâmide quadrangular"],["pentPyramid","Pirâmide pentagonal"],["hexPyramid","Pirâmide hexagonal"],
  ["octahedron","Octaedro"],["dodecahedron","Dodecaedro"],["icosahedron","Icosaedro"],["cylinder","Cilindro"],["cone","Cone"],["sphere","Esfera"]
].map(([id,name])=>({id,name}));
const NET_CACHE=new Map();
const CANONICAL_NETS={
  tetrahedron:[[369.31,428.75],[187.75,534.02],[550.94,534.03],[369.30,219.16]],
  octahedron:[[154,411],[531,542],[380.95,803.81],[304.11,149.26],[380.87,280.01],[380.87,542.01],[304.21,411],[304.21,673]],
  dodecahedron:[[108.18,725],[272.10,97.77],[222.18,881.94],[87.89,350.97],[88.18,157.32],[222.24,568.24],[386.12,254],[406.84,821.95],[272.11,411.28],[406.76,628.10],[222.03,254.43],[272.40,725.27]],
  icosahedron:[[109.01,92.67],[109.01,631.33],[366.99,182.33],[366.99,541.67],[366.99,900.67],[109,272],[109,452],[109,811],[367,362],[367,721],[264.80,182.38],[211.24,631.39],[264.59,900.40],[211.38,93.17],[264.51,361.88],[264.51,541.88],[264.51,720.88],[211.52,271.89],[211.52,451.89],[211.52,810.89]]
};
const $=id=>document.getElementById(id);
const canvas=$("sceneCanvas"),solidList=$("solidList"),solidTitle=$("solidTitle"),monoBtn=$("monoBtn"),facesBtn=$("facesBtn"),edgesBtn=$("edgesBtn"),verticesBtn=$("verticesBtn"),unfoldBtn=$("unfoldBtn"),resetBtn=$("resetBtn"),fullscreenBtn=$("fullscreenBtn"),status=$("status"),mouseHint=$("mouseHint");

/* Cena */
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(40,1,.1,100);
const CAMERA_NORMAL=new THREE.Vector3(3.9,2.8,4.9),CAMERA_FLAT=new THREE.Vector3(0,0,7.8);
camera.position.copy(CAMERA_NORMAL);
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:"high-performance"});
renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setClearColor(0xffffff,0); renderer.outputColorSpace=THREE.SRGBColorSpace; renderer.toneMapping=THREE.ACESFilmicToneMapping; renderer.toneMappingExposure=1.06;
const controls=new OrbitControls(camera,canvas);
Object.assign(controls,{enableDamping:true,dampingFactor:.07,enablePan:false,minDistance:3,maxDistance:12,rotateSpeed:.7,zoomSpeed:.85});
controls.target.set(0,0,0); controls.update();
scene.add(new THREE.HemisphereLight(0xffffff,0xaab4db,2.4));
const keyLight=new THREE.DirectionalLight(0xffffff,3.7); keyLight.position.set(4.5,6.5,5.5); scene.add(keyLight);
const fillLight=new THREE.DirectionalLight(0xbac2ff,1.8); fillLight.position.set(-4,2,-4); scene.add(fillLight);
const rimLight=new THREE.DirectionalLight(0xc6fff3,1.3); rimLight.position.set(2,-4,5); scene.add(rimLight);

/* Modelo base */
function createModel(capabilities={faces:true,edges:true,vertices:true}){
  const root=new THREE.Group();
  const materials={
    face:new THREE.MeshStandardMaterial({color:COLORS.mono,roughness:.56,metalness:0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:1}),
    edge:new THREE.MeshBasicMaterial({color:COLORS.mono}),
    vertex:new THREE.MeshStandardMaterial({color:COLORS.vertex,roughness:.42})
  };
  return {
    root,materials,pieces:[],edgeMeshes:[],vertexMeshes:[],extraGeometries:[],capabilities,canUnfold:true,unfolded:false,flatScale:1,assembledScale:1,isPrism:false,kind:"polyhedron",
    updateAppearance(state){
      materials.face.color.setHex(state.faces?COLORS.face:COLORS.mono); materials.edge.color.setHex(state.edges?COLORS.edge:COLORS.mono);
      this.vertexMeshes.forEach(v=>{v.visible=state.vertices; v.scale.setScalar(state.vertices?1.14:1);});
      this.edgeMeshes.forEach(e=>{ if(e.userData.kind==="straight-edge"){const f=state.edges?1.7:1;e.scale.set(f,1,f);} else if(e.userData.kind==="round-edge") e.scale.setScalar(state.edges?1.22:1); });
    },
    dispose(){
      const geometries=new Set(this.extraGeometries); root.traverse(o=>o.geometry&&geometries.add(o.geometry)); geometries.forEach(g=>g.dispose()); Object.values(materials).forEach(m=>m.dispose());
    }
  };
}

function polygonGeometry(points){
  const values=[]; for(let i=1;i<points.length-1;i++) [points[0],points[i],points[i+1]].forEach(p=>values.push(p.x,p.y,p.z??0));
  const g=new THREE.BufferGeometry(); g.setAttribute("position",new THREE.Float32BufferAttribute(values,3)); g.computeVertexNormals(); return g;
}

function createStraightEdge(group,a,b,model,radius=.0125){
  const start=new THREE.Vector3(a.x,a.y,(a.z??0)+.016),end=new THREE.Vector3(b.x,b.y,(b.z??0)+.016),dir=end.clone().sub(start),length=dir.length();
  if(length<1e-6) return;
  const edge=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,length,10),model.materials.edge);
  edge.position.copy(start).add(end).multiplyScalar(.5); edge.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize()); edge.userData.kind="straight-edge";
  group.add(edge); model.edgeMeshes.push(edge);
}

function createFace(points,model,{edges=true,vertices=true}={}){
  const group=new THREE.Group(); group.add(new THREE.Mesh(polygonGeometry(points),model.materials.face));
  if(edges) for(let i=0;i<points.length;i++) createStraightEdge(group,points[i],points[(i+1)%points.length],model);
  if(vertices){
    const g=new THREE.SphereGeometry(.061,16,10); model.extraGeometries.push(g);
    points.forEach(p=>{const v=new THREE.Mesh(g,model.materials.vertex);v.position.set(p.x,p.y,(p.z??0)+.027);v.visible=false;group.add(v);model.vertexMeshes.push(v);});
  }
  return group;
}
const cloneTransform=o=>({position:o.position.clone(),quaternion:o.quaternion.clone()});

/* Dados dos sólidos */
function normalizeFaces(vertices,faces){
  const solidCenter=vertices.reduce((s,v)=>s.add(v),new THREE.Vector3()).multiplyScalar(1/vertices.length);
  return faces.map(face=>{
    const ordered=[...face],a=vertices[ordered[0]],b=vertices[ordered[1]],c=vertices[ordered[2]];
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    const center=ordered.reduce((s,i)=>s.add(vertices[i]),new THREE.Vector3()).multiplyScalar(1/ordered.length);
    if(normal.dot(center.clone().sub(solidCenter))<0) ordered.reverse(); return ordered;
  });
}

function createBoxData(w,h,d){
  const x=w/2,y=h/2,z=d/2;
  const vertices=[new THREE.Vector3(-x,-y,-z),new THREE.Vector3(x,-y,-z),new THREE.Vector3(x,y,-z),new THREE.Vector3(-x,y,-z),new THREE.Vector3(-x,-y,z),new THREE.Vector3(x,-y,z),new THREE.Vector3(x,y,z),new THREE.Vector3(-x,y,z)];
  const faces=[[4,5,6,7],[1,0,3,2],[5,1,2,6],[0,4,7,3],[7,6,2,3],[0,1,5,4]];
  return {vertices,faces:normalizeFaces(vertices,faces)};
}

function createPrismData(sides,radius=1.08,length=2.35){
  const vertices=[],half=length/2,start=-Math.PI/2-Math.PI/sides;
  for(let side=0;side<2;side++){
    const x=side?half:-half;
    for(let i=0;i<sides;i++){
      const a=start+i*Math.PI*2/sides;
      vertices.push(new THREE.Vector3(x,radius*Math.sin(a),radius*Math.cos(a)));
    }
  }
  const faces=[[...Array(sides).keys()].reverse(),[...Array(sides).keys()].map(i=>i+sides)];
  for(let i=0;i<sides;i++){const j=(i+1)%sides;faces.push([i,j,sides+j,sides+i]);}
  return {vertices,faces:normalizeFaces(vertices,faces),sides,radius,length};
}

function createPyramidData(sides,radius=1.2,height=2.35){
  const vertices=[],half=height/2;
  for(let i=0;i<sides;i++){const a=Math.PI/2+i*Math.PI*2/sides;vertices.push(new THREE.Vector3(radius*Math.cos(a),-half,radius*Math.sin(a)));}
  const apex=vertices.length; vertices.push(new THREE.Vector3(0,half,0));
  const faces=[[...Array(sides).keys()].reverse()]; for(let i=0;i<sides;i++) faces.push([i,(i+1)%sides,apex]);
  return {vertices,faces:normalizeFaces(vertices,faces)};
}

/* Reconstrói faces reais de geometrias trianguladas do Three.js. */
function geometryToPolyhedron(source){
  const geometry=source.index?source.toNonIndexed():source.clone(),position=geometry.getAttribute("position"),vertices=[],vertexMap=new Map(),triangles=[];
  const weld=v=>{const k=`${Math.round(v.x*1e5)},${Math.round(v.y*1e5)},${Math.round(v.z*1e5)}`;if(!vertexMap.has(k)){vertexMap.set(k,vertices.length);vertices.push(v.clone());}return vertexMap.get(k);};
  for(let i=0;i<position.count;i+=3){
    const a=new THREE.Vector3().fromBufferAttribute(position,i),b=new THREE.Vector3().fromBufferAttribute(position,i+1),c=new THREE.Vector3().fromBufferAttribute(position,i+2);
    const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize(); triangles.push({ids:[weld(a),weld(b),weld(c)],normal,d:normal.dot(a)});
  }
  const planes=new Map();
  triangles.forEach(t=>{const s=1e4,k=[t.normal.x,t.normal.y,t.normal.z,t.d].map(v=>Math.round(v*s)).join(",");if(!planes.has(k))planes.set(k,[]);planes.get(k).push(t.ids);});
  const faces=[];
  planes.forEach(group=>{
    const count=new Map(),ends=new Map();
    group.forEach(tri=>{for(let i=0;i<3;i++){const a=tri[i],b=tri[(i+1)%3],k=a<b?`${a}:${b}`:`${b}:${a}`;count.set(k,(count.get(k)||0)+1);ends.set(k,[a,b]);}});
    const boundary=[...count.entries()].filter(([,n])=>n===1).map(([k])=>ends.get(k)); if(boundary.length<3)return;
    const neighbors=new Map(); boundary.forEach(([a,b])=>{if(!neighbors.has(a))neighbors.set(a,[]);if(!neighbors.has(b))neighbors.set(b,[]);neighbors.get(a).push(b);neighbors.get(b).push(a);});
    const ordered=[boundary[0][0]]; let prev=null,current=ordered[0];
    while(ordered.length<boundary.length){const next=(neighbors.get(current)||[]).find(v=>v!==prev&&!ordered.includes(v));if(next===undefined)break;ordered.push(next);prev=current;current=next;}
    if(ordered.length===boundary.length) faces.push(ordered);
  });
  geometry.dispose(); source.dispose(); return {vertices,faces:normalizeFaces(vertices,faces)};
}

/* Face 3D -> plano local 2D */
function buildFaceRecord(vertices,face,model){
  const world=face.map(i=>vertices[i]),origin=world[0].clone(),xAxis=world[1].clone().sub(origin).normalize();
  const normal=world[1].clone().sub(origin).cross(world[2].clone().sub(origin)).normalize(),yAxis=normal.clone().cross(xAxis).normalize();
  const raw=world.map(p=>{const d=p.clone().sub(origin);return new THREE.Vector2(d.dot(xAxis),d.dot(yAxis));});
  const center2=raw.reduce((s,p)=>s.add(p),new THREE.Vector2()).multiplyScalar(1/raw.length),localPoints2=raw.map(p=>p.clone().sub(center2));
  const worldCenter=origin.clone().add(xAxis.clone().multiplyScalar(center2.x)).add(yAxis.clone().multiplyScalar(center2.y));
  const piece=createFace(localPoints2.map(p=>new THREE.Vector3(p.x,p.y,0)),model),basis=new THREE.Matrix4().makeBasis(xAxis,yAxis,normal);
  piece.position.copy(worldCenter);piece.quaternion.setFromRotationMatrix(basis);
  const localByVertex=new Map();face.forEach((id,i)=>localByVertex.set(id,localPoints2[i].clone()));
  return {face,piece,localPoints2,localByVertex};
}

/* Planificação automática */
function buildAdjacency(faces){
  const map=new Map();faces.forEach((face,fi)=>{for(let i=0;i<face.length;i++){const a=face[i],b=face[(i+1)%face.length],min=Math.min(a,b),max=Math.max(a,b),k=`${min}:${max}`;if(!map.has(k))map.set(k,[]);map.get(k).push({faceIndex:fi,edge:[min,max]});}});
  const adjacency=Array.from({length:faces.length},()=>[]);map.forEach(entries=>{if(entries.length!==2)return;const [a,b]=entries;adjacency[a.faceIndex].push({faceIndex:b.faceIndex,edge:a.edge});adjacency[b.faceIndex].push({faceIndex:a.faceIndex,edge:a.edge});});return adjacency;
}

function transformPoint2D(t,p){
  const y=t.flip?-p.y:p.y,c=Math.cos(t.angle),s=Math.sin(t.angle);return new THREE.Vector2(c*p.x-s*y+t.tx,s*p.x+c*y+t.ty);
}

function createEdgeTransform(localU,localV,targetU,targetV,flip){
  const u=new THREE.Vector2(localU.x,flip?-localU.y:localU.y),v=new THREE.Vector2(localV.x,flip?-localV.y:localV.y);
  const angle=Math.atan2(targetV.y-targetU.y,targetV.x-targetU.x)-Math.atan2(v.y-u.y,v.x-u.x),c=Math.cos(angle),s=Math.sin(angle),rotU=new THREE.Vector2(c*u.x-s*u.y,s*u.x+c*u.y);
  return {angle,tx:targetU.x-rotU.x,ty:targetU.y-rotU.y,flip};
}

function transformToQuaternion(t){
  const qz=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,0,1),t.angle);if(!t.flip)return qz;
  return qz.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1,0,0),Math.PI));
}

const transformedPolygon=(record,t)=>record.localPoints2.map(p=>transformPoint2D(t,p));
const polygonCentroid=polygon=>polygon.reduce((s,p)=>s.add(p),new THREE.Vector2()).multiplyScalar(1/polygon.length);

function projectPolygon(polygon,axis){
  let min=Infinity,max=-Infinity;
  polygon.forEach(p=>{const v=p.dot(axis);min=Math.min(min,v);max=Math.max(max,v);});
  return [min,max];
}

function polygonsOverlap(a,b,eps=5e-5){
  for(const polygon of [a,b]) for(let i=0;i<polygon.length;i++){
    const edge=polygon[(i+1)%polygon.length].clone().sub(polygon[i]);if(edge.lengthSq()<1e-12)continue;
    const axis=new THREE.Vector2(-edge.y,edge.x).normalize(),[minA,maxA]=projectPolygon(a,axis),[minB,maxB]=projectPolygon(b,axis);
    if(maxA<=minB+eps||maxB<=minA+eps)return false;
  }
  return true;
}

function childPlacementOptions(records,parentIndex,childIndex,edge,parentTransform){
  const parent=records[parentIndex],child=records[childIndex],[u,v]=edge;
  const targetU=transformPoint2D(parentTransform,parent.localByVertex.get(u)),targetV=transformPoint2D(parentTransform,parent.localByVertex.get(v));
  const edgeMid=targetU.clone().add(targetV).multiplyScalar(.5),dir=targetV.clone().sub(targetU).normalize(),normal=new THREE.Vector2(-dir.y,dir.x);
  const parentSide=Math.sign(polygonCentroid(transformedPolygon(parent,parentTransform)).sub(edgeMid).dot(normal))||1;

  return [false,true].map(flip=>{
    const transform=createEdgeTransform(child.localByVertex.get(u),child.localByVertex.get(v),targetU,targetV,flip),polygon=transformedPolygon(child,transform);
    const childSide=Math.sign(polygonCentroid(polygon).sub(edgeMid).dot(normal))||1;
    return {transform,polygon,preferred:childSide===-parentSide};
  }).sort((a,b)=>Number(b.preferred)-Number(a.preferred));
}

function seededRandom(seed){
  let v=seed>>>0;
  return()=>{v=(1664525*v+1013904223)>>>0;return v/4294967296;};
}

function shuffle(array,random){
  const out=[...array];
  for(let i=out.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}

function layoutScore(polygons){
  const box=new THREE.Box2();polygons.forEach(poly=>poly.forEach(p=>box.expandByPoint(p)));
  const size=box.getSize(new THREE.Vector2()),area=size.x*size.y,aspect=Math.max(size.x,size.y)/Math.max(.001,Math.min(size.x,size.y));
  return area+Math.max(size.x,size.y)*.2+Math.max(0,aspect-3)*2;
}

function findValidNet(records,faces,cacheKey=""){
  const cached=NET_CACHE.get(cacheKey);

  if(cached&&cached.length===faces.length){
    const transforms=cached.map(x=>({...x.transform})),depth=cached.map(x=>x.depth),polygons=transforms.map((t,i)=>transformedPolygon(records[i],t));
    return {transforms,depth,polygons,score:layoutScore(polygons)};
  }

  const adjacency=buildAdjacency(faces),count=faces.length,attempts=count>=18?320:count>=10?220:140;
  let best=null,successes=0;

  for(let attempt=0;attempt<attempts;attempt++){
    const random=seededRandom(12345+attempt*7919+count*97+cacheKey.length*131),root=attempt%count;
    const transforms=Array(count).fill(null),polygons=Array(count).fill(null),depth=Array(count).fill(0);

    transforms[root]={angle:0,tx:0,ty:0,flip:false};
    polygons[root]=transformedPolygon(records[root],transforms[root]);

    let placed=1,failed=false;

    while(placed<count){
      const candidates=[];

      for(let p=0;p<count;p++){
        if(transforms[p]){
          adjacency[p].forEach(n=>{
            if(!transforms[n.faceIndex]){
              candidates.push({
                parentIndex:p,
                childIndex:n.faceIndex,
                edge:n.edge
              });
            }
          });
        }
      }

      if(!candidates.length){
        failed=true;
        break;
      }

      let placedOne=false;

      for(const candidate of shuffle(candidates,random)){
        for(const option of childPlacementOptions(records,candidate.parentIndex,candidate.childIndex,candidate.edge,transforms[candidate.parentIndex])){
          let collision=false;

          for(const poly of polygons){
            if(poly&&polygonsOverlap(option.polygon,poly)){
              collision=true;
              break;
            }
          }

          if(collision)continue;

          transforms[candidate.childIndex]=option.transform;
          polygons[candidate.childIndex]=option.polygon;
          depth[candidate.childIndex]=depth[candidate.parentIndex]+1;

          placed++;
          placedOne=true;
          break;
        }

        if(placedOne)break;
      }

      if(!placedOne){
        failed=true;
        break;
      }
    }

    if(!failed&&placed===count){
      successes++;

      const score=layoutScore(polygons);

      if(!best||score<best.score){
        best={transforms,polygons,depth,score};
      }

      if(successes>=15)break;
    }
  }

  if(best&&cacheKey){
    NET_CACHE.set(
      cacheKey,
      best.transforms.map((transform,i)=>({
        transform:{...transform},
        depth:best.depth[i]
      }))
    );
  }

  return best;
}

/* Centraliza e reduz qualquer rede plana. */
function centerFlatLayout(model,targetSize=2.85){
  if(!model.pieces.length)return;

  const saved=model.pieces.map(p=>cloneTransform(p.object)),
    rootPos=model.root.position.clone(),
    rootQ=model.root.quaternion.clone(),
    rootScale=model.root.scale.clone();

  model.root.position.set(0,0,0);
  model.root.quaternion.identity();
  model.root.scale.set(1,1,1);

  model.pieces.forEach(p=>{
    p.object.position.copy(p.flat.position);
    p.object.quaternion.copy(p.flat.quaternion);
  });

  model.root.updateMatrixWorld(true);

  const box=new THREE.Box3().setFromObject(model.root),
    center=box.getCenter(new THREE.Vector3()),
    size=box.getSize(new THREE.Vector3());

  model.pieces.forEach(p=>p.flat.position.sub(center));

  model.flatScale=Math.min(
    1,
    targetSize/Math.max(size.x,size.y,.001)
  );

  model.pieces.forEach((p,i)=>{
    p.object.position.copy(saved[i].position);
    p.object.quaternion.copy(saved[i].quaternion);
  });

  model.root.position.copy(rootPos);
  model.root.quaternion.copy(rootQ);
  model.root.scale.copy(rootScale);
  model.root.updateMatrixWorld(true);
}

function createPolyhedronModel(data,{id="",isPrism=false}={}){
  const model=createModel();
  model.isPrism=isPrism;

  const faces=normalizeFaces(data.vertices,data.faces),
    records=faces.map(face=>{
      const r=buildFaceRecord(data.vertices,face,model);
      model.root.add(r.piece);
      return r;
    });

  const layout=findValidNet(records,faces,id);

  if(!layout){
    model.canUnfold=false;

    records.forEach(r=>{
      model.pieces.push({
        object:r.piece,
        assembled:cloneTransform(r.piece),
        flat:cloneTransform(r.piece),
        delay:0
      });
    });

    return model;
  }

  const maxDepth=Math.max(...layout.depth,1);

  records.forEach((r,i)=>{
    const t=layout.transforms[i];

    model.pieces.push({
      object:r.piece,
      assembled:cloneTransform(r.piece),

      flat:{
        position:new THREE.Vector3(t.tx,t.ty,0),
        quaternion:transformToQuaternion(t)
      },

      delay:.2*layout.depth[i]/maxDepth
    });
  });

  centerFlatLayout(model,2.85);

  return model;
}


/* Redes didáticas e orientação das formas montadas */

function createRecords(data,model){
  return data.faces.map(face=>{
    const record=buildFaceRecord(data.vertices,face,model);
    model.root.add(record.piece);
    return record;
  });
}

function addPiece(model,record,transform,delay=0){
  model.pieces.push({
    object:record.piece,
    assembled:cloneTransform(record.piece),

    flat:{
      position:new THREE.Vector3(transform.tx,transform.ty,0),
      quaternion:transformToQuaternion(transform)
    },

    delay
  });
}

function attachSharedOutside(parent,parentTransform,child){
  const shared=parent.face.filter(id=>child.face.includes(id));

  if(shared.length!==2){
    throw new Error("Faces sem aresta compartilhada.");
  }

  return childPlacementOptions(
    [parent,child],
    0,
    1,
    shared,
    parentTransform
  )[0].transform;
}

function centerOrientedVertices(vertices){
  const xs=vertices.map(v=>v.x),
    ys=vertices.map(v=>v.y),
    zs=vertices.map(v=>v.z);

  const center=new THREE.Vector3(
    (Math.min(...xs)+Math.max(...xs))/2,
    (Math.min(...ys)+Math.max(...ys))/2,
    (Math.min(...zs)+Math.max(...zs))/2
  );

  vertices.forEach(v=>v.sub(center));
}

function orientDataOnBase(data,faceIndex=0){
  const vertices=data.vertices.map(v=>v.clone()),
    faces=data.faces.map(f=>[...f]),
    face=faces[faceIndex];

  const a=vertices[face[0]],
    b=vertices[face[1]],
    c=vertices[face[2]];

  const normal=b.clone()
    .sub(a)
    .cross(c.clone().sub(a))
    .normalize();

  const q=new THREE.Quaternion()
    .setFromUnitVectors(
      normal,
      new THREE.Vector3(0,-1,0)
    );

  vertices.forEach(v=>v.applyQuaternion(q));

  const edge=vertices[face[1]]
    .clone()
    .sub(vertices[face[0]]);

  const yaw=-Math.atan2(edge.z,edge.x);

  vertices.forEach(v=>
    v.applyAxisAngle(
      new THREE.Vector3(0,1,0),
      yaw
    )
  );

  centerOrientedVertices(vertices);

  return {
    ...data,
    vertices,
    faces
  };
}

function orientDataOnVertex(data,vertexIndex=0){
  const vertices=data.vertices.map(v=>v.clone()),
    faces=data.faces.map(f=>[...f]);

  const center=vertices
    .reduce(
      (sum,v)=>sum.add(v),
      new THREE.Vector3()
    )
    .multiplyScalar(
      1/vertices.length
    );

  const direction=vertices[vertexIndex]
    .clone()
    .sub(center)
    .normalize();

  const q=new THREE.Quaternion()
    .setFromUnitVectors(
      direction,
      new THREE.Vector3(0,-1,0)
    );

  vertices.forEach(v=>v.applyQuaternion(q));

  const face=faces.find(
    f=>f.includes(vertexIndex)
  );

  const neighbor=face?.find(
    i=>i!==vertexIndex
  );

  if(neighbor!==undefined){
    const edge=vertices[neighbor]
      .clone()
      .sub(vertices[vertexIndex]);

    const yaw=-Math.atan2(
      edge.z,
      edge.x
    );

    vertices.forEach(v=>
      v.applyAxisAngle(
        new THREE.Vector3(0,1,0),
        yaw
      )
    );
  }

  centerOrientedVertices(vertices);

  return {
    ...data,
    vertices,
    faces
  };
}

function rotateFlatLayout(model,angle){
  const axis=new THREE.Vector3(0,0,1);
  const q=new THREE.Quaternion().setFromAxisAngle(axis,angle);

  model.pieces.forEach(piece=>{
    piece.flat.position.applyAxisAngle(axis,angle);
    piece.flat.quaternion.premultiply(q);
  });
}


/* ========================= CUBO / PARALELEPÍPEDO ========================= */

/*
        cima
         □
   □  □  □  □
         □
        baixo

A segunda face da faixa é a face central.
*/

function createBoxModel(w,h,d){
  const model=createModel();
  const records=createRecords(
    createBoxData(w,h,d),
    model
  );

  const transforms=Array(6);

  /* Face principal / segunda da faixa */
  transforms[0]={
    angle:0,
    tx:0,
    ty:0,
    flip:false
  };

  /* esquerda */
  transforms[3]=attachSharedOutside(
    records[0],
    transforms[0],
    records[3]
  );

  /* direita */
  transforms[2]=attachSharedOutside(
    records[0],
    transforms[0],
    records[2]
  );

  /* quarta face da faixa */
  transforms[1]=attachSharedOutside(
    records[2],
    transforms[2],
    records[1]
  );

  /* face superior */
  transforms[4]=attachSharedOutside(
    records[0],
    transforms[0],
    records[4]
  );

  /* face inferior */
  transforms[5]=attachSharedOutside(
    records[0],
    transforms[0],
    records[5]
  );

  records.forEach((record,index)=>{
    addPiece(
      model,
      record,
      transforms[index],
      index?.05:0
    );
  });

  centerFlatLayout(
    model,
    2.65
  );

  return model;
}


/* ========================= PRISMAS ========================= */

function createPrismModel(sides,radius,length){
  const model=createModel();
  const records=createRecords(
    createPrismData(
      sides,
      radius,
      length
    ),
    model
  );

  const sideLength=records[2]
    .localPoints2[0]
    .distanceTo(
      records[2].localPoints2[1]
    );

  const transforms=[];

  for(let i=0;i<sides;i++){
    transforms[i+2]={
      angle:0,
      tx:(i-(sides-1)/2)*sideLength,
      ty:0,
      flip:false
    };

    addPiece(
      model,
      records[i+2],
      transforms[i+2],
      i*.035
    );
  }

  const anchor=records[3]||records[2];
  const anchorT=transforms[3]||transforms[2];

  const leftBase=attachSharedOutside(
    anchor,
    anchorT,
    records[0]
  );

  const rightBase=attachSharedOutside(
    anchor,
    anchorT,
    records[1]
  );

  addPiece(
    model,
    records[0],
    leftBase,
    .12
  );

  addPiece(
    model,
    records[1],
    rightBase,
    .12
  );

  centerFlatLayout(
    model,
    2.65
  );

  return model;
}


/* ========================= PIRÂMIDES ========================= */

function createPyramidModel(sides,radius,height){
  const model=createModel();
  const records=createRecords(
    createPyramidData(
      sides,
      radius,
      height
    ),
    model
  );

  const base={
    angle:0,
    tx:0,
    ty:0,
    flip:false
  };

  addPiece(
    model,
    records[0],
    base,
    0
  );

  /*
    Cada triângulo é ligado à aresta que
    ele realmente compartilha com a base.
  */
  for(let i=1;i<records.length;i++){
    const transform=attachSharedOutside(
      records[0],
      base,
      records[i]
    );

    addPiece(
      model,
      records[i],
      transform,
      .05*i
    );
  }

  centerFlatLayout(
    model,
    2.65
  );

  return model;
}


/* ========================= SÓLIDOS PLATÔNICOS ========================= */

function canonicalCenters(id,count){
  const source=CANONICAL_NETS[id];

  if(
    !source ||
    source.length!==count
  ){
    return null;
  }

  const pts=source.map(
    ([x,y])=>
      new THREE.Vector2(
        x,
        -y
      )
  );

  let min=Infinity;

  for(let i=0;i<pts.length;i++){
    for(let j=i+1;j<pts.length;j++){
      min=Math.min(
        min,
        pts[i].distanceTo(
          pts[j]
        )
      );
    }
  }

  return {
    pts,
    min
  };
}


function createPlatonicModel(id,geometry){
  let data=geometryToPolyhedron(
    geometry
  );

  /*
    Octaedro e icosaedro apoiados
    em uma ponta.

    Tetraedro e dodecaedro apoiados
    sobre uma face.
  */
  data=(
    id==="octahedron" ||
    id==="icosahedron"
  )
    ? orientDataOnVertex(
        data,
        0
      )
    : orientDataOnBase(
        data,
        0
      );

  const model=createModel();

  const records=createRecords(
    data,
    model
  );

  const template=canonicalCenters(
    id,
    records.length
  );

  if(!template){
    model.canUnfold=false;
    return model;
  }

  const {pts,min}=template;

  const apothem=Math.min(
    ...records[0].localPoints2.map(
      (point,index)=>{
        const next=records[0].localPoints2[
          (index+1)%
          records[0].localPoints2.length
        ];

        return point
          .clone()
          .add(next)
          .multiplyScalar(.5)
          .length();
      }
    )
  );

  const scale=
    (2*apothem)/min;

  const mean=pts
    .reduce(
      (sum,point)=>sum.add(point),
      new THREE.Vector2()
    )
    .multiplyScalar(
      1/pts.length
    );

  const centers=pts.map(
    point=>
      point
        .clone()
        .sub(mean)
        .multiplyScalar(scale)
  );

  const adjacency=
    Array.from(
      {
        length:pts.length
      },
      ()=>[]
    );

  for(let i=0;i<pts.length;i++){
    for(let j=i+1;j<pts.length;j++){
      if(
        pts[i].distanceTo(
          pts[j]
        )<=min*1.04
      ){
        adjacency[i].push(j);
        adjacency[j].push(i);
      }
    }
  }

  let root=0;

  adjacency.forEach(
    (neighbors,index)=>{
      if(
        neighbors.length>
        adjacency[root].length
      ){
        root=index;
      }
    }
  );

  const depth=
    Array(
      records.length
    ).fill(0);

  const seen=
    new Set(
      [root]
    );

  const queue=[
    root
  ];

  while(queue.length){
    const current=
      queue.shift();

    adjacency[current].forEach(
      next=>{
        if(
          seen.has(next)
        ){
          return;
        }

        seen.add(next);

        depth[next]=
          depth[current]+1;

        queue.push(next);
      }
    );
  }

  records.forEach(
    (record,index)=>{
      const neighbor=
        adjacency[index][0]
        ?? root;

      const direction=
        centers[neighbor]
          .clone()
          .sub(
            centers[index]
          );

      const desired=
        Math.atan2(
          direction.y,
          direction.x
        );

      const edgeMid=
        record.localPoints2[0]
          .clone()
          .add(
            record.localPoints2[1]
          )
          .multiplyScalar(.5);

      const localOut=
        Math.atan2(
          edgeMid.y,
          edgeMid.x
        );

      const transform={
        angle:
          desired-localOut,

        tx:
          centers[index].x,

        ty:
          centers[index].y,

        flip:false
      };

      addPiece(
        model,
        record,
        transform,
        .045*depth[index]
      );
    }
  );

  /*
    Dodecaedro e icosaedro:
    rede predominantemente horizontal.
  */
  if(
    id==="octahedron" ||
    id==="dodecahedron" ||
    id==="icosahedron"
  ){
    const xs=centers.map(
      point=>point.x
    );

    const ys=centers.map(
      point=>point.y
    );

    const width=
      Math.max(...xs)-
      Math.min(...xs);

    const height=
      Math.max(...ys)-
      Math.min(...ys);

    if(height>width){
      rotateFlatLayout(
        model,
        Math.PI/2
      );
    }
  }

  centerFlatLayout(
    model,
    (
      id==="dodecahedron" ||
      id==="icosahedron"
    )
      ? 2.45
      : 2.65
  );

  return model;
}


/* ========================= CILINDRO ========================= */

function createCylinder(){
  const model=createModel({
    faces:true,
    edges:true,
    vertices:false
  });

  model.kind="cylinder";

  const radius=1.05;
  const height=2.1;
  const segments=256;

  const arcWidth=
    2*Math.PI*
    radius/
    segments;

  const apothem=
    radius*
    Math.cos(
      Math.PI/
      segments
    );

  const panelWidth=
    arcWidth*1.002;

  for(let i=0;i<segments;i++){
    const theta=
      (i+.5)*
      Math.PI*2/
      segments;

    const points=[
      new THREE.Vector3(
        -panelWidth/2,
        -height/2,
        0
      ),

      new THREE.Vector3(
        panelWidth/2,
        -height/2,
        0
      ),

      new THREE.Vector3(
        panelWidth/2,
        height/2,
        0
      ),

      new THREE.Vector3(
        -panelWidth/2,
        height/2,
        0
      )
    ];

    const piece=createFace(
      points,
      model,
      {
        edges:false,
        vertices:false
      }
    );

    const horizontal=
      new THREE.Vector3(
        Math.sin(theta),
        0,
        -Math.cos(theta)
      );

    const vertical=
      new THREE.Vector3(
        0,
        1,
        0
      );

    const outward=
      new THREE.Vector3(
        Math.cos(theta),
        0,
        Math.sin(theta)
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
        new THREE.Matrix4()
          .makeBasis(
            horizontal,
            vertical,
            outward
          )
      );

    model.root.add(
      piece
    );

    model.pieces.push({
      object:piece,

      assembled:
        cloneTransform(
          piece
        ),

      flat:{
        position:
          new THREE.Vector3(
            (
              i-
              (segments-1)/2
            )*
            arcWidth,
            0,
            0
          ),

        quaternion:
          new THREE.Quaternion()
      },

      delay:
        .2*
        i/
        (segments-1)
    });
  }

  const addCap=top=>{
    const group=
      new THREE.Group();

    group.add(
      new THREE.Mesh(
        new THREE.CircleGeometry(
          radius,
          256
        ),
        model.materials.face
      )
    );

    const ring=
      new THREE.Mesh(
        new THREE.TorusGeometry(
          radius,
          .016,
          12,
          256
        ),
        model.materials.edge
      );

    ring.userData.kind=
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
        ? height/2
        : -height/2,
      0
    );

    group.rotation.x=
      top
        ? -Math.PI/2
        : Math.PI/2;

    model.root.add(
      group
    );

    model.pieces.push({
      object:group,

      assembled:
        cloneTransform(
          group
        ),

      flat:{
        position:
          new THREE.Vector3(
            0,
            top
              ? height/2+radius
              : -height/2-radius,
            0
          ),

        quaternion:
          new THREE.Quaternion()
      },

      delay:.14
    });
  };

  addCap(true);
  addCap(false);

  centerFlatLayout(
    model,
    2.6
  );

  return model;
}


/* ========================= CONE ========================= */

function triangleTransform(
  localA,
  localB,
  localC,
  worldA,
  worldB,
  worldC
){
  const lx=localB
    .clone()
    .sub(localA)
    .normalize();

  const lz=localB
    .clone()
    .sub(localA)
    .cross(
      localC
        .clone()
        .sub(localA)
    )
    .normalize();

  const ly=lz
    .clone()
    .cross(lx)
    .normalize();

  const wx=worldB
    .clone()
    .sub(worldA)
    .normalize();

  const wz=worldB
    .clone()
    .sub(worldA)
    .cross(
      worldC
        .clone()
        .sub(worldA)
    )
    .normalize();

  const wy=wz
    .clone()
    .cross(wx)
    .normalize();

  const rotation=
    new THREE.Matrix4()
      .makeBasis(
        wx,
        wy,
        wz
      )
      .multiply(
        new THREE.Matrix4()
          .makeBasis(
            lx,
            ly,
            lz
          )
          .transpose()
      );

  const quaternion=
    new THREE.Quaternion()
      .setFromRotationMatrix(
        rotation
      );

  return {
    position:
      worldA
        .clone()
        .sub(
          localA
            .clone()
            .applyQuaternion(
              quaternion
            )
        ),

    quaternion
  };
}


function createCone(){
  const model=createModel({
    faces:true,
    edges:true,
    vertices:true
  });

  model.kind="cone";

  const radius=1.08;
  const height=2.3;
  const segments=256;

  const slant=
    Math.hypot(
      radius,
      height
    );

  const baseChord=
    2*
    radius*
    Math.sin(
      Math.PI/
      segments
    );

  const panelAngle=
    2*
    Math.asin(
      baseChord/
      (2*slant)
    );

  const totalAngle=
    panelAngle*
    segments;

  const apex=
    new THREE.Vector3(
      0,
      height/2,
      0
    );

  const baseY=
    -height/2;

  const A=
    new THREE.Vector3(
      0,
      0,
      0
    );

  const B=
    new THREE.Vector3(
      slant,
      0,
      0
    );

  const C=
    new THREE.Vector3(
      slant*
      Math.cos(
        panelAngle
      ),

      slant*
      Math.sin(
        panelAngle
      ),

      0
    );

  const start=
    Math.PI/2-
    totalAngle/2;

  for(let i=0;i<segments;i++){
    const angle0=
      i*
      Math.PI*2/
      segments;

    const angle1=
      (i+1)*
      Math.PI*2/
      segments;

    const worldB=
      new THREE.Vector3(
        radius*
        Math.cos(
          angle0
        ),

        baseY,

        radius*
        Math.sin(
          angle0
        )
      );

    const worldC=
      new THREE.Vector3(
        radius*
        Math.cos(
          angle1
        ),

        baseY,

        radius*
        Math.sin(
          angle1
        )
      );

    const piece=
      createFace(
        [
          A,
          B,
          C
        ],
        model,
        {
          edges:false,
          vertices:false
        }
      );

    const assembled=
      triangleTransform(
        A,
        B,
        C,
        apex,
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
      object:piece,

      assembled,

      flat:{
        position:
          new THREE.Vector3(),

        quaternion:
          new THREE.Quaternion()
            .setFromAxisAngle(
              new THREE.Vector3(
                0,
                0,
                1
              ),

              start+
              i*
              panelAngle
            )
      },

      delay:
        .18*
        i/
        (segments-1)
    });
  }


  const base=
    new THREE.Group();

  base.add(
    new THREE.Mesh(
      new THREE.CircleGeometry(
        radius,
        256
      ),
      model.materials.face
    )
  );

  const ring=
    new THREE.Mesh(
      new THREE.TorusGeometry(
        radius,
        .016,
        12,
        256
      ),
      model.materials.edge
    );

  ring.userData.kind=
    "round-edge";

  base.add(
    ring
  );

  model.edgeMeshes.push(
    ring
  );

  base.position.set(
    0,
    baseY,
    0
  );

  base.rotation.x=
    Math.PI/2;

  model.root.add(
    base
  );

  model.pieces.push({
    object:base,

    assembled:
      cloneTransform(
        base
      ),

    flat:{
      position:
        new THREE.Vector3(
          0,
          slant+
          radius+
          .03,
          0
        ),

      quaternion:
        new THREE.Quaternion()
    },

    delay:.14
  });


  const vertexGeo=
    new THREE.SphereGeometry(
      .069,
      16,
      10
    );

  const vertex=
    new THREE.Mesh(
      vertexGeo,
      model.materials.vertex
    );

  const vertexGroup=
    new THREE.Group();

  model.extraGeometries.push(
    vertexGeo
  );

  vertex.visible=false;

  vertexGroup.add(
    vertex
  );

  vertexGroup.position.copy(
    apex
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

    flat:{
      position:
        new THREE.Vector3(
          0,
          0,
          .03
        ),

      quaternion:
        new THREE.Quaternion()
    },

    delay:0
  });

  centerFlatLayout(
    model,
    2.05
  );

  return model;
}


/* ========================= ESFERA ========================= */

function createSphere(){
  const model=createModel({
    faces:true,
    edges:false,
    vertices:false
  });

  model.canUnfold=false;
  model.kind="sphere";

  model.root.add(
    new THREE.Mesh(
      new THREE.SphereGeometry(
        1.32,
        128,
        64
      ),
      model.materials.face
    )
  );

  return model;
}


/* ========================= CONSTRUTOR ========================= */

function buildSolid(id){
  switch(id){
    case "cube":
      return createBoxModel(
        2.1,
        2.1,
        2.1
      );

    case "cuboid":
      return createBoxModel(
        2.55,
        1.75,
        1.95
      );

    case "triPrism":
      return createPrismModel(
        3,
        1.18,
        2.35
      );

    case "pentPrism":
      return createPrismModel(
        5,
        1.1,
        2.35
      );

    case "hexPrism":
      return createPrismModel(
        6,
        1.06,
        2.35
      );

    case "tetrahedron":
      return createPlatonicModel(
        id,
        new THREE.TetrahedronGeometry(
          1.55,
          0
        )
      );

    case "squarePyramid":
      return createPyramidModel(
        4,
        1.27,
        2.35
      );

    case "pentPyramid":
      return createPyramidModel(
        5,
        1.21,
        2.35
      );

    case "hexPyramid":
      return createPyramidModel(
        6,
        1.16,
        2.35
      );

    case "octahedron":
      return createPlatonicModel(
        id,
        new THREE.OctahedronGeometry(
          1.52,
          0
        )
      );

    case "dodecahedron":
      return createPlatonicModel(
        id,
        new THREE.DodecahedronGeometry(
          1.4,
          0
        )
      );

    case "icosahedron":
      return createPlatonicModel(
        id,
        new THREE.IcosahedronGeometry(
          1.46,
          0
        )
      );

    case "cylinder":
      return createCylinder();

    case "cone":
      return createCone();

    case "sphere":
      return createSphere();

    default:
      return createBoxModel(
        2.1,
        2.1,
        2.1
      );
  }
}


/* ========================= INTERFACE ========================= */

let currentSolid=SOLIDS[0];
let model=null;
let animating=false;

const highlight={
  faces:false,
  edges:false,
  vertices:false
};


SOLIDS.forEach(solid=>{
  const button=document.createElement(
    "button"
  );

  button.className=
    "solid-button";

  button.dataset.id=
    solid.id;

  button.innerHTML=
    `<span>${solid.name}</span>`;

  button.addEventListener(
    "click",
    ()=>switchSolid(
      solid
    )
  );

  solidList.appendChild(
    button
  );
});


function updateMenu(){
  document
    .querySelectorAll(
      ".solid-button"
    )
    .forEach(button=>{
      button.classList.toggle(
        "active",
        button.dataset.id===
        currentSolid.id
      );
    });
}


function updateButtons(){
  if(!model)return;

  if(
    !model.capabilities.faces
  ){
    highlight.faces=false;
  }

  if(
    !model.capabilities.edges
  ){
    highlight.edges=false;
  }

  if(
    !model.capabilities.vertices
  ){
    highlight.vertices=false;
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
    !highlight.faces &&
    !highlight.edges &&
    !highlight.vertices
  );

  monoBtn.disabled=
    animating;

  facesBtn.disabled=
    animating ||
    !model.capabilities.faces;

  edgesBtn.disabled=
    animating ||
    !model.capabilities.edges;

  verticesBtn.disabled=
    animating ||
    !model.capabilities.vertices;

  unfoldBtn.disabled=
    animating ||
    !model.canUnfold;

  resetBtn.disabled=
    animating;
}


async function switchSolid(solid){
  if(animating)return;

  currentSolid=solid;
  solidTitle.textContent=
    solid.name;

  if(model){
    scene.remove(
      model.root
    );

    model.dispose();
  }

  model=buildSolid(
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

  model.root.quaternion.identity();

  model.root.scale.setScalar(
    model.assembledScale
  );

  model.updateAppearance(
    highlight
  );

  updateMenu();
  updateButtons();

  unfoldBtn.textContent=
    "↔ Planificar";

  status.textContent=
    solid.id==="sphere"
      ? "A esfera não possui planificação exata"
      : model.canUnfold
        ? "Forma montada"
        : "Não foi possível calcular esta planificação";

  controls.enableRotate=true;

  await animateCamera(
    CAMERA_NORMAL,
    430
  );
}


monoBtn.addEventListener(
  "click",
  ()=>{
    highlight.faces=false;
    highlight.edges=false;
    highlight.vertices=false;

    updateButtons();
  }
);


facesBtn.addEventListener(
  "click",
  ()=>{
    if(
      !facesBtn.disabled
    ){
      highlight.faces=
        !highlight.faces;

      updateButtons();
    }
  }
);


edgesBtn.addEventListener(
  "click",
  ()=>{
    if(
      !edgesBtn.disabled
    ){
      highlight.edges=
        !highlight.edges;

      updateButtons();
    }
  }
);


verticesBtn.addEventListener(
  "click",
  ()=>{
    if(
      !verticesBtn.disabled
    ){
      highlight.vertices=
        !highlight.vertices;

      updateButtons();
    }
  }
);


/* ========================= ANIMAÇÕES ========================= */

const ease=t=>
  t<.5
    ? 4*t*t*t
    : 1-
      Math.pow(
        -2*t+2,
        3
      )/2;


const clamp01=value=>
  Math.max(
    0,
    Math.min(
      1,
      value
    )
  );


function animateCamera(
  destination,
  duration=700
){
  const start=
    camera.position.clone();

  const startTarget=
    controls.target.clone();

  const endTarget=
    new THREE.Vector3();

  const begin=
    performance.now();


  return new Promise(
    resolve=>{
      function frame(now){
        const raw=
          Math.min(
            1,
            (now-begin)/
            duration
          );

        const t=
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

        if(raw<1){
          requestAnimationFrame(
            frame
          );
        }

        else{
          resolve();
        }
      }

      requestAnimationFrame(
        frame
      );
    }
  );
}


async function unfold(opening){
  if(
    !model ||
    !model.canUnfold ||
    !model.pieces.length ||
    animating
  ){
    return;
  }

  animating=true;

  controls.enabled=false;

  updateButtons();

  status.textContent=
    opening
      ? "Abrindo a planificação…"
      : "Montando a forma…";


  const starts=
    model.pieces.map(
      piece=>
        cloneTransform(
          piece.object
        )
    );

  const targets=
    model.pieces.map(
      piece=>
        opening
          ? piece.flat
          : piece.assembled
    );

  const startScale=
    model.root.scale.x;

  const targetScale=
    opening
      ? model.flatScale
      : model.assembledScale;

  const maxDelay=
    Math.max(
      ...model.pieces.map(
        piece=>
          piece.delay||0
      ),
      0
    );

  const begin=
    performance.now();

  const duration=
    model.kind==="polyhedron"
      ? 1500
      : 1700;


  const shapeAnimation=
    new Promise(
      resolve=>{
        function frame(now){
          const global=
            Math.min(
              1,
              (now-begin)/
              duration
            );

          model.pieces.forEach(
            (piece,index)=>{
              const original=
                piece.delay||0;

              const delay=
                opening
                  ? original
                  : Math.max(
                      0,
                      maxDelay-
                      original
                    )*.78;

              const local=
                clamp01(
                  (
                    global-
                    delay
                  )/
                  Math.max(
                    .001,
                    1-maxDelay
                  )
                );

              const t=
                ease(local);

              piece.object.position
                .lerpVectors(
                  starts[index].position,
                  targets[index].position,
                  t
                );

              piece.object.quaternion
                .slerpQuaternions(
                  starts[index].quaternion,
                  targets[index].quaternion,
                  t
                );

              if(
                local>0 &&
                local<1
              ){
                piece.object.position.z+=
                  Math.sin(
                    Math.PI*
                    local
                  )*.1;
              }
            }
          );

          model.root.scale.setScalar(
            THREE.MathUtils.lerp(
              startScale,
              targetScale,
              ease(global)
            )
          );

          if(global<1){
            requestAnimationFrame(
              frame
            );
          }

          else{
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
        ? CAMERA_FLAT
        : CAMERA_NORMAL,
      1050
    )
  ]);

  model.unfolded=
    opening;

  animating=false;

  controls.enabled=true;

  controls.enableRotate=
    !opening;

  unfoldBtn.textContent=
    opening
      ? "↘ Montar"
      : "↔ Planificar";

  status.textContent=
    opening
      ? "Planificação aberta"
      : "Forma montada";

  updateButtons();
}


unfoldBtn.addEventListener(
  "click",
  ()=>unfold(
    !model.unfolded
  )
);


resetBtn.addEventListener(
  "click",
  async ()=>{
    if(
      animating ||
      !model
    ){
      return;
    }

    controls.enabled=false;

    await animateCamera(
      model.unfolded
        ? CAMERA_FLAT
        : CAMERA_NORMAL,
      550
    );

    controls.enabled=true;

    controls.enableRotate=
      !model.unfolded;
  }
);


/* ========================= TELA CHEIA ========================= */

const fullscreenActive=()=>
  Boolean(
    document.fullscreenElement
  )
  ||
  document.body
    .classList
    .contains(
      "fullscreen-fallback"
    );


function syncFullscreen(){
  const active=
    fullscreenActive();

  document.body
    .classList
    .toggle(
      "fullscreen-mode",
      active
    );

  fullscreenBtn.textContent=
    active
      ? "⤢"
      : "⛶";

  setTimeout(
    resize,
    100
  );
}


fullscreenBtn.addEventListener(
  "click",
  async ()=>{
    if(
      fullscreenActive()
    ){
      if(
        document.fullscreenElement
      ){
        try{
          await document
            .exitFullscreen();
        }

        catch{}
      }

      document.body
        .classList
        .remove(
          "fullscreen-fallback"
        );

      syncFullscreen();

      return;
    }

    try{
      await document
        .documentElement
        .requestFullscreen();
    }

    catch{
      document.body
        .classList
        .add(
          "fullscreen-fallback"
        );

      syncFullscreen();
    }
  }
);


document.addEventListener(
  "fullscreenchange",
  syncFullscreen
);


document.addEventListener(
  "keydown",
  event=>{
    if(
      event.key==="Escape" &&
      document.body
        .classList
        .contains(
          "fullscreen-fallback"
        )
    ){
      document.body
        .classList
        .remove(
          "fullscreen-fallback"
        );

      syncFullscreen();
    }
  }
);


canvas.addEventListener(
  "pointerdown",
  ()=>{
    mouseHint
      .classList
      .add(
        "hide"
      );
  },
  {
    once:true
  }
);


/* ========================= RESIZE / LOOP ========================= */

function resize(){
  const rect=
    canvas
      .parentElement
      .getBoundingClientRect();

  if(
    rect.width<=0 ||
    rect.height<=0
  ){
    return;
  }

  renderer.setSize(
    rect.width,
    rect.height,
    false
  );

  camera.aspect=
    rect.width/
    rect.height;

  camera.updateProjectionMatrix();
}


window.addEventListener(
  "resize",
  resize
);


new ResizeObserver(
  resize
).observe(
  canvas.parentElement
);


function render(){
  requestAnimationFrame(
    render
  );

  controls.update();

  renderer.render(
    scene,
    camera
  );
}


switchSolid(
  SOLIDS[0]
);

resize();

render();
