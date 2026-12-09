import React from 'react';
import {activityLabel} from './genealogyData.js';
import frozenIcon from '../../assets/tree-icons/snowflake-linear.svg?raw';

const stateIcons={partner:'bolt-linear',registered:'clock-circle-linear',grace:'clock-circle-linear',blocked:'shield-keyhole-bold',inactive:'user-cross-linear',deactivated:'user-cross-linear',client:'user-id-linear',inheritance:'notebook-2-linear'};
export default function TreeMemberState({cell,Shared}){
 const icon=stateIcons[cell.state];
 return <span className={`tree-member-state state-${cell.state}`}>
  {icon&&<span className="tree-state-icon" aria-hidden="true"><Shared.Icon name={icon}/></span>}
  {cell.state==='frozen'&&<span className="tree-state-icon" aria-hidden="true" dangerouslySetInnerHTML={{__html:frozenIcon.replaceAll('"black"','"currentColor"')}}/>}
  <span>{activityLabel(cell)}</span>
 </span>;
}
