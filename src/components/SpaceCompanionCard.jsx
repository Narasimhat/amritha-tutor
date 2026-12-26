import React from 'react';
import {
  SPACE_COMPANIONS,
  STAR_MAP_PLANETS,
  computeBadges,
  computeDailyProgress,
  getActiveCompanion
} from '../engine/gamification.js';

export default function SpaceCompanionCard({ profile, onSelectCompanion }) {
  const stars = profile?.totalStars || 0;
  const daily = computeDailyProgress(profile);
  const badges = computeBadges(profile);
  const activeCompanion = getActiveCompanion(profile);
  const nextCompanion = SPACE_COMPANIONS.find((c) => stars < c.cost);
  const dailyPct = Math.min(100, Math.round((daily.todayCount / daily.dailyGoal) * 100));

  return (
    <div className="card companion-card">
      <div className="companion-top">
        <div className="companion-hero">
          <div className="companion-avatar" aria-hidden="true">{activeCompanion.emoji}</div>
          <div>
            <div className="meta-badges">
              <strong>{activeCompanion.name}</strong>
              {daily.dayStreak > 0 && <span className="pill streak-pill">🔥 {daily.dayStreak}-day streak</span>}
            </div>
            <p className="muted small" style={{ margin: '2px 0 0' }}>{activeCompanion.tagline}</p>
            {nextCompanion && (
              <p className="muted small" style={{ margin: '2px 0 0' }}>
                Next buddy: {nextCompanion.emoji} {nextCompanion.name} ({nextCompanion.cost - stars} more ⭐)
              </p>
            )}
          </div>
        </div>

        <div className="daily-mission-box">
          <div className="meta-row">
            <strong>🎯 Daily Mini-Mission</strong>
            <span>{daily.todayCount}/{daily.dailyGoal} quests {daily.goalMet ? '✅' : ''}</span>
          </div>
          <div className="progress-track" style={{ marginTop: 6 }}>
            <div
              className="progress-fill"
              style={{ width: `${dailyPct}%`, background: daily.goalMet ? '#10b981' : '#6366f1' }}
            />
          </div>
        </div>
      </div>

      <div className="companion-picker" role="group" aria-label="Space Companions">
        {SPACE_COMPANIONS.map((c) => {
          const unlocked = stars >= c.cost;
          const isSelected = activeCompanion.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              disabled={!unlocked}
              className={`companion-chip ${isSelected ? 'active' : ''} ${!unlocked ? 'locked' : ''}`}
              onClick={() => unlocked && onSelectCompanion?.(c.id)}
              title={unlocked ? `${c.name}: ${c.tagline}` : `Unlock at ${c.cost} stars`}
            >
              <span>{unlocked ? c.emoji : '🔒'}</span>
              <span>{c.name}</span>
              {!unlocked && <span className="small muted">{c.cost}⭐</span>}
            </button>
          );
        })}
      </div>

      <div className="star-map-row" aria-label="Cosmic Star Map">
        {STAR_MAP_PLANETS.map((planet) => {
          const reached = stars >= planet.minStars;
          return (
            <div
              key={planet.id}
              className={`planet-stop ${reached ? 'reached' : ''}`}
              title={`${planet.name} (${planet.minStars}⭐)`}
            >
              <span className="planet-emoji">{planet.emoji}</span>
              <span className="small">{planet.name}</span>
            </div>
          );
        })}
      </div>

      <div className="badges-row" aria-label="Achievement Badges">
        {badges.map((b) => (
          <div
            key={b.id}
            className={`badge-chip ${b.earned ? 'earned' : 'locked'}`}
            title={b.desc}
          >
            <span>{b.emoji}</span>
            <span>{b.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
