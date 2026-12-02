import React,{useRef,useState} from 'react';
import CabinetButton from './CabinetButton.jsx';
import './profile.css';

export function MultilineField({label,value,onChange,placeholder,rows=4,required=false}){
 return <label className="profile-request-comment"><span>{label}{required&&<span aria-hidden="true"> *</span>}</span><textarea {...{value,placeholder,rows,required}} onChange={event=>onChange(event.target.value)}/></label>;
}

export function FileUpload({Shared,db,files,onAdd,onRemove,accept,description,groupLabel,buttonLabel,inputLabel,dropLabel,describeRemove=false,multiple=true,inputId,errorId}){
 const input=useRef(null);
 const [dragging,setDragging]=useState(false);
 const add=list=>{if(list?.length)onAdd(list);};
 return <div className="profile-request-files">
  {description&&<p>{description}</p>}
  <div className="profile-request-dropzone" role="group" aria-label={groupLabel} aria-describedby={errorId} data-dragging={dragging||undefined}
   onDragOver={event=>{event.preventDefault();if(event.dataTransfer.types.includes('Files')){event.dataTransfer.dropEffect='copy';setDragging(true);}}}
   onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDragging(false);}}
   onDrop={event=>{event.preventDefault();setDragging(false);add(event.dataTransfer.files);}}>
   <span>{dropLabel}</span>
   <CabinetButton {...{Shared,db}} size="48" label={buttonLabel} onClick={()=>input.current?.click()}/>
   <input ref={input} id={inputId} className="profile-visually-hidden" type="file" {...{accept,multiple}} aria-label={inputLabel} aria-invalid={Boolean(errorId)} aria-describedby={errorId} tabIndex={-1}
    onChange={event=>{add(event.target.files);event.currentTarget.value='';}}/>
  </div>
  {files.length>0&&<ul className="profile-request-file-list">{files.map((file,index)=><li key={`${file.name}-${file.lastModified}-${index}`}><span>{file.name}</span><CabinetButton {...{Shared,db}} size="48" label="Убрать" ariaLabel={describeRemove?`Удалить ${file.name}`:undefined} onClick={()=>onRemove(index)}/></li>)}</ul>}
 </div>;
}
