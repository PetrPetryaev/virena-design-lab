import React from 'react';
import EmptyIllustration from '../cabinet/components/EmptyIllustration.jsx';

export default function EmptyState({
  as: Container = 'div', titleAs: Title = 'h2', title, headingProps, description, illustration, children, ...props
}) {
  return <Container {...props}>
    {illustration && <EmptyIllustration kind={illustration}/>}
    <Title {...headingProps}>{title}</Title>
    {description !== undefined && <p>{description}</p>}
    {children}
  </Container>;
}
