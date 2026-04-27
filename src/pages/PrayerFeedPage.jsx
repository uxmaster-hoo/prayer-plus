import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { T } from '../lib/tokens'
import PostCard from '../components/PostCard'
import CommentSheet from '../components/CommentSheet'
import NewPostSheet from '../components/NewPostSheet'
import Sheet from '../components/Sheet'

export default function PrayerFeedPage() {
  const { user, cell } = useAuth()
  const [posts, setPosts] = useState([])
  const [prayedIds, setPrayedIds] = useState(new Set())
  const [commentCounts, setCommentCounts] = useState({})
  const [prayerCounts, setPrayerCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [showNew, setShowNew] = useState(false)
  const [editingPost, setEditingPost] = useState(null)
  const [deletingPost, setDeletingPost] = useState(null)
  const [deleteLoading, setDeleteLoading] = useState(false)
  const [activeComment, setActiveComment] = useState(null)

  const fetchFeed = useCallback(async () => {
    if (!cell) return
    setLoading(true)

    const { data: postData } = await supabase
      .from('posts')
      .select('*, profiles:user_id(name, photo_url)')
      .eq('cell_id', cell.id)
      .eq('is_bible_record', false)   // 말씀 기록 관리 자동 생성 post 제외
      .order('created_at', { ascending: false })

    const postIds = (postData ?? []).map(p => p.id)
    setPosts(postData ?? [])

    if (postIds.length === 0) { setLoading(false); return }

    const [{ data: prayData }, { data: allPrayers }, { data: allComments }] = await Promise.all([
      supabase.from('prayers').select('post_id').eq('user_id', user.id).in('post_id', postIds),
      supabase.from('prayers').select('post_id').in('post_id', postIds),
      supabase.from('comments').select('post_id').in('post_id', postIds),
    ])

    setPrayedIds(new Set((prayData ?? []).map(p => p.post_id)))

    const pCounts = {}
    ;(allPrayers ?? []).forEach(p => { pCounts[p.post_id] = (pCounts[p.post_id] ?? 0) + 1 })
    setPrayerCounts(pCounts)

    const cCounts = {}
    ;(allComments ?? []).forEach(c => { cCounts[c.post_id] = (cCounts[c.post_id] ?? 0) + 1 })
    setCommentCounts(cCounts)

    setLoading(false)
  }, [cell, user])

  useEffect(() => { fetchFeed() }, [fetchFeed])

  const togglePray = async (postId) => {
    const already = prayedIds.has(postId)
    setPrayedIds(prev => { const s = new Set(prev); already ? s.delete(postId) : s.add(postId); return s })
    setPrayerCounts(prev => ({ ...prev, [postId]: Math.max(0, (prev[postId] ?? 0) + (already ? -1 : 1)) }))
    if (already) {
      await supabase.from('prayers').delete().eq('post_id', postId).eq('user_id', user.id)
    } else {
      await supabase.from('prayers').insert({ post_id: postId, user_id: user.id })
    }
  }

  const toggleAnswered = async (post) => {
    const newVal = !post.answered
    setPosts(prev => prev.map(p => p.id === post.id ? { ...p, answered: newVal } : p))
    await supabase.from('posts').update({ answered: newVal }).eq('id', post.id)
  }

  const handleCreated = (newPost) => {
    setPosts(prev => [newPost, ...prev])
  }

  const handleUpdated = (updatedPost) => {
    setPosts(prev => prev.map(p => p.id === updatedPost.id ? updatedPost : p))
  }

  const handleDeleteConfirm = async () => {
    if (!deletingPost) return
    setDeleteLoading(true)

    const { error } = await supabase
      .from('posts')
      .delete()
      .eq('id', deletingPost.id)

    console.log('[삭제 결과] post:', deletingPost.id, '/ error:', error)

    if (error) {
      console.error('[삭제 실패]', error.code, error.message)
      // 실패 시 로컬 상태 유지 (새로고침해도 카드 다시 나타나는 버그 방지)
    } else {
      setPosts(prev => prev.filter(p => p.id !== deletingPost.id))
    }

    setDeleteLoading(false)
    setDeletingPost(null)
  }

  const handleCommentClose = () => {
    const postId = activeComment?.id
    setActiveComment(null)
    if (postId) {
      supabase.from('comments').select('id').eq('post_id', postId)
        .then(({ data }) => {
          setCommentCounts(prev => ({ ...prev, [postId]: data?.length ?? 0 }))
        })
    }
  }

  if (!cell) {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: T.secondary }}>
        <div style={{ fontSize: 40, marginBottom: 12 }}>😢</div>
        <p>소속된 셀이 없습니다.<br />초대 코드로 가입해주세요.</p>
      </div>
    )
  }

  return (
    <div style={{ padding: '16px 16px 0', background: T.bg, minHeight: '100%' }}>
      {loading ? (
        <SkeletonFeed />
      ) : posts.length === 0 ? (
        <EmptyState onNew={() => setShowNew(true)} />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {posts.map(post => (
            <PostCard
              key={post.id}
              post={post}
              prayed={prayedIds.has(post.id)}
              prayCount={prayerCounts[post.id] ?? 0}
              commentCount={commentCounts[post.id] ?? 0}
              onPrayToggle={() => togglePray(post.id)}
              onCommentClick={() => setActiveComment(post)}
              onAnsweredToggle={() => toggleAnswered(post)}
              onEdit={() => setEditingPost(post)}
              onDelete={() => setDeletingPost(post)}
            />
          ))}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={() => setShowNew(true)}
        style={{
          position: 'fixed', bottom: 80,
          right: '50%', transform: 'translateX(calc(50% + 160px))',
          width: 52, height: 52, borderRadius: '50%',
          background: T.blue, color: T.white, fontSize: 24,
          boxShadow: '0 4px 16px rgba(49,130,246,0.45)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          zIndex: 40,
        }}
      >
        +
      </button>

      {/* 작성 시트 */}
      <NewPostSheet
        open={showNew}
        onClose={() => setShowNew(false)}
        onCreated={handleCreated}
      />

      {/* 수정 시트 */}
      <NewPostSheet
        open={!!editingPost}
        onClose={() => setEditingPost(null)}
        editPost={editingPost}
        onUpdated={handleUpdated}
      />

      {/* 삭제 확인 다이얼로그 */}
      <Sheet open={!!deletingPost} onClose={() => setDeletingPost(null)} title="게시물 삭제">
        <div style={{ padding: '0 20px 32px', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 15, color: T.primary, lineHeight: 1.65 }}>
            이 기도 제목을 삭제하시겠습니까?
          </p>
          <p style={{ fontSize: 13, color: T.secondary }}>
            삭제된 게시물은 복구할 수 없습니다.
          </p>
          {deletingPost && (
            <div style={{
              padding: '12px 14px', background: T.bg,
              borderRadius: T.r.input, fontSize: 14, color: T.secondary,
              lineHeight: 1.55,
            }}>
              {deletingPost.content.length > 60
                ? deletingPost.content.slice(0, 60) + '…'
                : deletingPost.content}
            </div>
          )}
          <button
            onClick={handleDeleteConfirm}
            disabled={deleteLoading}
            style={{
              marginTop: 4, padding: '14px',
              background: T.red, color: T.white,
              borderRadius: T.r.btn, fontSize: 15, fontWeight: 700,
            }}
          >
            {deleteLoading ? '삭제 중…' : '삭제'}
          </button>
          <button
            onClick={() => setDeletingPost(null)}
            style={{
              padding: '14px',
              background: T.bg, color: T.secondary,
              borderRadius: T.r.btn, fontSize: 15, fontWeight: 600,
            }}
          >
            취소
          </button>
        </div>
      </Sheet>

      <CommentSheet post={activeComment} open={!!activeComment} onClose={handleCommentClose} />
    </div>
  )
}

function SkeletonFeed() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{
          background: T.white, borderRadius: T.r.card, padding: 16,
          height: 120, animation: 'pulse 1.5s ease-in-out infinite',
        }}>
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
      ))}
    </div>
  )
}

function EmptyState({ onNew }) {
  return (
    <div style={{ padding: '60px 20px', textAlign: 'center' }}>
      <div style={{ fontSize: 48, marginBottom: 12 }}>🙏</div>
      <p style={{ fontSize: 16, fontWeight: 700, color: T.primary, marginBottom: 6 }}>아직 기도 제목이 없어요</p>
      <p style={{ fontSize: 14, color: T.secondary, marginBottom: 24 }}>첫 번째 기도 제목을 나눠보세요</p>
      <button
        onClick={onNew}
        style={{
          padding: '12px 28px',
          background: T.blue, color: T.white,
          borderRadius: T.r.btn, fontSize: 15, fontWeight: 700,
        }}
      >
        기도 제목 올리기
      </button>
    </div>
  )
}
