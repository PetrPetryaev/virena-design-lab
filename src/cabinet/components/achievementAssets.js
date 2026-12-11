// Figma-generated originals and provenance: src/assets/awards/provenance.json.
import start from '../../assets/awards/package-start-shield.png';
import standard from '../../assets/awards/package-standard-shield.png';
import pro from '../../assets/awards/package-pro-shield.png';
import vip from '../../assets/awards/package-vip-shield.png';
import supervip from '../../assets/awards/package-supervip-shield.png';
import newcomer from '../../assets/awards/state-newcomer.jpg';
import client from '../../assets/awards/state-client.jpg';
import frozen from '../../assets/awards/state-frozen.jpg';
export const packageBadges={
 'package-start':{image:start,color:'#258b98'},
 'package-standard':{image:standard,color:'#18846c'},
 'package-master':{image:null,color:'#18846c'},
 'package-pro':{image:pro,color:'#2469ba'},
 'package-vip':{image:vip,color:'#914779'},
 supervip:{image:supervip,color:'#51487f'},
};
export const packageImages=Object.values(packageBadges).map(({image})=>image);
export const stateImages={newcomer,client,frozen};
