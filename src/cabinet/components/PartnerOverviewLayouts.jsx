import React from 'react';
import './partner-overview-layouts.css';

export default function PartnerOverviewLayouts({
  layout, identity, rank, sponsor, wallet, packageCard, binary, team, feed, upcoming, banner, invite, attentionCard, teamBrief, rankBrief, roleContent, roleNotice,
}) {
  const teamFirst = layout === 'team';

  const finances = (
    <section id="partner-overview-finances" className="pd-layout-finances" aria-label="Финансы и пакет" tabIndex={-1}>
      {wallet}
      {packageCard}
    </section>
  );
  const teamMetrics = (
    <div className="pd-layout-team-metrics">
      {binary}
      {team}
    </div>
  );

  if(roleContent)return (
    <div className="pd-layout pd-desk pd-role-layout" data-layout="desk">
      {roleNotice}
      <section className="pd-member-summary" aria-label="Карточка участника">
        <div className="pd-layout-person">{identity}</div>
        <div className="pd-brief-strip pd-role-brief"><div className="pd-sponsor-cell">{sponsor}</div></div>
      </section>
      {roleContent}
    </div>
  );
  if(!teamFirst)return (
    <div className="pd-layout pd-desk" data-layout="desk">
      <section className="pd-member-summary" aria-label="Карточка партнёра">
        <div className="pd-layout-person">{identity}{invite}</div>
        <div className="pd-brief-strip">{teamBrief}{rankBrief}<div className="pd-sponsor-cell">{sponsor}</div></div>
      </section>
      <div id="partner-overview-finances">{wallet}</div>
      <div className="pd-desk-row pd-summary-row">{binary}{packageCard}</div>
      <div className="pd-desk-row">{attentionCard}{feed}</div>
    </div>
  );
  return (
    <div className="pd-layout" data-layout={layout}>
      <div className="pd-layout-person">
        {identity}
        {rank}
        {sponsor}
      </div>
      <section className="pd-layout-work" aria-labelledby="partner-overview-team">
        <div className="pd-layout-heading"><h2 id="partner-overview-team">Структура и команда</h2>
          <div className="pd-layout-actions"><a className="pd-text-link" href="#partner-overview-finances">Финансы и пакет</a>{invite}</div>
        </div>
        <div className="pd-layout-work-grid">{teamMetrics}<div className="pd-layout-stack">{feed}{upcoming}</div></div>
      </section>
      {finances}
      <div className="pd-layout-banner">{banner}</div>
    </div>
  );
}
