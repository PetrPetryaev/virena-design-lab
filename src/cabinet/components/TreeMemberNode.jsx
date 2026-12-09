import React from 'react';
import MemberAvatar from './MemberAvatar.jsx';

export default function TreeMemberNode({cell,Shared,title,subtitle,tooltip=title,showAvatar=true,photo,label,pressed,disabled,onClick,onContextMenu,children}){
 return <button type="button" className="genealogy-member mini-member" onClick={onClick} onContextMenu={onContextMenu}
  aria-label={label} aria-pressed={pressed} disabled={disabled} title={tooltip}>
  {showAvatar&&<MemberAvatar cell={cell} photo={photo} Shared={Shared} size={36}/>}
  <span className="mini-identity"><strong>{title}</strong><span>{subtitle}</span>{children&&<span className="mini-member-meta">{children}</span>}</span>
 </button>;
}
