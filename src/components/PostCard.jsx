import { useState } from 'react'
import { T, timeAgo } from '../lib/tokens'
import Avatar from './Avatar'
import { useAuth } from '../context/AuthContext'

export default function PostCard({
  post, prayed, prayCount, commentCount,
  onPrayToggle, onCommentClick, onAnsweredToggle,
  onEdit, onDelete,
}) {
  const { user } = useAuth()
  const isOwn = post.user_id === user?.id
  const [showMenu, setShowMenu] = useState(false)

  return (
    <div style={{
      background: T.white,
      borderRadius: T.r.card,
      padding: '16px',
      boxShadow: T.shadow.card,
      border: `1px solid ${T.divider}`,
    }}>
      {/* Author row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
        <Avatar name={post.profiles?.name} photoUrl={post.profiles?.photo_url} size={36} />
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 600, color: T.primary }}>{post.profiles?.name ?? '알 수 없음'}</div>
          <div style={{ fontSize: 12, color: T.tertiary }}>{timeAgo(post.created_at)}</div>
        </div>

        {post.answered && (
          <span style={{
            fontSize: 11, fontWeight: 700, color: T.green,
            background: T.greenLight, padding: '3px 8px', borderRadius: 20,
          }}>✅ 기도응답</span>
        )}

        {/* 본인 게시물 메뉴 */}
        {isOwn && (
          <div style={{ position: 'relative' }}>
            {showMenu && (
              <div
                onClick={() => setShowMenu(false)}
                style={{ position: 'fixed', inset: 0, zIndex: 9 }}
              />
            )}
            <button
              onClick={() => setShowMenu(m => !m)}
              style={{
                fontSize: 20, color: T.tertiary, padding: '2px 6px',
                lineHeight: 1, letterSpacing: 1, position: 'relative', zIndex: 10,
              }}
            >
              ···
            </button>
            {showMenu && (
              <div style={{
                position: 'absolute', top: '100%', right: 0, marginTop: 4,
                background: T.white, borderRadius: 10,
                boxShadow: '0 4px 20px rgba(0,0,0,0.14)',
                border: `1px solid ${T.divider}`,
                zIndex: 10, overflow: 'hidden', minWidth: 100,
              }}>
                <MenuItem
                  label="✏️  수정"
                  color={T.primary}
                  onClick={() => { setShowMenu(false); onEdit?.() }}
                  border
                />
                <MenuItem
                  label="🗑️  삭제"
                  color={T.red}
                  onClick={() => { setShowMenu(false); onDelete?.() }}
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Content */}
      <p style={{ fontSize: 15, color: T.primary, lineHeight: 1.65, marginBottom: 12, whiteSpace: 'pre-wrap' }}>
        {post.content}
      </p>

      {/* Tags — bible_chapters는 본인 게시물에만 표시 */}
      {isOwn && post.bible_chapters > 0 && (
        <div style={{ marginBottom: 12 }}>
          <span style={{
            fontSize: 12, color: T.blue,
            background: T.blueLight, padding: '3px 8px',
            borderRadius: 20, fontWeight: 600,
          }}>
            📖 {post.bible_chapters}장 읽음
          </span>
        </div>
      )}

      {/* Divider */}
      <div style={{ height: 1, background: T.divider, marginBottom: 10 }} />

      {/* Actions */}
      <div style={{ display: 'flex', gap: 4 }}>
        <ActionBtn
          onClick={onPrayToggle}
          active={prayed}
          activeColor={T.blue}
          activeBg={T.blueLight}
          icon="🙏"
          label={`기도${prayCount > 0 ? ` ${prayCount}` : ''}`}
        />
        <ActionBtn
          onClick={onCommentClick}
          icon="💬"
          label={`댓글${commentCount > 0 ? ` ${commentCount}` : ''}`}
        />
        {isOwn && (
          <ActionBtn
            onClick={onAnsweredToggle}
            active={post.answered}
            activeColor={T.green}
            activeBg={T.greenLight}
            icon="✅"
            label={post.answered ? '응답됨' : '기도 응답'}
          />
        )}
      </div>
    </div>
  )
}

function MenuItem({ label, color, onClick, border }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'block', width: '100%', padding: '12px 16px',
        textAlign: 'left', fontSize: 14, color,
        borderBottom: border ? `1px solid ${T.divider}` : 'none',
        background: 'none',
      }}
    >
      {label}
    </button>
  )
}

function ActionBtn({ onClick, icon, label, active, activeColor, activeBg }) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'flex', alignItems: 'center', gap: 4,
        padding: '6px 10px', borderRadius: 8,
        background: active ? activeBg : 'transparent',
        color: active ? activeColor : T.secondary,
        fontSize: 13, fontWeight: active ? 600 : 400,
        transition: 'all 0.15s',
      }}
    >
      <span style={{ fontSize: 15 }}>{icon}</span>
      <span>{label}</span>
    </button>
  )
}
