import {useCallback,useRef} from 'react';

export default function useMotionDismiss(ref,onClose){
 const latest=useRef(onClose);
 latest.current=onClose;
 return useCallback(()=>{
  const dialog=ref.current;
  if(!dialog?.open||dialog.dataset.closing)return;
  dialog.dataset.closing='true';
  const transitions=dialog.getAnimations().filter(animation=>animation instanceof CSSTransition);
  const finish=()=>{
   if(ref.current!==dialog||!dialog.open)return;
   // A caller may keep the dialog open while an operation is pending.
   delete dialog.dataset.closing;
   latest.current();
  };
  if(!transitions.length){finish();return;}
  Promise.allSettled(transitions.map(animation=>animation.finished)).then(finish);
 },[ref]);
}
