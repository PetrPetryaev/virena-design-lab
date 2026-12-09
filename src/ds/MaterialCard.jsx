import React from 'react';

export default function MaterialCard({
  as: Container = 'article', className, contentClassName, before, after, children, ...props
}) {
  return <Container className={`material-card${className ? ` ${className}` : ''}${contentClassName ? '' : ' material-card-content'}`} {...props}>
    {before}
    {contentClassName
      ? <div className={`material-card-content ${contentClassName}`}>{children}</div>
      : children}
    {after}
  </Container>;
}
