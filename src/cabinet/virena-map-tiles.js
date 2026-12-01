import L from 'leaflet';
import './virena-map-tiles.css';

// OSM raster tiles are quantized independently. Match nearby ramp shades as well
// as exact fills so antialiasing does not leave pink fringes along paths.
const ramps = [
 // Land, buildings, outlines and paved courtyards
 ['f2efe9','f9f7f6'], ['eeece7','f9f7f6'], ['e0dfdf','f9f7f6'],
 ['d9d0c9','e7dfda'], ['d1c6bd','e4dcd7'], ['c3b5aa','d8d1cd'],
 ['f3dad9','f4f0ed'], ['e4d3d2','ebe5e1'],
 // Footpaths and their lighter edge pixels
 ['fa8072','d3d6dc'], ['fa9588','dcdee2'], ['fcafa5','e3e4e7'],
 ['f98a7d','d6d9de'], ['f79d92','dddfe3'], ['f7a49a','dfe1e4'],
 ['e9ada5','d4d8d7'], ['f7bbb4','e7e7e8'], ['e9bbb4','dddfdd'],
 ['fcc8c2','ecebed'], ['ffe0dc','f3f1f0'],
 // Water and vegetation
 ['aad3df','94d4fa'], ['add19e','cdecb2'], ['c8d7ab','d6edbe'],
 ['cdebb0','dcf2c9'], ['cae0a3','d9efc3'], ['c7f1a3','d4edbe'],
 ['cfeca8','dcf2c9'], ['eef0d5','ebf8e0'], ['c8f9cc','dcf2c9'],
 // Major roads and casings. Local streets retain their white fill.
 ['e892a2','c0c7d5'], ['dc2a67','aeb7c8'], ['f9b29c','c0c7d5'],
 ['fcd6a4','c0c7d5'], ['f7fabf','cdd3de'], ['c7c7b4','c3c9d3'],
 ['bbd9f6','dbe8f2'], ['d6d1e6','e1dfea']
].map(([from,to]) => [parseInt(from,16),parseInt(to,16)]);

function streetColor(color) {
 const r=color>>16, g=(color>>8)&255, b=color&255;
 let closest=color, distance=120;
 for(const [source,target] of ramps){
  const dr=r-(source>>16), dg=g-((source>>8)&255), db=b-(source&255);
  const delta=dr*dr+dg*dg+db*db;
  if(delta<distance){distance=delta; closest=target;}
 }
 return closest;
}

class VirenaTileLayer extends L.TileLayer {
 createTile(coords,done){
  const canvas=document.createElement('canvas');
  const image=new Image();
  image.crossOrigin='anonymous';
  image.onload=()=>{
   canvas.width=image.naturalWidth;
   canvas.height=image.naturalHeight;
   const ctx=canvas.getContext('2d');
   try{
    ctx.drawImage(image,0,0);
    const pixels=ctx.getImageData(0,0,canvas.width,canvas.height);
    const data=pixels.data;
    const palette=new Map();
    for(let i=0;i<data.length;i+=4){
     const original=(data[i]<<16)|(data[i+1]<<8)|data[i+2];
     if(!palette.has(original))palette.set(original,streetColor(original));
     const color=palette.get(original);
     data[i]=color>>16;data[i+1]=(color>>8)&255;data[i+2]=color&255;
    }
    ctx.putImageData(pixels,0,0);
    done(null,canvas);
   }catch(error){done(error,canvas);}
  };
  image.onerror=()=>done(new Error('Map tile unavailable'),canvas);
  image.src=this.getTileUrl(coords);
  return canvas;
 }
}

export function virenaStreetLayer() {
 return new VirenaTileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
  className:'virena-street-tiles', maxZoom:19, attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
 });
}
