import React from 'react';
import './catalog-play-mark.css';

export default function CatalogPlayMark({Shared}) {
  return <span className="catalog-play-mark" aria-hidden="true"><Shared.Icon name="play-linear"/></span>;
}
