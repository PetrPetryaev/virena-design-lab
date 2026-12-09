import React from 'react';
import './status-chip.css';

export default function StatusChip({tone='Success',children,className='',sourceId,hiddenFromReader}){
 return <span data-ui="Status" data-component={sourceId} data-tone={tone} className={`ds-status-chip ${className}`.trim()} aria-hidden={hiddenFromReader}>{children}</span>;
}
