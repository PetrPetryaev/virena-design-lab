import React from 'react';
import arrow from '../assets/navigation/alt-arrow-right-linear.svg?raw';
import './disclosure.css';

const glyph = arrow.replace('stroke="black"', 'stroke="currentColor" vector-effect="non-scaling-stroke"');

export default function DisclosureChevron() {
 return <span className="ds-disclosure-chevron" aria-hidden="true" dangerouslySetInnerHTML={{__html:glyph}}/>;
}
