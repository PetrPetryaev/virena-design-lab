import React,{useRef} from 'react';
import CabinetButton from './CabinetButton.jsx';
import './profile.css';

export function MultilineField({label,value,onChange,placeholder,rows=4,required=false}){
 return <label className="profile-request-comment"><span>{label}{required&&<span aria-hidden="true"> *</span>}</span><textarea {...{value,placeholder,rows,required}} onChange={event=>onChange(event.target.value)}/></label>;
}

export function FileUpload({Shared,db,files,onAdd,onRemove,accept,description,groupLabel,buttonLabel,inputLabel,dropLabel,describeRemove=false}){
 const input=useRef(null);
 return <div className="profile-request-files"><p>{description}</p><div className="profile-request-dropzone" role="group" aria-label={groupLabel} onDragOver={event=>{event.preventDefault();event.dataTransfer.dropEffect='copy';}} onDrop={event=>{event.preventDefault();onAdd(event.dataTransfer.files);}}><span>{dropLabel}</span><CabinetButton {...{Shared,db}} size="48" label={buttonLabel} onClick={()=>input.current?.click()}/><input ref={input} className="profile-visually-hidden" type="file" {...{accept}} multiple aria-label={inputLabel} tabIndex={-1} onChange={event=>{onAdd(event.target.files);event.currentTarget.value='';}}/></div>{files.length>0&&<ul className="profile-request-file-list">{files.map((file,index)=><li key={`${file.name}-${file.lastModified}-${index}`}><span>{file.name}</span><CabinetButton {...{Shared,db}} size="48" label="Убрать" ariaLabel={describeRemove?`Удалить ${file.name}`:undefined} onClick={()=>onRemove(index)}/></li>)}</ul>}</div>;
}
